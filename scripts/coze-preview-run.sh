#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_DIR"

export PORT=5000

echo "=== 桂农通 Preview 启动 ==="
echo "项目目录: $PROJECT_DIR"

if [ ! -d "frontend/dist" ]; then
    echo "构建产物不存在，执行构建..."
    bash "$SCRIPT_DIR/coze-preview-build.sh"
fi

fuser -k 5000/tcp 2>/dev/null || true
sleep 1

cd frontend && exec npx serve -s dist -l 5000
