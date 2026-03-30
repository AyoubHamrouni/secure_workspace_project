from core.security import hash_password, verify_password, create_access_token

# ----------------------------
# 1. Hash a password
# ----------------------------
plain_password = "MySecret123"
hashed_password = hash_password(plain_password)
print("Hashed password:", hashed_password)

# ----------------------------
# 2. Verify the password
# ----------------------------
is_valid = verify_password(plain_password, hashed_password)
print("Password verification result:", is_valid)

# ----------------------------
# 3. Create a JWT token
# ----------------------------
user_data = {"sub": "test_user"}
token = create_access_token(user_data)
print("JWT token:", token)

