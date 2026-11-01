import abc
from typing import Dict, Any, Optional


class BaseSpeechToTextProvider(abc.ABC):
    @abc.abstractmethod
    def transcribe(
        self,
        audio_file_path_or_url: str,
        language: str = 'vi',
        prompt_hint: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Transcribes audio into structured text.
        Returns dict:
        {
            "text": str,
            "confidence_score": float,
            "audio_seconds": float,
            "segments": list,
            "provider": str,
            "tokens_used": int
        }
        """
        pass


class BaseTranslationProvider(abc.ABC):
    @abc.abstractmethod
    def translate(
        self,
        text: str,
        source_lang: str = 'vi',
        target_lang: str = 'en',
        domain_context: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Translates text from source to target language while preserving survey domain context.
        Returns dict:
        {
            "translated_text": str,
            "source_lang": str,
            "target_lang": str,
            "tokens_used": int,
            "provider": str
        }
        """
        pass


class BaseQualitativeProvider(abc.ABC):
    @abc.abstractmethod
    def analyze(
        self,
        text: str,
        analysis_type: str = 'sentiment_and_themes'
    ) -> Dict[str, Any]:
        """
        Analyzes survey responses for sentiment, themes, actionable points.
        Returns dict:
        {
            "sentiment": str, # positive, negative, neutral, mixed
            "themes": list[str],
            "summary": str,
            "tokens_used": int,
            "provider": str
        }
        """
        pass

