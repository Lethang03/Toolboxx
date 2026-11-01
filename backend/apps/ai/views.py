from decimal import Decimal
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from apps.projects.models import Project
from apps.submissions.models import Submission, SubmissionAttachment, SubmissionRevision
from .models import AIJob, AIJobReview
from .serializers import (
    AIJobSerializer,
    AITranscriptionRequestSerializer,
    AITranslationRequestSerializer,
    AIQualitativeRequestSerializer,
    AIJobReviewSerializer,
)
from .security import redact_sensitive_prompt, validate_project_tenant
from .providers.factory import get_ai_provider


class AIProjectJobListAPIView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = AIJobSerializer

    def get(self, request, project_id):
        project = get_object_or_404(Project, id=project_id)
        validate_project_tenant(request.user, project)

        jobs = AIJob.objects.filter(project=project).order_by('-created_at')
        serializer = AIJobSerializer(jobs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class AITranscribeAPIView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = AITranscriptionRequestSerializer

    def post(self, request, project_id):
        project = get_object_or_404(Project, id=project_id)
        validate_project_tenant(request.user, project)

        serializer = AITranscriptionRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        submission_id = validated.get('submission_id')
        attachment_id = validated.get('attachment_id')
        language = validated.get('language', 'vi')

        submission = None
        if submission_id:
            submission = Submission.objects.filter(id=submission_id, project=project).first()

        attachment = None
        audio_name = 'audio_interview.mp3'
        if attachment_id:
            attachment = SubmissionAttachment.objects.filter(id=attachment_id).first()
            if attachment:
                audio_name = attachment.original_name

        provider = get_ai_provider()
        res = provider.transcribe(audio_name, language=language)

        cost = Decimal(str(round(res['audio_seconds'] * 0.0001, 4)))
        job = AIJob.objects.create(
            project=project,
            organization=project.organization,
            submission=submission,
            attachment=attachment,
            job_type='transcription',
            status='completed',
            input_snippet=f"{audio_name} ({int(res['audio_seconds'] // 60)}m {int(res['audio_seconds'] % 60)}s)",
            input_text=audio_name,
            result_text=res['text'],
            confidence_score=res['confidence_score'],
            provider_name=res['provider'],
            tokens_used=res['tokens_used'],
            audio_seconds=res['audio_seconds'],
            estimated_cost=cost,
            metadata={'segments': res.get('segments', [])},
            created_by=request.user,
        )

        return Response(AIJobSerializer(job).data, status=status.HTTP_201_CREATED)


class AITranslateAPIView(APIView):
    serializer_class = AITranslationRequestSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request, project_id):
        project = get_object_or_404(Project, id=project_id)
        validate_project_tenant(request.user, project)

        serializer = AITranslationRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        raw_text = validated['text']
        clean_text = redact_sensitive_prompt(raw_text)
        source_lang = validated.get('source_lang', 'vi')
        target_lang = validated.get('target_lang', 'en')
        submission_id = validated.get('submission_id')

        submission = None
        if submission_id:
            submission = Submission.objects.filter(id=submission_id, project=project).first()

        provider = get_ai_provider()
        res = provider.translate(clean_text, source_lang=source_lang, target_lang=target_lang)

        cost = Decimal(str(round(res['tokens_used'] * 0.00002, 4)))
        job = AIJob.objects.create(
            project=project,
            organization=project.organization,
            submission=submission,
            job_type='translation',
            status='completed',
            input_snippet=clean_text[:60] + ('...' if len(clean_text) > 60 else ''),
            input_text=clean_text,
            result_text=res['translated_text'],
            confidence_score=0.99,
            provider_name=res['provider'],
            tokens_used=res['tokens_used'],
            estimated_cost=cost,
            metadata={'source_lang': source_lang, 'target_lang': target_lang},
            created_by=request.user,
        )

        return Response({
            'job': AIJobSerializer(job).data,
            'translated_text': res['translated_text'],
            'translation': res['translated_text'],
        }, status=status.HTTP_200_OK)


class AIAnalyzeAPIView(APIView):
    serializer_class = AIQualitativeRequestSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request, project_id):
        project = get_object_or_404(Project, id=project_id)
        validate_project_tenant(request.user, project)

        serializer = AIQualitativeRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        raw_text = validated['text']
        clean_text = redact_sensitive_prompt(raw_text)
        analysis_type = validated.get('analysis_type', 'sentiment_and_themes')

        provider = get_ai_provider()
        res = provider.analyze(clean_text, analysis_type=analysis_type)

        cost = Decimal(str(round(res['tokens_used'] * 0.00003, 4)))
        job = AIJob.objects.create(
            project=project,
            organization=project.organization,
            job_type='qualitative_analysis',
            status='completed',
            input_snippet=clean_text[:60] + ('...' if len(clean_text) > 60 else ''),
            input_text=clean_text,
            result_text=res['summary'],
            confidence_score=0.97,
            provider_name=res['provider'],
            tokens_used=res['tokens_used'],
            estimated_cost=cost,
            metadata={'sentiment': res['sentiment'], 'themes': res['themes']},
            created_by=request.user,
        )

        return Response({
            'job': AIJobSerializer(job).data,
            'analysis': res,
        }, status=status.HTTP_200_OK)


class AIJobReviewAPIView(APIView):
    serializer_class = AIJobReviewSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request, project_id, job_id):
        project = get_object_or_404(Project, id=project_id)
        validate_project_tenant(request.user, project)

        job = get_object_or_404(AIJob, id=job_id, project=project)
        serializer = AIJobReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        accepted = validated['accepted']
        feedback = validated.get('feedback', '')
        target_field = validated.get('target_field', 'phong_van_chi_tiet')
        apply_to_sub = validated.get('apply_to_submission', True)

        applied = False
        applied_at = None
        if accepted and apply_to_sub and job.submission:
            sub = job.submission
            answers = dict(sub.answers or {})
            answers[target_field] = job.result_text
            sub.answers = answers
            sub.revision_number += 1
            sub.save(update_fields=['answers', 'revision_number', 'updated_at'])

            SubmissionRevision.objects.create(
                submission=sub,
                revision_number=sub.revision_number,
                answers_snapshot=answers,
                location_snapshot=sub.location,
                changed_by=request.user,
                changes={target_field: job.result_text},
            )
            applied = True
            applied_at = timezone.now()

        review = AIJobReview.objects.create(
            job=job,
            reviewed_by=request.user,
            accepted=accepted,
            feedback=feedback,
            target_field=target_field,
            applied_to_submission=applied,
            applied_at=applied_at,
        )

        return Response({
            'review_id': review.id,
            'job_id': job.id,
            'accepted': review.accepted,
            'applied_to_submission': applied,
            'message': 'Đã ghi nhận phản hồi và cập nhật phiếu khảo sát thành công' if applied else 'Đã ghi nhận phản hồi'
        }, status=status.HTTP_200_OK)

