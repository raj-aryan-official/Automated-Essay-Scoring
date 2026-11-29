"""Seed standard role accounts into the database for authentication testing and demonstrations."""

import logging
import sys
import uuid
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from typing import TypedDict

from app.core.database import SessionLocal
from app.models.entities import User

logger = logging.getLogger("seed_users")


# WHY: Typed dictionary defining the schema for default seed user records to ensure strict IDE static type checking
class SeedUser(TypedDict):
    id: uuid.UUID
    email: str
    password: str
    password_hash: str
    role: str


# WHY: Pre-configured test accounts representing each tier of the 4-tier RBAC security hierarchy for immediate viva evaluation
# Pre-computed bcrypt hashes guarantee instant, non-blocking startup without CPU pegging
DEFAULT_USERS: list[SeedUser] = [
    {
        "id": uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
        "email": "admin@aes.local",
        "password": "Admin123!",
        "password_hash": "$2b$12$6kkSzT37Gs.oh.NM4nyBn.C7ugIlB9xzRoYdsQzK.PBXnHRSRJt5y",
        "role": "ADMIN",
    },
    {
        "id": uuid.UUID("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"),
        "email": "teacher@aes.local",
        "password": "Teacher123!",
        "password_hash": "$2b$12$NdiF232JSxiAtOpywARm3u8sCFVBSaSddQ6OI5tUdzX1tFGZEqMc6",
        "role": "TEACHER",
    },
    {
        "id": uuid.UUID("cccccccc-cccc-cccc-cccc-cccccccccccc"),
        "email": "ml_engineer@aes.local",
        "password": "Engineer123!",
        "password_hash": "$2b$12$sZgKqugBNxacigdY5LpEmOmw12YzGgUq2X2gLKZqpVc4/E1E5VkEm",
        "role": "ML_ENGINEER",
    },
    {
        "id": uuid.UUID("dddddddd-dddd-dddd-dddd-dddddddddddd"),
        "email": "viewer@aes.local",
        "password": "Viewer123!",
        "password_hash": "$2b$12$ZbeXk51Bb8Qw1zHNnVWXR.uoPDQCT3zx/iMzRS8k20m0ex8r5MoOS",
        "role": "VIEWER",
    },
]


# WHY: Seeds or refreshes bcrypt password hashes for standard accounts on fresh database migrations
def seed_users():
    session = SessionLocal()
    try:
        for u in DEFAULT_USERS:
            existing = session.query(User).filter(User.email == u["email"]).first()
            if existing:
                existing.password_hash = u["password_hash"]
                existing.role = u["role"]
                logger.info(f"Updated user: {u['email']} ({u['role']})")
            else:
                new_user = User(
                    id=u["id"],
                    email=u["email"],
                    password_hash=u["password_hash"],
                    role=u["role"],
                )
                session.add(new_user)
                logger.info(f"Created user: {u['email']} ({u['role']})")
        session.commit()
        logger.info("[SUCCESS] Successfully seeded all 4 role accounts!")
    except Exception as e:
        session.rollback()
        logger.error(f"Error seeding users: {e}")
        raise e
    finally:
        session.close()


if __name__ == "__main__":
    seed_users()
