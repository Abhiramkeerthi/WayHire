from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

from app.services import auth_service
from app.services.auth_service import AuthError

router = APIRouter(prefix="/api/auth", tags=["Auth"])


class RegisterRequest(BaseModel):
    name: str = Field(max_length=80)
    email: str = Field(max_length=200)
    password: str = Field(max_length=200)


class LoginRequest(BaseModel):
    email: str = Field(max_length=200)
    password: str = Field(max_length=200)


def bearer(authorization: str | None) -> str | None:
    if authorization and authorization.lower().startswith("bearer "):
        return authorization[7:].strip()
    return None


@router.post("/register", status_code=201)
def register(body: RegisterRequest):
    try:
        return auth_service.register(body.name, body.email, body.password)
    except AuthError as exc:
        raise HTTPException(exc.status, str(exc))


@router.post("/login")
def login(body: LoginRequest):
    try:
        return auth_service.login(body.email, body.password)
    except AuthError as exc:
        raise HTTPException(exc.status, str(exc))


@router.get("/me")
def me(authorization: str | None = Header(default=None)):
    user = auth_service.user_from_token(bearer(authorization))
    if user is None:
        raise HTTPException(401, "Your session has expired. Please sign in again.")
    return {"user": user}
