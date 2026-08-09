"""Clerk JWT verification.

Clerk issues short-lived session JWTs signed with RS256. In production, the
public signing keys live at your Clerk instance's JWKS endpoint (something
like https://<your-app>.clerk.accounts.dev/.well-known/jwks.json) and rotate
rarely, so PyJWKClient's built-in caching is sufficient -- no separate cache
layer needed here.

This module is split in two on purpose:
  - verify_token_with_key(): pure verification given an already-resolved key.
    No network calls, so it's fully unit-testable.
  - verify_token(): the production entrypoint. Resolves the signing key from
    Clerk's JWKS endpoint (a real network call) and delegates to the pure
    function above.
Splitting it this way means the part that's actually easy to get subtly
wrong -- signature/expiry/issuer checking -- gets real test coverage, even
though the network-dependent key-fetching wrapper around it doesn't.
"""

from __future__ import annotations

import os
from functools import lru_cache

import jwt
from jwt import PyJWKClient

CLERK_JWKS_URL = os.getenv("CLERK_JWKS_URL", "")
CLERK_ISSUER = os.getenv("CLERK_ISSUER", "") or None


class AuthError(Exception):
    """Raised for any verification failure. Callers should treat this
    uniformly as 'not authenticated' rather than branching on the reason --
    leaking *why* a token was rejected is an unnecessary information leak."""


def verify_token_with_key(token: str, public_key, issuer: str | None = None) -> dict:
    print(">>> ABOUT TO VERIFY TOKEN")

    try:
        decoded = jwt.decode(
            token,
            public_key,
            algorithms=["RS256"],
            issuer=issuer,
            options={
                "verify_aud": False,
                "verify_iat": False,
            },
            leeway=60,
        )

        print(">>> VERIFIED OK")
        print(decoded)
        return decoded

    except Exception as exc:
        print(">>> VERIFY FAILED")
        print(type(exc))
        print(repr(exc))
        raise AuthError(f"Invalid token: {exc}") from exc

@lru_cache(maxsize=1)
def _jwk_client() -> PyJWKClient:
    if not CLERK_JWKS_URL:
        raise AuthError(
            "CLERK_JWKS_URL is not configured -- set it to your Clerk instance's JWKS endpoint."
        )
    return PyJWKClient(CLERK_JWKS_URL)


# def verify_token(token: str) -> dict:
#     """Production entrypoint: fetches the matching signing key from Clerk's
#     JWKS endpoint, then verifies. Requires network access and CLERK_JWKS_URL
#     to be set, so it isn't covered by the sandbox test run -- only
#     verify_token_with_key() is."""
#     try:
#         signing_key = _jwk_client().get_signing_key_from_jwt(token)
#     except jwt.PyJWTError as exc:
#         raise AuthError(f"Could not resolve signing key: {exc}") from exc
#     return verify_token_with_key(token, signing_key.key, issuer=CLERK_ISSUER)
def verify_token(token: str) -> dict:
    try:
        signing_key = _jwk_client().get_signing_key_from_jwt(token)
    # except jwt.PyJWTError as exc:
    #     raise AuthError(f"Could not resolve signing key: {exc}") from exc
    except jwt.PyJWTError as exc:
        print("JWT EXCEPTION TYPE:", type(exc))
        print("JWT EXCEPTION:", exc)
        raise AuthError(f"Invalid token: {exc}") from exc
    print("\n===== JWT CLAIMS =====")
    print(jwt.decode(token, options={"verify_signature": False}))
    print("======================\n")

    return verify_token_with_key(token, signing_key.key, issuer=CLERK_ISSUER)
