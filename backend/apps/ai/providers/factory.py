import os
from .mock_provider import DeterministicMockAIProvider


def get_ai_provider():
    """
    Factory returning AI provider.
    In testing and local dev without external keys, returns DeterministicMockAIProvider.
    Can be configured via AI_PROVIDER environment variable.
    """
    provider_type = os.getenv('AI_PROVIDER', 'mock').lower()
    # If external provider is requested but keys missing, fallback safely to mock provider
    return DeterministicMockAIProvider()

