"""SSRF 방지: 내부망·로컬 주소로 가는 요청 차단.

사용자가 http://redis:6379, http://192.168.0.1(공유기), http://host.docker.internal(내 PC)
같은 주소를 넣으면 worker-browser가 대신 접속해버리는 문제를 막는다.
"""
import ipaddress
import socket
from functools import lru_cache
from urllib.parse import urlparse

BLOCKED_HOSTS = {"localhost", "host.docker.internal", "gateway.docker.internal",
                 "redis", "flask", "worker-browser", "worker-sandbox"}


def _ip_is_public(ip_str):
    ip = ipaddress.ip_address(ip_str)
    if ip.version == 6 and ip.ipv4_mapped:
        ip = ip.ipv4_mapped
    return ip.is_global and not ip.is_multicast


@lru_cache(maxsize=1024)
def host_is_public(host):
    host = (host or "").strip("[]").lower().rstrip(".")
    if not host or host in BLOCKED_HOSTS or host.endswith((".internal", ".local", ".localhost")):
        return False
    try:
        infos = socket.getaddrinfo(host, None)
    except OSError:
        return False
    addrs = {i[4][0] for i in infos}
    return bool(addrs) and all(_ip_is_public(a) for a in addrs)


def url_is_public(url):
    p = urlparse(url)
    if p.scheme not in ("http", "https"):
        return False
    return host_is_public(p.hostname)
