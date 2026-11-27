"""Password hashing and signed session tokens using only the standard library."""
import base64
import hashlib
import hmac
import os
import re
import secrets
import sqlite3
import time
from collections import defaultdict, deque

from app.config.settings import settings
from app.services.db import connect

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$")
MIN_PASSWORD = 8

# scrypt parameters (OWASP-recommended minimum: N=2^15 is heavy for a dev box, 2^14 is fine)
_N, _R, _P = 2**14, 8, 1


class AuthError(Exception):
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


# ---------- passwords ----------
def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=_N, r=_R, p=_P, dklen=32)
    return f"scrypt${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        _, salt_hex, digest_hex = stored.split("$")
        digest = hashlib.scrypt(
            password.encode(), salt=bytes.fromhex(salt_hex), n=_N, r=_R, p=_P, dklen=32
        )
        return hmac.compare_digest(digest.hex(), digest_hex)
    except ValueError:
        return False


# ---------- tokens ----------
def _secret() -> bytes:
    if settings.SECRET_KEY:
        return settings.SECRET_KEY.encode()
    # No SECRET_KEY configured: create one once and keep it, so logins survive restarts.
    settings.DATA_DIR.mkdir(parents=True, exist_ok=True)
    key_file = settings.DATA_DIR / ".secret"
    if not key_file.exists():
        key_file.write_text(secrets.token_hex(32))
    return key_file.read_text().strip().encode()


def _sign(payload: str) -> str:
    return hmac.new(_secret(), payload.encode(), hashlib.sha256).hexdigest()


def create_token(user_id: int) -> str:
    expires = int(time.time()) + settings.TOKEN_TTL_DAYS * 86400
    payload = f"{user_id}.{expires}"
    raw = f"{payload}.{_sign(payload)}"
    return base64.urlsafe_b64encode(raw.encode()).decode()


def read_token(token: str) -> int | None:
    try:
        raw = base64.urlsafe_b64decode(token.encode()).decode()
        user_id, expires, signature = raw.split(".")
        if not hmac.compare_digest(_sign(f"{user_id}.{expires}"), signature):
            return None
        if int(expires) < time.time():
            return None
        return int(user_id)
    except (ValueError, UnicodeError):
        return None


# ---------- throttling (in memory, per process) ----------
_attempts: dict[str, deque] = defaultdict(deque)
MAX_ATTEMPTS, WINDOW_SECONDS = 8, 300


def _check_rate(key: str):
    now = time.time()
    bucket = _attempts[key]
    while bucket and now - bucket[0] > WINDOW_SECONDS:
        bucket.popleft()
    if len(bucket) >= MAX_ATTEMPTS:
        raise AuthError("Too many attempts. Please wait a few minutes and try again.", 429)
    bucket.append(now)


def reset_rate_limits():
    _attempts.clear()


# ---------- users ----------
def public_user(row) -> dict:
    return {"id": row["id"], "name": row["name"], "email": row["email"]}


def register(name: str, email: str, password: str) -> dict:
    name, email = name.strip(), email.strip().lower()
    if len(name) < 2:
        raise AuthError("Please enter your name.")
    if not EMAIL_RE.match(email):
        raise AuthError("Please enter a valid email address.")
    if len(password) < MIN_PASSWORD:
        raise AuthError(f"Password must be at least {MIN_PASSWORD} characters.")
    try:
        with connect() as conn:
            cursor = conn.execute(
                "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
                (name, email, hash_password(password)),
            )
            row = conn.execute("SELECT * FROM users WHERE id = ?", (cursor.lastrowid,)).fetchone()
    except sqlite3.IntegrityError:
        raise AuthError("An account with this email already exists. Try signing in.", 409)
    return {"token": create_token(row["id"]), "user": public_user(row)}


def login(email: str, password: str) -> dict:
    email = email.strip().lower()
    _check_rate(email)
    with connect() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if row is None or not verify_password(password, row["password_hash"]):
        raise AuthError("Incorrect email or password.", 401)
    return {"token": create_token(row["id"]), "user": public_user(row)}


def user_from_token(token: str | None) -> dict | None:
    if not token:
        return None
    user_id = read_token(token)
    if user_id is None:
        return None
    with connect() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return public_user(row) if row else None
