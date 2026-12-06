@echo off
chcp 65001 >nul
title 桂农通 - 服务启动工具

echo ════════════════════════════════════════════════════════════
echo   桂农通 (GuinongTong) - 一键启动工具
echo   版本: 1.0.0
echo ════════════════════════════════════════════════════════════
echo.

:: 检查Node.js是否安装
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ 错误：未检测到 Node.js
    echo.
    echo 请先安装 Node.js:
    echo   下载地址: https://nodejs.org/
    echo   推荐版本: v18 LTS 或更高版本
    echo.
    pause
    exit /b 1
)

echo ✅ Node.js 版本:
node --version
echo.

:: 检查npm是否可用
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ 错误：未检测到 npm
    pause
    exit /b 1
)

echo ✅ npm 版本:
npm --version
echo.

:: 设置项目目录
set "PROJECT_DIR=%~dp0"
cd /d "%PROJECT_DIR%"

echo 📁 项目目录: %PROJECT_DIR%
echo.

:: 检查端口占用
echo 🔍 检查端口占用情况...
netstat -ano | findstr ":3001 " >nul 2>nul
if %errorlevel% equ 0 (
    echo ⚠️  警告: 端口 3001 已被占用！
    echo.
    echo 正在尝试查找占用进程...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001 "') do (
        echo   进程 PID: %%a
        tasklist | findstr "%%a"
    )
    echo.
    echo 请选择操作：
    echo   1. 终止占用进程并继续
    echo   2. 退出并手动处理
    echo.
    set /p choice="请输入选项 (1/2): "
    if "%choice%"=="1" (
        for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001 "') do (
            echo 正在终止进程 %%a...
            taskkill /PID %%a /F >nul 2>nul
        )
        echo ✅ 进程已终止
    ) else (
        echo 用户取消操作
        pause
        exit /b 1
    )
    echo.
)

netstat -ano | findstr ":5173 " >nul 2>nul
if %errorlevel% equ 0 (
    echo ⚠️  警告: 端口 5173 已被占用（前端开发服务器）
    echo.
)

echo.
echo ════════════════════════════════════════════════════════════
echo   开始安装依赖和启动服务...
echo ════════════════════════════════════════════════════════════
echo.

:: 安装后端依赖
echo [1/4] 📦 安装后端依赖...
cd backend
if not exist node_modules (
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ 后端依赖安装失败！
        pause
        exit /b 1
    )
    echo ✅ 后端依赖安装完成
) else (
    echo ✅ 后端依赖已存在，跳过安装
)
echo.

:: 安装前端依赖
echo [2/4] 📦 安装前端依赖...
cd ..\frontend
if not exist node_modules (
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ 前端依赖安装失败！
        pause
        exit /b 1
    )
    echo ✅ 前端依赖安装完成
) else (
    echo ✅ 前端依赖已存在，跳过安装
)
echo.

:: 检查MySQL连接
echo [3/4] 🗄️  检查数据库配置...
cd ..\backend
if exist .env (
    echo ✅ 找到环境配置文件 (.env)
    for /f "tokens=2 delims==" %%a in ('findstr "DB_HOST" .env') do set DB_HOST=%%a
    for /f "tokens=2 delims==" %%a in ('findstr "DB_PORT" .env') do set DB_PORT=%%a
    for /f "tokens=2 delims==" %%a in ('findstr "DB_NAME" .env') do set DB_NAME=%%a
    
    echo   数据库主机: %DB_HOST%
    echo   数据库端口: %DB_PORT%
    echo   数据库名称: %DB_NAME%
    
    :: 尝试测试MySQL连接（需要mysql客户端）
    where mysql >nul 2>nul
    if %errorlevel% equ 0 (
        mysql -h %DB_HOST% -P %DB_PORT% -u root -p1234 -e "SELECT 1" %DB_NAME% >nul 2>nul
        if %errorlevel% equ 0 (
            echo ✅ 数据库连接成功
        ) else (
            echo ⚠️  无法验证数据库连接（可能MySQL未启动或密码错误）
            echo   请确保 MySQL 服务正在运行
        )
    ) else (
        echo ℹ️  未检测到 MySQL 客户端，跳过数据库连接测试
    )
) else (
    echo ⚠️  未找到 .env 文件，使用默认配置
)

echo.
echo [4/7] 🚀 启动后端服务 (端口 3001)...

:: 启动后端服务（在新窗口）
start "桂农通-后端服务" cmd /k "cd backend && set NODE_ENV=development && npm run dev"

:: 等待后端启动
echo ⏳ 等待后端服务启动...
timeout /t 3 /nobreak >nul

:: 验证后端是否启动成功
curl -s http://localhost:3001/health >nul 2>nul
if %errorlevel% equ 0 (
    echo ✅ 后端服务启动成功！
    echo   地址: http://localhost:3001
    echo   API: http://localhost:3001/api
) else (
    echo ⚠️  后端服务可能仍在启动中，请稍等片刻...
    echo   如果长时间无响应，请检查上方的新窗口中的错误信息
)
echo.

echo [5/7] 🚀 启动前端开发服务器 (端口 5173)...
echo.

:: 启动前端服务（在新窗口）
start "桂农通-前端服务" cmd /k "cd frontend && npm run dev"

:: 等待前端启动
echo ⏳ 等待前端服务启动...
timeout /t 5 /nobreak >nul

echo.
echo ════════════════════════════════════════════════════════════
echo   ✅ 所有服务已启动！
echo ════════════════════════════════════════════════════════════
echo.
echo   📱 前端地址: http://localhost:5173
echo   🔧 后端API:  http://localhost:3001/api
echo   ❤️  健康检查: http://localhost:3001/health
echo.
echo   📋 常用命令：
echo     • 农户端: http://localhost:5173/farmer
echo     • 采购商: http://localhost:5173/buyer
echo     • 管理员: http://localhost:5173/admin
echo.
echo   💡 提示：
echo     • 如果页面无法打开，请等待10-20秒让服务完全启动
echo     • 按 Ctrl+C 可停止对应的服务窗口
echo     • 遇到问题请查看对应窗口的错误信息
echo.
echo   🐛 问题排查：
echo     • 网络连接失败 → 运行 troubleshoot.bat
echo     • 数据库错误 → 检查 MySQL 服务是否运行
echo     • 端口被占用 → 此脚本会自动检测并提示
echo.
echo ════════════════════════════════════════════════════════════

:: 自动打开浏览器
echo.
set /p open_browser="是否自动打开浏览器？(Y/n): "
if /i "%open_browser%"=="" set open_browser=Y
if /i "%openbrowser%"=="Y" (
    echo 🌐 正在打开浏览器...
    start http://localhost:5173
)

echo.
pause