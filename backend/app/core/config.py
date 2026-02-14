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
    # - SECRET_KEY: Signs JWT tokens. If compromised, attacker can forge tokens.
    # - ACCESS/REFRESH tokens: Should have different secrets in high-security setups
    # - In production, these should be high-entropy random strings (e.g. `openssl rand -hex 32`)
    SECRET_KEY: str = Field(default="dev-secret-key-change-in-production")
    
    ACCESS_TOKEN_SECRET: str = Field(default="dev-access-token-secret")
    REFRESH_TOKEN_SECRET: str = Field(default="dev-refresh-token-secret")
    
    # Token Expiration
    # SECURITY: Short expiration for access tokens limits damage window if stolen
    # Long expiration for refresh tokens improves user experience but adds risk
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15  # Short lifetime
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7     # Longer lifetime (not implemented yet)
    
    # SECURITY: Account Lockout Settings
    MAX_LOGIN_ATTEMPTS: int = 5
    ACCOUNT_LOCKOUT_MINUTES: int = 15
    
    # API Settings
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    # CORS / Host Security
    # SECURITY: In development we often allow all origins/hosts for convenience.
    # In production you should override these via environment variables to only
    # include your real frontend domain(s) and API hostnames.
    #
    # Example (bash):
    #   export ALLOWED_ORIGINS='["https://my-frontend.com"]'
    #   export ALLOWED_HOSTS='["api.my-frontend.com"]'
    ALLOWED_ORIGINS: list[str] = Field(
        default=["*"],
        description="List of frontend origins allowed to call the API (CORS).",
    )
    ALLOWED_HOSTS: list[str] = Field(
        default=["*"],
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


