#!/usr/bin/env python
"""
Munashi Toolbox - Production API Performance & Concurrency Benchmark Suite
Tests endpoints under concurrency tiers (10, 25, 50, 100 concurrent workers),
records latency percentiles (Min, Avg, P50, P95, P99, Max), throughput (RPS),
and error rates.
"""

import sys
import time
import json
import statistics
import urllib.request
import urllib.error
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
BASE_URL = "http://127.0.0.1:8000"

import os
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

import django
django.setup()

from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import RefreshToken

def get_auth_token():
    """Generates a valid JWT access token directly via SimpleJWT for a dedicated benchmark user."""
    User = get_user_model()
    user, _ = User.objects.get_or_create(
        email="benchmark@munashi.org",
        defaults={
            "full_name": "Benchmark Load Tester",
            "is_active": True
        }
    )
    refresh = RefreshToken.for_user(user)
    return str(refresh.access_token)

def execute_request(url: str, token: str = None) -> dict:
    """Executes a single HTTP request and measures latency in milliseconds."""
    start_time = time.perf_counter()
    headers = {"User-Agent": "MunashiBenchmark/1.0"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    
    req = urllib.request.Request(url, headers=headers)
    status_code = None
    success = False
    error_msg = None

    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            status_code = response.getcode()
            response.read()
            success = (200 <= status_code < 400)
    except urllib.error.HTTPError as e:
        status_code = e.code
        success = (200 <= status_code < 400)
        error_msg = str(e)
    except Exception as e:
        error_msg = str(e)

    elapsed_ms = (time.perf_counter() - start_time) * 1000.0
    return {
        "success": success,
        "status_code": status_code,
        "latency_ms": elapsed_ms,
        "error": error_msg
    }

def run_concurrency_tier(name: str, url: str, concurrency: int, total_requests: int, token: str = None) -> dict:
    """Runs a batch of requests across a pool of concurrent threads."""
    print(f"[*] Running Benchmark: {name} | Concurrency: {concurrency} | Total Requests: {total_requests}...")
    
    latencies = []
    success_count = 0
    fail_count = 0
    errors = []

    wall_start = time.perf_counter()

    with ThreadPoolExecutor(max_workers=concurrency) as executor:
        futures = [executor.submit(execute_request, url, token) for _ in range(total_requests)]
        for f in as_completed(futures):
            res = f.result()
            latencies.append(res["latency_ms"])
            if res["success"]:
                success_count += 1
            else:
                fail_count += 1
                if res["error"] and len(errors) < 5:
                    errors.append(res["error"])

    wall_elapsed = time.perf_counter() - wall_start
    rps = total_requests / wall_elapsed if wall_elapsed > 0 else 0

    sorted_lat = sorted(latencies)
    min_lat = min(sorted_lat) if sorted_lat else 0
    max_lat = max(sorted_lat) if sorted_lat else 0
    avg_lat = statistics.mean(sorted_lat) if sorted_lat else 0
    med_lat = statistics.median(sorted_lat) if sorted_lat else 0
    
    # Calculate Percentiles
    p95_idx = int(len(sorted_lat) * 0.95)
    p99_idx = int(len(sorted_lat) * 0.99)
    p95_lat = sorted_lat[min(p95_idx, len(sorted_lat) - 1)] if sorted_lat else 0
    p99_lat = sorted_lat[min(p99_idx, len(sorted_lat) - 1)] if sorted_lat else 0

    result = {
        "name": name,
        "endpoint": url,
        "concurrency": concurrency,
        "total_requests": total_requests,
        "successful_requests": success_count,
        "failed_requests": fail_count,
        "error_rate_pct": round((fail_count / total_requests) * 100, 2),
        "wall_time_seconds": round(wall_elapsed, 3),
        "requests_per_second": round(rps, 2),
        "latencies_ms": {
            "min": round(min_lat, 2),
            "avg": round(avg_lat, 2),
            "p50_median": round(med_lat, 2),
            "p95": round(p95_lat, 2),
            "p99": round(p99_lat, 2),
            "max": round(max_lat, 2)
        },
        "sample_errors": errors
    }

    print(f"    -> Done in {wall_elapsed:.2f}s | RPS: {rps:.1f} | Avg: {avg_lat:.1f}ms | P95: {p95_lat:.1f}ms | P99: {p99_lat:.1f}ms | Errors: {fail_count}")
    return result

def main():
    print("=" * 70)
    print("MUNASHI TOOLBOX: COMPREHENSIVE PERFORMANCE & LOAD BENCHMARK")
    print(f"Target Base URL: {BASE_URL}")
    print("=" * 70)

    token = get_auth_token()
    if token:
        print("[+] Acquired JWT authentication token for protected endpoints.")
    else:
        print("[!] Running with public authentication credentials.")

    endpoints = [
        {"name": "Health Check (Lightweight API)", "path": "/api/v1/health/", "auth": False},
        {"name": "Billing Plans (Read-Heavy Cacheable API)", "path": "/api/v1/billing/plans/", "auth": True},
        {"name": "Projects List (Database ORM API)", "path": "/api/v1/projects/", "auth": True},
        {"name": "Audit Logs (Administrative Aggregation API)", "path": "/api/v1/audit/logs/", "auth": True}
    ]

    concurrency_tiers = [
        {"concurrency": 5, "requests": 25},
        {"concurrency": 10, "requests": 50},
        {"concurrency": 25, "requests": 75},
        {"concurrency": 50, "requests": 100}
    ]

    benchmark_results = []

    for ep in endpoints:
        url = f"{BASE_URL}{ep['path']}"
        t = token if ep["auth"] else None
        print(f"\n--- Testing Endpoint: {ep['name']} ({ep['path']}) ---")
        for tier in concurrency_tiers:
            res = run_concurrency_tier(
                name=ep["name"],
                url=url,
                concurrency=tier["concurrency"],
                total_requests=tier["requests"],
                token=t
            )
            benchmark_results.append(res)
            # Brief pause to let sockets recycle
            time.sleep(0.3)

    out_file = BACKEND_DIR / "scripts" / "benchmark_results.json"
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(benchmark_results, f, indent=2)

    print("\n" + "=" * 70)
    print("BENCHMARK SUMMARY RESULTS TABLE")
    print("=" * 70)
    print(f"{'Endpoint':<25} | {'Conc':<4} | {'Reqs':<4} | {'RPS':<7} | {'Avg(ms)':<7} | {'P95(ms)':<7} | {'P99(ms)':<7} | {'Err%'}")
    print("-" * 75)
    for r in benchmark_results:
        print(f"{r['name'][:25]:<25} | {r['concurrency']:<4} | {r['total_requests']:<4} | {r['requests_per_second']:<7.1f} | {r['latencies_ms']['avg']:<7.1f} | {r['latencies_ms']['p95']:<7.1f} | {r['latencies_ms']['p99']:<7.1f} | {r['error_rate_pct']}%")

    print(f"\n[+] Full benchmark JSON saved to: {out_file}")

if __name__ == "__main__":
    main()
