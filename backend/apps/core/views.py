import time
import sys
from django.db import connection
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, serializers
from rest_framework.permissions import AllowAny

class HealthSerializer(serializers.Serializer):
    status = serializers.CharField(read_only=True)

class HealthCheckView(APIView):
    """
    Comprehensive system health check.
    Verifies database connectivity, latency, and system readiness.
    """
    permission_classes = [AllowAny]
    serializer_class = HealthSerializer

    def get(self, request):
        db_status = "unhealthy"
        db_latency_ms = None
        start = time.time()
        
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                row = cursor.fetchone()
                if row and row[0] == 1:
                    db_status = "healthy"
                    db_latency_ms = round((time.time() - start) * 1000, 2)
        except Exception as e:
            db_status = f"error: {str(e)}"

        overall_healthy = (db_status == "healthy")

        payload = {
            "status": "healthy" if overall_healthy else "degraded",
            "timestamp": timezone.now().isoformat(),
            "environment": "production" if not connection.settings_dict.get('DEBUG', False) else "development",
            "services": {
                "database": {
                    "engine": connection.vendor,
                    "status": db_status,
                    "latency_ms": db_latency_ms,
                },
                "python": {
                    "version": sys.version.split()[0],
                    "platform": sys.platform
                }
            }
        }

        return Response(
            payload, 
            status=status.HTTP_200_OK if overall_healthy else status.HTTP_503_SERVICE_UNAVAILABLE
        )

