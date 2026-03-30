# app/core/config.py
"""
Application configuration and settings management.

SECURITY ARCHITECTURE:
- Uses Pydantic BaseSettings for type-safe configuration
- Loads secrets from environment variables (12 Factor App)
- Provides secure defaults for development (but strict override needed for prod)
- Centralizes all security-critical configuration (keys, timeouts)

SECURITY BEST PRACTICES:
- NEVER commit actual secrets to version control
- Use separate .env files for different environments (dev, test, prod)
- rotating secrets should be supported
- Token expiration times should be configurable
"""

from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    """
    Global application settings.
    
    SECURITY:
    - Field(..., env=...) maps environment variables to Python variables
    - Type validation ensures correct configuration format
    """
    
    # Database Configuration
    # SECURITY: Use a separate database user with lease privileges for the app
    DATABASE_URL: str = Field(default="sqlite:///./test.db")
    
    # Cryptographic Keys
    # SECURITY CRITICAL: These keys must be kept secret!
    # - In production, these MUST be overridden via environment variables.
    # - Default values are for development only.
    SECRET_KEY: str = Field(default="insecure-dev-secret-key-must-change-in-production")
    
    ACCESS_TOKEN_SECRET: str = Field(default="insecure-dev-access-token-secret")
    REFRESH_TOKEN_SECRET: str = Field(default="insecure-dev-refresh-token-secret")
    
    # Token Expiration
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15  # Short lifetime
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7     # Longer lifetime
    
    # SECURITY: Account Lockout Settings
    MAX_LOGIN_ATTEMPTS: int = 5
    ACCOUNT_LOCKOUT_MINUTES: int = 15
    
    # API Settings
    ENVIRONMENT: str = Field(default="development") # development, production
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    # CORS / Host Security
    # SECURITY: Restricted by default. Overwrite in .env for production.
    # Example: ["https://app.yourdomain.com"]
    ALLOWED_ORIGINS: list[str] = Field(
        default=["http://localhost:5173", "http://127.0.0.1:5173"],
        description="List of frontend origins allowed to call the API (CORS).",
    )
    ALLOWED_HOSTS: list[str] = Field(
        default=["localhost", "127.0.0.1"],
        description="List of valid Host headers this API will respond to.",
    )

    # Algorithm Configuration
    # SECURITY: Explicitly define allowed algorithms to prevent downgrade attacks
    ALGORITHM: str = "HS256"
    
    class Config:
        """
        Pydantic configuration.
        
        SECURITY:
        - env_file=".env": Loads from local file for dev convenience
        - Environment variables always override file values (for container deployment)
        """
        env_file = ".env"
        env_file_encoding = "utf-8"


# Singleton instance
settings = Settings()


