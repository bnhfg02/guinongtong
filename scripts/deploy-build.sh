#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_DIR"

echo "=== 桂农通 Deploy 构建 ==="
echo "项目目录: $PROJECT_DIR"

if [ ! -d "node_modules" ]; then
    echo "安装根目录依赖..."
    pnpm install
fi

if [ ! -d "frontend/node_modules" ]; then
    echo "安装前端依赖..."
    cd frontend && pnpm install && cd ..
fi

echo "构建前端（启用 mock）..."
cd frontend && VITE_ENABLE_MOCK=true pnpm run build && cd ..

echo "=== 构建完成 ==="
echo "构建产物: $PROJECT_DIR/frontend/dist"
