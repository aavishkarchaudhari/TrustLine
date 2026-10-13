"""Authentication routes — register, login, and current-user info."""

from fastapi import APIRouter, Depends, HTTPException, Request

from app.dependencies import get_current_user
from app.schemas.user import TokenResponse, UserLogin, UserRegister, UserResponse
from app.services.auth_service import AuthError, authenticate_user, register_user
from app.utils.rate_limit import login_limiter, register_limiter

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserResponse, status_code=201)
async def register(payload: UserRegister, request: Request) -> UserResponse:
    """Create a new user account."""
    client_ip = request.client.host if request.client else "unknown"
    register_limiter.check(client_ip)

    try:
        user = await register_user(
            email=payload.email,
            password=payload.password,
            display_name=payload.display_name,
        )
    except AuthError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)

    return UserResponse(
        user_id=user["user_id"],
        email=user["email"],
        display_name=user["display_name"],
        created_at=user["created_at"],
    )


@router.post("/login", response_model=TokenResponse)
async def login(payload: UserLogin, request: Request) -> TokenResponse:
    """Authenticate and return a JWT."""
    client_ip = request.client.host if request.client else "unknown"
    login_limiter.check(client_ip)

    try:
        token = await authenticate_user(
            email=payload.email,
            password=payload.password,
        )
    except AuthError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail)

    return TokenResponse(access_token=token)


@router.get("/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)) -> UserResponse:
    """Return the authenticated user's profile."""
    return UserResponse(
        user_id=user["user_id"],
        email=user["email"],
        display_name=user["display_name"],
        created_at=user["created_at"],
    )
