import json
import time
import uuid
from datetime import datetime, timezone, timedelta
import requests
from django.conf import settings
from django.utils import timezone as dj_timezone

from .models import Webhook, WebhookDelivery, WebhookAttempt
from .security import compute_signature
from .ssrf_guard import validate_webhook_url, SSRFValidationError
from apps.audit.models import AuditEvent


MAX_RESPONSE_BODY_CHARS = 16384  # 16 KB max stored in DB


def dispatch_event(project, event_type: str, payload_data: dict, submission_uuid: str = None) -> list[WebhookDelivery]:
    """
    Find matching active webhooks for a project and create/trigger deliveries.
    """
    webhooks = Webhook.objects.filter(
        project=project,
        is_active=True
    )

    matching_webhooks = [
        wh for wh in webhooks
        if not wh.events or event_type in wh.events or '*' in wh.events
    ]

    deliveries = []
    event_id = f"evt-{uuid.uuid4().hex[:12]}"
    now_iso = dj_timezone.now().isoformat()

    full_payload = {
        'id': event_id,
        'event': event_type,
        'createdAt': now_iso,
        'projectId': str(project.id),
        'organizationId': str(project.organization_id),
        'submissionUuid': submission_uuid,
        'data': payload_data,
    }

    for wh in matching_webhooks:
        delivery = WebhookDelivery.objects.create(
            webhook=wh,
            project=project,
            submission_uuid=submission_uuid,
            event_type=event_type,
            event_id=event_id,
            payload=full_payload,
            status='pending',
            max_retries=3
        )
        deliveries.append(delivery)
        # Execute delivery
        execute_delivery(delivery.id)

    return deliveries


def execute_delivery(delivery_id: str) -> WebhookDelivery:
    """
    Execute HTTP request for a webhook delivery with SSRF protection, HMAC signature, and retry logic.
    """
    try:
        delivery = WebhookDelivery.objects.select_related('webhook', 'project').get(pk=delivery_id)
    except WebhookDelivery.DoesNotExist:
        return None

    webhook = delivery.webhook
    target_url = webhook.target_url

    # Check SSRF protection
    try:
        validate_webhook_url(target_url)
    except SSRFValidationError as e:
        delivery.status = 'failed'
        delivery.error = f"SSRF Guard Blocked: {str(e)}"
        delivery.response_code = 0
        delivery.duration_ms = 0
        delivery.delivered_at = dj_timezone.now()
        delivery.save()

        WebhookAttempt.objects.create(
            delivery=delivery,
            attempt_number=delivery.retry_count + 1,
            response_code=0,
            response_body='',
            duration_ms=0,
            error=delivery.error
        )
        return delivery

    # Prepare payload and HMAC signature
    payload_bytes = json.dumps(delivery.payload, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
    sig_header, timestamp = compute_signature(webhook.secret_token, payload_bytes)

    headers = {
        'Content-Type': 'application/json',
        'User-Agent': 'Munashi-Webhook-Dispatcher/1.0',
        'X-Munashi-Signature': sig_header,
        'X-Munashi-Delivery-Id': str(delivery.id),
        'X-Munashi-Event-Id': str(delivery.event_id),
        'X-Munashi-Event-Type': str(delivery.event_type),
    }

    attempt_num = delivery.retry_count + 1
    start_time = time.time()
    response_code = None
    response_body = ''
    error_msg = ''
    is_success = False
    is_retryable = False

    try:
        resp = requests.post(
            target_url,
            data=payload_bytes,
            headers=headers,
            timeout=(3.0, 6.0),
            allow_redirects=False,
            stream=True
        )
        duration_ms = int((time.time() - start_time) * 1000)
        response_code = resp.status_code

        # Read only up to max response size
        raw_body = resp.raw.read(MAX_RESPONSE_BODY_CHARS, decode_content=True)
        try:
            response_body = raw_body.decode('utf-8', errors='replace')
        except Exception:
            response_body = '<binary>'

        if 200 <= response_code < 300:
            is_success = True
        elif response_code in (429, 500, 502, 503, 504):
            is_retryable = True
            error_msg = f"Máy chủ đích phản hồi mã lỗi {response_code}"
        else:
            error_msg = f"HTTP {response_code} (Không thử lại)"

    except requests.exceptions.Timeout as e:
        duration_ms = int((time.time() - start_time) * 1000)
        is_retryable = True
        error_msg = f"Yêu cầu quá thời gian (Timeout): {str(e)}"
    except requests.exceptions.RequestException as e:
        duration_ms = int((time.time() - start_time) * 1000)
        is_retryable = True
        error_msg = f"Lỗi kết nối mạng: {str(e)}"
    except Exception as e:
        duration_ms = int((time.time() - start_time) * 1000)
        error_msg = f"Lỗi không xác định: {str(e)}"

    # Record Attempt
    WebhookAttempt.objects.create(
        delivery=delivery,
        attempt_number=attempt_num,
        response_code=response_code,
        response_body=response_body[:MAX_RESPONSE_BODY_CHARS],
        duration_ms=duration_ms,
        error=error_msg
    )

    delivery.response_code = response_code
    delivery.response_body = response_body[:MAX_RESPONSE_BODY_CHARS]
    delivery.duration_ms = duration_ms
    delivery.error = error_msg
    delivery.delivered_at = dj_timezone.now()

    if is_success:
        delivery.status = 'success'
        delivery.next_retry_at = None
    elif is_retryable and delivery.retry_count < delivery.max_retries:
        delivery.retry_count += 1
        delivery.status = 'retrying'
        backoff_seconds = (2 ** delivery.retry_count) * 2  # 4s, 8s, 16s
        delivery.next_retry_at = dj_timezone.now() + timedelta(seconds=backoff_seconds)
    else:
        delivery.status = 'failed'
        delivery.next_retry_at = None

    delivery.save()

    # Log audit event
    action_name = 'WEBHOOK_DELIVERED' if is_success else 'WEBHOOK_FAILED'
    AuditEvent.log(
        action=action_name,
        resource_type='Webhook',
        resource_id=delivery.webhook_id,
        resource_name=webhook.name,
        changes={
            'deliveryId': delivery.id,
            'eventType': delivery.event_type,
            'responseCode': response_code,
            'durationMs': duration_ms,
            'status': delivery.status,
            'attempt': attempt_num
        }
    )

    return delivery

