from backend.core.security import create_jwt, decode_jwt

print("🔹 Creating JWT...")
token = create_jwt({
    "sub": "test-user",
    "email": "test@example.com"
})
print("TOKEN:", token)

print("\n🔹 Decoding JWT...")
decoded = decode_jwt(token)
print("DECODED:", decoded)

print("\n✅ JWT SELF TEST PASSED")
