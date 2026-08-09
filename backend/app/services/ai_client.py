"""
Thin wrapper around the Google Gemini API for insight generation and chat.

Requires:
    GEMINI_API_KEY
Optional:
    GEMINI_MODEL (defaults to gemini-2.5-flash-lite)
"""

from __future__ import annotations

import json
import os

from dotenv import load_dotenv
from google import genai
from google.genai import types
from google.genai.errors import ClientError

load_dotenv()

MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")

_client = None


def _get_client():
    global _client

    if _client is None:
        api_key = os.getenv("GEMINI_API_KEY")

        if not api_key:
            raise RuntimeError("GEMINI_API_KEY is not set.")

        _client = genai.Client(api_key=api_key)

    return _client


def generate_json(
    system_prompt: str,
    user_prompt: str,
    max_tokens: int = 2000,
) -> dict:
    """
    Generate structured JSON from Gemini.
    """

    client = _get_client()

    prompt = f"{system_prompt}\n\n{user_prompt}"

    try:
        response = client.models.generate_content(
            model=MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                max_output_tokens=max_tokens,
                temperature=0.2,
            ),
        )

    except ClientError as e:
        raise RuntimeError(f"Gemini API error: {e}") from e

    if not response.text:
        raise RuntimeError("Gemini returned an empty response.")

    try:
        return json.loads(response.text)

    except json.JSONDecodeError as e:
        raise RuntimeError(f"Gemini returned invalid JSON:\n\n{response.text}") from e


def chat(
    system_prompt: str,
    conversation: list[dict],
    max_tokens: int = 1000,
) -> str:
    """
    Chat endpoint.
    """

    client = _get_client()

    prompt = system_prompt + "\n\n"

    for msg in conversation:
        role = msg["role"].capitalize()
        prompt += f"{role}: {msg['content']}\n"

    prompt += "\nAssistant:"

    try:
        response = client.models.generate_content(
            model=MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                max_output_tokens=max_tokens,
                temperature=0.7,
            ),
        )

    except ClientError as e:
        raise RuntimeError(f"Gemini API error: {e}") from e

    if not response.text:
        raise RuntimeError("Gemini returned an empty response.")

    return response.text.strip()
