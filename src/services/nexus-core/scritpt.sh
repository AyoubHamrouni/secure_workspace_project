#!/bin/bash

# Make directories if they don't exist
mkdir -p app/auth
mkdir -p app/tests

# Move auth files
mv app/api/auth.py app/auth/
mv app/api/schemas.py app/auth/

# Move quick test to tests folder
mv app/quick_security_test.py app/tests/

# Remove old api folder
rm -rf app/api

# Ensure __init__.py exists
touch app/__init__.py
touch app/auth/__init__.py
touch app/core/__init__.py
touch app/db/__init__.py
touch app/tests/__init__.py

echo "Cleanup complete. Your backend structure is now organized."

