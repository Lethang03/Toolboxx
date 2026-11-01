from rest_framework import serializers
from .models import AIJob, AIJobReview


class AIJobSerializer(serializers.ModelSerializer):
    submissionId = serializers.CharField(source='submission_id', read_only=True)
    attachmentId = serializers.CharField(source='attachment_id', read_only=True)
    jobType = serializers.CharField(source='job_type', read_only=True)
    inputSnippet = serializers.CharField(source='input_snippet', read_only=True)
    inputText = serializers.CharField(source='input_text', read_only=True)
    resultText = serializers.CharField(source='result_text', read_only=True)
    confidenceScore = serializers.FloatField(source='confidence_score', read_only=True)
    providerName = serializers.CharField(source='provider_name', read_only=True)
    tokensUsed = serializers.IntegerField(source='tokens_used', read_only=True)
    audioSeconds = serializers.FloatField(source='audio_seconds', read_only=True)
    estimatedCost = serializers.DecimalField(source='estimated_cost', max_digits=10, decimal_places=4, read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)

    class Meta:
        model = AIJob
        fields = [
            'id',
            'project_id',
            'organization_id',
            'submission_id',
            'submissionId',
            'attachment_id',
            'attachmentId',
            'job_type',
            'jobType',
            'status',
            'input_snippet',
            'inputSnippet',
            'input_text',
            'inputText',
            'result_text',
            'resultText',
            'confidence_score',
            'confidenceScore',
            'provider_name',
            'providerName',
            'tokens_used',
            'tokensUsed',
            'audio_seconds',
            'audioSeconds',
            'estimated_cost',
            'estimatedCost',
            'metadata',
            'error_message',
            'created_at',
            'createdAt',
        ]


class AITranscriptionRequestSerializer(serializers.Serializer):
    submission_id = serializers.CharField(required=False, allow_blank=True)
    attachment_id = serializers.CharField(required=False, allow_blank=True)
    language = serializers.CharField(required=False, default='vi')


class AITranslationRequestSerializer(serializers.Serializer):
    text = serializers.CharField(required=True)
    source_lang = serializers.CharField(required=False, default='vi')
    target_lang = serializers.CharField(required=False, default='en')
    submission_id = serializers.CharField(required=False, allow_blank=True)


class AIQualitativeRequestSerializer(serializers.Serializer):
    text = serializers.CharField(required=True)
    analysis_type = serializers.CharField(required=False, default='sentiment_and_themes')


class AIJobReviewSerializer(serializers.Serializer):
    accepted = serializers.BooleanField(required=True)
    feedback = serializers.CharField(required=False, allow_blank=True, default='')
    target_field = serializers.CharField(required=False, default='phong_van_chi_tiet')
    apply_to_submission = serializers.BooleanField(required=False, default=True)

