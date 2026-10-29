#!/usr/bin/env bash
# sandbox 격리 확인 (Git Bash / WSL / Linux)
set -e
echo "== sandbox 자가진단 =="
curl -s -X POST http://localhost:5000/api/debug/sandbox-selftest; echo
echo "== 직접 확인: sandbox에서 외부 접속 (실패해야 정상) =="
docker compose exec worker-sandbox python -c "import socket;socket.create_connection(('1.1.1.1',443),timeout=3)" \
  && echo "!! 인터넷 연결됨 (격리 실패)" || echo "OK: 외부 접속 차단됨"
