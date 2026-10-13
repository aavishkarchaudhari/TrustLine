"""Pydantic schemas for user authentication."""

from datetime import datetime

from pydantic import BaseModel, Field


class UserRegister(BaseModel):
    """Registration request payload."""

    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    display_name: str = Field(..., min_length=1, max_length=100)


class UserLogin(BaseModel):
    """Login request payload."""

    email: str = Field(..., min_length=1)
    password: str = Field(..., min_length=1)


class TokenResponse(BaseModel):
    """JWT token response."""

    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    """Public user representation — never includes password hash."""

    user_id: str
    email: str
    display_name: str
    created_at: datetime
