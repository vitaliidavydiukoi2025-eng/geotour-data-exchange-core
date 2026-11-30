"""Pydantic schemas for authentication, profile management, consent, and data deletion."""

import re
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _normalize_email(value: str) -> str:
    email = value.strip().lower()
    if not EMAIL_REGEX.match(email):
        raise ValueError("Введіть коректну електронну пошту")
    return email


def _require_privacy_acceptance(value: bool) -> bool:
    if value is not True:
        raise ValueError(
            "Необхідно погодитися з політикою конфіденційності для продовження"
        )
    return value


class RegisterRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    full_name: Optional[str] = Field(default=None, max_length=255)
    nickname: Optional[str] = Field(default=None, max_length=100)
    role: Literal["tourist", "guide"] = Field(default="tourist")
    privacy_policy_accepted: bool = Field(
        ...,
        description="Explicit user consent to the Privacy Policy (must be true).",
    )

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        return _normalize_email(v)

    @field_validator("privacy_policy_accepted")
    @classmethod
    def validate_privacy_policy(cls, v: bool) -> bool:
        return _require_privacy_acceptance(v)


class LoginRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=1, max_length=128)
    privacy_policy_accepted: bool = Field(
        ...,
        description="Explicit user consent to the Privacy Policy (must be true).",
    )

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        return _normalize_email(v)

    @field_validator("privacy_policy_accepted")
    @classmethod
    def validate_privacy_policy(cls, v: bool) -> bool:
        return _require_privacy_acceptance(v)


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    nickname: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["tourist", "guide"]] = None


class ConsentUpdateRequest(BaseModel):
    consent_type: Literal["GEOLOCATION", "MARKETING", "DATA_PROCESSING"] = "GEOLOCATION"
    is_granted: bool


class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    nickname: Optional[str] = None
    role: str
    privacy_policy_accepted: bool
    geolocation_consent: bool
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class DeleteResultResponse(BaseModel):
    status: str = "ok"
    message: str
    deleted_counts: dict[str, int]
