from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

import bcrypt
from datetime import datetime, timedelta, timezone
from typing import Any
from jose import jwt

from app.core.config import settings


# WHY: Performs constant-time comparison of plaintext input against the stored salted bcrypt hash
def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a raw password against its stored hash."""
    try:
        pwd_bytes = plain_password.encode("utf-8")[:72]
        hash_bytes = hashed_password.encode("utf-8")
        return bcrypt.checkpw(pwd_bytes, hash_bytes)
    except Exception:
        return False


# WHY: Automatically generates a cryptographic salt and hashes user passwords before persisting to PostgreSQL
def get_password_hash(password: str) -> str:
    """Generate a bcrypt hash of a plain password."""
    pwd_bytes = password.encode("utf-8")[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pwd_bytes, salt).decode("utf-8")


# WHY: Issues a cryptographically signed JWT containing user ID (sub) and role tier for stateless REST authorization
def create_access_token(
    subject: str | Any,
    role: str,
    email: str | None = None,
    expires_delta: timedelta | None = None,
) -> str:
    """Encode user identity, role, and expiration into a signed JWT."""
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )

    to_encode: dict[str, Any] = {
        "sub": str(subject),
        "role": role,
        "exp": expire,
        "iat": datetime.now(timezone.utc),
    }
    if email:
        to_encode["email"] = email

    # WHY: Signs the token with HS256 secret key to guarantee payload integrity against client-side tampering
    encoded_jwt = jwt.encode(
        to_encode,
        settings.JWT_SECRET,
        algorithm=settings.JWT_ALGORITHM,
    )
    return encoded_jwt


# WHY: Validates the cryptographic signature and token expiration; throws JWTError if tampered with or expired
def decode_access_token(token: str) -> dict[str, Any]:
    """Decode and validate a signed JWT. Raises JWTError if invalid or expired."""
    return jwt.decode(
        token,
        settings.JWT_SECRET,
        algorithms=[settings.JWT_ALGORITHM],
    )
