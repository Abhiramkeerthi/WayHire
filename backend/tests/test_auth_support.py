"""Accounts, sessions and the help/support form."""
from fastapi.testclient import TestClient

from app.main import app
from app.services import auth_service

client = TestClient(app)
GOOD = {"name": "Jane Doe", "email": "Jane@Example.com", "password": "correct-horse"}


def register(**over):
    return client.post("/api/auth/register", json={**GOOD, **over})


def test_register_then_login_and_me():
    r = register()
    assert r.status_code == 201
    assert r.json()["user"]["email"] == "jane@example.com"  # normalised

    r = client.post("/api/auth/login", json={"email": "JANE@example.com", "password": GOOD["password"]})
    assert r.status_code == 200
    token = r.json()["token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200 and me.json()["user"]["name"] == "Jane Doe"


def test_passwords_are_not_stored_in_plain_text():
    register()
    from app.services.db import connect

    with connect() as conn:
        stored = conn.execute("SELECT password_hash FROM users").fetchone()[0]
    assert GOOD["password"] not in stored and stored.startswith("scrypt$")


def test_wrong_password_and_unknown_user_look_the_same():
    register()
    bad = client.post("/api/auth/login", json={"email": GOOD["email"], "password": "nope-nope"})
    ghost = client.post("/api/auth/login", json={"email": "no@one.com", "password": "nope-nope"})
    assert bad.status_code == ghost.status_code == 401
    assert bad.json() == ghost.json()


def test_duplicate_email_weak_password_and_bad_email_rejected():
    assert register().status_code == 201
    assert register().status_code == 409
    assert register(email="x@y.com", password="short").status_code == 400
    assert register(email="not-an-email").status_code == 400
    assert register(email="a@b.com", name=" ").status_code == 400


def test_me_rejects_missing_tampered_and_expired_tokens(monkeypatch):
    assert client.get("/api/auth/me").status_code == 401
    token = register().json()["token"]
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer " + token[:-4] + "AAAA"}).status_code == 401
    monkeypatch.setattr(auth_service.settings, "TOKEN_TTL_DAYS", -1)
    expired = auth_service.create_token(1)
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired}"}).status_code == 401


def test_login_is_rate_limited():
    register()
    codes = [
        client.post("/api/auth/login", json={"email": GOOD["email"], "password": "wrong-wrong"}).status_code
        for _ in range(10)
    ]
    assert codes[:8] == [401] * 8 and codes[-1] == 429


def test_support_message_saved_and_validated():
    ok = client.post(
        "/api/support",
        json={"name": "Jane", "email": "j@e.com", "topic": "bug", "message": "The report page is blank."},
    )
    assert ok.status_code == 201 and ok.json()["ok"] is True

    short = client.post("/api/support", json={"name": "Jane", "email": "j@e.com", "message": "hi"})
    assert short.status_code == 400
    bad_mail = client.post("/api/support", json={"name": "Jane", "email": "nope", "message": "long enough message"})
    assert bad_mail.status_code == 400


def test_support_links_message_to_signed_in_user():
    token = register().json()["token"]
    r = client.post(
        "/api/support",
        headers={"Authorization": f"Bearer {token}"},
        json={"name": "Jane", "email": "j@e.com", "message": "Please help me with my account."},
    )
    assert r.status_code == 201
    from app.services.db import connect

    with connect() as conn:
        assert conn.execute("SELECT user_id FROM support_messages").fetchone()[0] == 1
