#!/usr/bin/env python3
import os
import secrets
import string

def generate_secure_key(length=64):
    """Generate a high-entropy random string."""
    alphabet = string.ascii_letters + string.digits + string.punctuation
    return "".join(secrets.choice(alphabet) for _ in range(length))

def main():
    print("--- SECURE WORKSPACE PLATFORM : IDENTITY INITIALIZER ---")
    print("Generating high-entropy cryptographic keys...\n")

    env_path = ".env"
    if os.path.exists(env_path):
        print(f"WARNING: {env_path} already exists. Appending new keys...")
    
    keys = {
        "SECRET_KEY": generate_secure_key(),
        "ACCESS_TOKEN_SECRET": generate_secure_key(),
        "REFRESH_TOKEN_SECRET": generate_secure_key(),
        "ENVIRONMENT": "development",
        "ALLOWED_ORIGINS": '["http://localhost:5173"]',
        "ALLOWED_HOSTS": '["localhost", "127.0.0.1"]'
    }

    with open(env_path, "a") as f:
        f.write("\n# --- AUTO-GENERATED SECURITY KEYS ---\n")
        for key, value in keys.items():
            f.write(f"{key}='{value}'\n")

    print(f"SUCCESS: Secure environment configuration written to {env_path}")
    print("IMPORTANT: Do NOT commit this file to version control.")

if __name__ == "__main__":
    main()
