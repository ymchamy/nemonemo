"""sandbox 큐 작업 (인터넷 차단 컨테이너).

지금은 동적 분석 방식이 미정이라 더미 작업과 격리 자가진단만 있음.
"""
import os
import socket

from common.celery_app import app  # noqa: F401


@app.task(name="sandbox.dynamic_scan", time_limit=120)
def dynamic_scan(scan_id):
    js_dir = f"/shared/{scan_id}/js"
    files = os.listdir(js_dir) if os.path.isdir(js_dir) else []
    return {"status": "not_implemented", "files_visible": len(files)}


def _can_connect(host, port):
    try:
        socket.create_connection((host, port), timeout=3).close()
        return True
    except OSError:
        return False


@app.task(name="sandbox.selftest", time_limit=30)
def selftest():
    """격리가 제대로 됐는지 확인. 기대값: internet/dns/host_pc/shared_write/rootfs_write 모두 False."""
    try:
        socket.gethostbyname("google.com")
        dns = True
    except OSError:
        dns = False

    try:
        with open("/shared/.write_test", "w") as f:
            f.write("x")
        shared_write = True
    except OSError:
        shared_write = False

    try:
        with open("/app/.write_test", "w") as f:
            f.write("x")
        rootfs_write = True
    except OSError:
        rootfs_write = False

    result = {
        "internet": _can_connect("1.1.1.1", 443),
        "host_pc": _can_connect("host.docker.internal", 5000),   # 내 PC 접근
        "dns": dns,
        "redis": True,             # 이 작업이 실행됐다는 것 자체가 redis 연결 증거
        "shared_readable": os.access("/shared", os.R_OK),
        "shared_write": shared_write,
        "rootfs_write": rootfs_write,
        "uid": os.getuid(),
    }
    result["isolated_ok"] = (not result["internet"] and not result["dns"] and not result["host_pc"]
                             and not shared_write and not rootfs_write and result["uid"] != 0)
    return result
