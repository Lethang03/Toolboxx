import ipaddress
import socket
import urllib.parse
from django.conf import settings


class SSRFValidationError(Exception):
    """Raised when a target URL fails SSRF security checks."""
    pass


DISALLOWED_NETWORKS = [
    ipaddress.ip_network('127.0.0.0/8'),       # IPv4 loopback
    ipaddress.ip_network('10.0.0.0/8'),        # RFC 1918 Private
    ipaddress.ip_network('172.16.0.0/12'),     # RFC 1918 Private
    ipaddress.ip_network('192.168.0.0/16'),    # RFC 1918 Private
    ipaddress.ip_network('169.254.0.0/16'),    # Link-Local / Cloud Metadata
    ipaddress.ip_network('0.0.0.0/8'),         # Current network
    ipaddress.ip_network('100.64.0.0/10'),     # Shared Address Space / CGNAT
    ipaddress.ip_network('192.0.0.0/24'),      # IETF Protocol Assignments
    ipaddress.ip_network('192.0.2.0/24'),      # TEST-NET-1
    ipaddress.ip_network('198.51.100.0/24'),   # TEST-NET-2
    ipaddress.ip_network('203.0.113.0/24'),    # TEST-NET-3
    ipaddress.ip_network('224.0.0.0/4'),       # Multicast
    ipaddress.ip_network('240.0.0.0/4'),       # Reserved
    ipaddress.ip_network('255.255.255.255/32'),# Broadcast
    ipaddress.ip_network('::1/128'),           # IPv6 loopback
    ipaddress.ip_network('fc00::/7'),          # IPv6 Unique Local Address
    ipaddress.ip_network('fe80::/10'),         # IPv6 Link-Local
    ipaddress.ip_network('ff00::/8'),          # IPv6 Multicast
    ipaddress.ip_network('::/128'),            # IPv6 Unspecified
]

ALLOWED_SCHEMES = {'http', 'https'}
ALLOWED_PORTS = {80, 443, 8080, 8443}


def validate_webhook_url(url: str, allow_local_for_testing: bool = None) -> str:
    """
    Validate target URL against SSRF vulnerabilities.
    Returns the validated URL or raises SSRFValidationError.
    """
    if allow_local_for_testing is None:
        allow_local_for_testing = getattr(settings, 'WEBHOOK_ALLOW_LOCAL_TESTING', False)

    if not url or not isinstance(url, str):
        raise SSRFValidationError("URL không được để trống")

    try:
        parsed = urllib.parse.urlparse(url)
    except Exception as e:
        raise SSRFValidationError(f"URL không hợp lệ: {str(e)}")

    if parsed.scheme.lower() not in ALLOWED_SCHEMES:
        raise SSRFValidationError(f"Giao thức '{parsed.scheme}' không được hỗ trợ. Chỉ cho phép HTTP hoặc HTTPS.")

    hostname = parsed.hostname
    if not hostname:
        raise SSRFValidationError("URL thiếu hostname hợp lệ")

    hostname_lower = hostname.lower()

    # Block well-known metadata hostnames
    if hostname_lower in {
        'metadata.google.internal',
        'metadata.internal',
        'instance-data',
        '169.254.169.254',
    }:
        raise SSRFValidationError(f"Truy cập vào hostname '{hostname}' bị chặn bởi chính sách SSRF.")

    if hostname_lower == 'localhost' and not allow_local_for_testing:
        raise SSRFValidationError(f"Truy cập vào hostname '{hostname}' bị chặn bởi chính sách SSRF.")

    # Port checking
    port = parsed.port or (443 if parsed.scheme.lower() == 'https' else 80)
    if not allow_local_for_testing and port not in ALLOWED_PORTS:
        raise SSRFValidationError(f"Cổng {port} không nằm trong danh sách cổng cho phép ({ALLOWED_PORTS}).")

    # Resolve IP addresses
    try:
        addr_infos = socket.getaddrinfo(hostname, port, socket.AF_UNSPEC, socket.SOCK_STREAM)
    except socket.gaierror as e:
        if allow_local_for_testing:
            return url
        raise SSRFValidationError(f"Không thể phân giải DNS cho hostname '{hostname}': {str(e)}")

    if not addr_infos:
        raise SSRFValidationError(f"Không tìm thấy địa chỉ IP cho hostname '{hostname}'")

    for family, _, _, _, sockaddr in addr_infos:
        ip_str = sockaddr[0]
        try:
            ip_obj = ipaddress.ip_address(ip_str)
        except ValueError:
            raise SSRFValidationError(f"Địa chỉ IP không hợp lệ: {ip_str}")

        # IPv6 IPv4-mapped check
        if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj.ipv4_mapped:
            ip_obj = ip_obj.ipv4_mapped

        # Check against disallowed networks
        for net in DISALLOWED_NETWORKS:
            # If local testing is enabled, permit loopback only
            if allow_local_for_testing and (net == ipaddress.ip_network('127.0.0.0/8') or net == ipaddress.ip_network('::1/128')):
                continue
            if ip_obj in net:
                raise SSRFValidationError(
                    f"Địa chỉ IP đích {ip_str} thuộc dải mạng cấm ({net}). Không cho phép gọi mạng nội bộ."
                )

        if not (allow_local_for_testing and ip_obj.is_loopback):
            if ip_obj.is_loopback or ip_obj.is_private or ip_obj.is_link_local or ip_obj.is_multicast or ip_obj.is_reserved:
                raise SSRFValidationError(
                    f"Địa chỉ IP đích {ip_str} là địa chỉ đặc biệt/nội bộ. Bị chặn bởi SSRFGuard."
                )

    return url
