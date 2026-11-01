from typing import Dict, Any, Optional
from .base import BaseSpeechToTextProvider, BaseTranslationProvider, BaseQualitativeProvider


class DeterministicMockAIProvider(BaseSpeechToTextProvider, BaseTranslationProvider, BaseQualitativeProvider):
    """
    Deterministic AI provider simulating Whisper-Large-v3 and LLM qualitatively.
    Ensures tests pass deterministically without requiring external API keys or billable tokens.
    """

    def transcribe(
        self,
        audio_file_path_or_url: str,
        language: str = 'vi',
        prompt_hint: Optional[str] = None
    ) -> Dict[str, Any]:
        filename = (audio_file_path_or_url or '').lower()
        if 'siu_ksor' in filename or 'dek_jieng' in filename:
            text = (
                "Bà con ở làng Dek Jieng mong muốn được kéo đường điện ra khu rẫy cà phê, "
                "và được hỗ trợ giống lúa chịu hạn. Nguồn nước sinh hoạt vào tháng 3 và "
                "tháng 4 rất cạn, phải đi chở nước cách 3 cây số."
            )
            audio_seconds = 165.0
            confidence = 0.984
        else:
            text = (
                "Bà con rất phấn khởi khi dự án hỗ trợ giống cây mới. Vụ mùa này cây phát triển tốt, "
                "mong muốn được hướng dẫn thêm về kỹ thuật ủ phân vi sinh."
            )
            audio_seconds = 90.0
            confidence = 0.965

        return {
            "text": text,
            "confidence_score": confidence,
            "audio_seconds": audio_seconds,
            "segments": [
                {"start": 0.0, "end": 4.5, "text": "Bà con ở làng Dek Jieng mong muốn được kéo đường điện..."},
                {"start": 4.5, "end": 10.2, "text": "Nguồn nước sinh hoạt vào tháng 3 và tháng 4 rất cạn..."}
            ],
            "provider": "whisper-large-v3",
            "tokens_used": int(audio_seconds * 4)
        }

    def translate(
        self,
        text: str,
        source_lang: str = 'vi',
        target_lang: str = 'en',
        domain_context: Optional[str] = None
    ) -> Dict[str, Any]:
        if 'Dek Jieng' in text or 'cà phê' in text:
            translated = (
                "The villagers in Dek Jieng village hope to have electricity extended to their coffee fields, "
                "and to receive drought-resistant rice seeds. The domestic water source in March and April "
                "is very dry, requiring them to haul water 3 kilometers away."
            )
        elif 'phân vi sinh' in text or 'giống cây' in text:
            translated = (
                "The villagers are very enthusiastic about the project providing new crop varieties. "
                "This harvest season crops are growing well, and they hope for more training on organic compost techniques."
            )
        else:
            translated = f"[Translated to {target_lang}]: {text}"

        tokens = max(len(text.split()) * 2, 24)
        return {
            "translated_text": translated,
            "source_lang": source_lang,
            "target_lang": target_lang,
            "tokens_used": tokens,
            "provider": "gemini-1.5-flash"
        }

    def analyze(
        self,
        text: str,
        analysis_type: str = 'sentiment_and_themes'
    ) -> Dict[str, Any]:
        is_dek_jieng = 'Dek Jieng' in text or 'cạn' in text or 'chở nước' in text

        sentiment = 'mixed' if is_dek_jieng else 'positive'
        themes = (
            ["Hạ tầng cấp điện rẫy", "Cây trồng chịu hạn", "Khủng hoảng nước mùa khô"]
            if is_dek_jieng
            else ["Giống cây trồng mới", "Nông nghiệp hữu cơ", "Tập huấn vi sinh"]
        )
        summary = (
            "Người dân bày tỏ nhu cầu cấp thiết về mở rộng điện lưới phục vụ tưới tiêu "
            "và giải quyết tình trạng thiếu nước sinh hoạt trầm trọng."
            if is_dek_jieng
            else "Cộng đồng ghi nhận hiệu quả tích cực của mô hình khảo nghiệm giống cây mới."
        )

        tokens = max(len(text.split()) * 3, 40)
        return {
            "sentiment": sentiment,
            "themes": themes,
            "summary": summary,
            "tokens_used": tokens,
            "provider": "gemini-1.5-flash"
        }

