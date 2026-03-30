# app/tests/test.py

import requests

BASE = "http://127.0.0.1:8000"

register_data = {"username": "testuser", "password": "testpass"}
login_data = {"username": "testuser", "password": "testpass"}

reg = requests.post(f"{BASE}/auth/register", json=register_data)
print("Register response:", reg.status_code, reg.json())

log = requests.post(f"{BASE}/auth/login", json=login_data)
print("Login response:", log.status_code, log.json())

