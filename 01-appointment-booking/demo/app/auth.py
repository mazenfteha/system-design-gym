"""Fake login: the token is just "patient:<id>" or "doctor:<id>".

A real token would be signed. This one can be forged by anyone, so it is for
the demo only. The rest of the app only sees a User, as it would with real auth.
"""

from dataclasses import dataclass
from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.database import pool
from app.errors import AppError

bearer = HTTPBearer(auto_error=False)

FIND_USER = {
    "patient": "SELECT 1 FROM patient WHERE id = %s",
    "doctor": "SELECT 1 FROM doctor WHERE id = %s",
}


@dataclass
class User:
    role: str  # "patient" or "doctor"
    id: UUID


def current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> User:
    if credentials is None:
        raise AppError("UNAUTHENTICATED")

    role, _, raw_id = credentials.credentials.partition(":")
    if role not in FIND_USER:
        raise AppError("UNAUTHENTICATED")
    try:
        user_id = UUID(raw_id)
    except ValueError:
        raise AppError("UNAUTHENTICATED")

    with pool.connection() as conn:
        if conn.execute(FIND_USER[role], (user_id,)).fetchone() is None:
            raise AppError("UNAUTHENTICATED")

    return User(role=role, id=user_id)


def current_patient(user: User = Depends(current_user)) -> User:
    if user.role != "patient":
        raise AppError("FORBIDDEN")
    return user


def current_doctor(user: User = Depends(current_user)) -> User:
    if user.role != "doctor":
        raise AppError("FORBIDDEN")
    return user
