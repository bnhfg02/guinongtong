@echo off
chcp 65001 >nul
title 桂农通 - 网络问题诊断工具

echo ════════════════════════════════════════════════════════════
echo   桂农通 (GuinongTong) - 网络诊断与故障排查工具
echo ════════════════════════════════════════════════════════════
echo.

:: 获取当前时间
for /f "tokens=2 delims==" %%I in ('wmic os get localdatetime /value') do set datetime=%%I
set datetime=%datetime:~0,8%-%datetime:~8,6%
echo 📅 诊断时间: %datetime%
echo.

echo ========================================
echo  1. 系统环境检查
echo ========================================
echo.

echo [1.1] 操作系统信息:
ver | findstr /i "windows"
echo.

echo [1.2] Node.js 环境:
where node >nul 2>nul
if %errorlevel% equ 0 (
    echo ✅ Node.js 已安装
    node --version
) else (
    echo ❌ Node.js 未安装！
    echo   请从 https://nodejs.org/ 下载并安装
)
echo.

echo [1.3] npm 版本:
where npm >nul 2>nul
if %errorlevel% equ 0 (
    npm --version
) else (
    echo ❌ npm 未找到
)
echo.

echo ========================================
echo  2. 网络连接测试
echo ========================================
echo.

echo [2.1] 本地网络状态:
ipconfig | findstr /i "IPv4"
ping -n 1 127.0.0.1 >nul 2>nul
if %errorlevel% equ 0 (
    echo ✅ 本地回环地址 (127.0.0.1) 可达
) else (
    echo ❌ 本地回环地址不可达！
)
echo.

echo [2.2] 测试 localhost 连接:
ping -n 1 localhost >nul 2>nul
if %errorlevel% equ 0 (
    echo ✅ localhost 可解析
) else (
    echo ❌ localhost 无法解析！
    echo   请检查 hosts 文件 (C:\Windows\System32\drivers\etc\hosts)
)
echo.

echo [2.3] 网络连通性测试:
ping -n 2 8.8.8.8 >nul 2>nul
if %errorlevel% equ 0 (
    echo ✅ 外网连通正常（Google DNS）
) else (
    echo ❌ 无法连接外网！
    echo   请检查：
    echo     • 网线/WiFi是否连接
    echo     • 路由器是否工作正常
    echo     • 防火墙设置
)
echo.

echo ========================================
echo  3. 端口占用检查
echo ========================================
echo.

echo [3.1] 后端端口 (3001):
netstat -ano | findstr ":3001 " | findstr "LISTENING"
if %errorlevel% equ 0 (
    echo ✅ 端口 3001 正在监听
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001 " ^| findstr "LISTENING"') do (
        echo   进程 PID: %%a
        tasklist | findstr "%%a"
    )
) else (
    echo ❌ 端口 3001 未被监听！
    echo   后端服务可能未启动或启动失败
)
echo.

echo [3.2] 前端端口 (5173):
netstat -ano | findstr ":5173 " | findstr "LISTENING"
if %errorlevel% equ 0 (
    echo ✅ 端口 5173 正在监听（前端开发服务器）
) else (
    echo ⚠️  端口 5173 未被监听
    echo   前端服务可能未启动
)
echo.

echo [3.3] MySQL端口 (3306):
netstat -ano | findstr ":3306 " | findstr "LISTENING"
if %errorlevel% equ 0 (
    echo ✅ 端口 3306 正在监听（MySQL数据库）
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3306 " ^| findstr "LISTENING"') do (
        echo   进程 PID: %%a
        tasklist | findstr "%%a"
    )
) else (
    echo ⚠️  端口 3306 未被监听
    echo   MySQL 服务可能未运行
)
echo.

echo ========================================
echo  4. 服务响应测试
echo ========================================
echo.

echo [4.1] 后端健康检查:
curl -s -o nul -w "%%{http_code}" http://localhost:3001/health 2>nul
if %errorlevel% equ 0 (
    for /f %%a in ('curl -s -o nul -w "%%{http_code}" http://localhost:3001/health 2^nul') do set http_code=%%a
    if "%http_code%"=="200" (
        echo ✅ 后端服务正常响应 (HTTP 200)
        
        echo.
        echo   响应内容:
        curl -s http://localhost:3001/health
    ) else (
        echo ⚠️  后端服务返回 HTTP %http_code%
    )
) else (
    echo ❌ 无法连接后端服务！
    echo   可能原因：
    echo     • 后端服务未启动
    echo     • 防火墙阻止了连接
    echo     • 服务崩溃
)
echo.

echo [4.2] API接口测试:
curl -s -o nul -w "%%{http_code}" http://localhost:3001/api/products 2>nul
if %errorlevel% equ 0 (
    for /f %%a in ('curl -s -o nul -w "%%{http_code}" http://localhost:3001/api/products 2^nul') do set api_code=%%a
    echo API响应状态码: %api_code%
    
    if "%api_code%"=="200" (
        echo ✅ API接口正常
    ) else if "%api_code%"=="401" (
        echo ℹ️  API需要认证（这是正常的）
    ) else (
        echo ⚠️  API返回异常状态码
    )
) else (
    echo ❌ 无法访问API接口
)
echo.

echo ========================================
echo  5. 数据库连接测试
echo ========================================
echo.

where mysql >nul 2>nul
if %errorlevel% equ 0 (
    echo [5.1] MySQL客户端可用，尝试连接...
    
    :: 从.env读取配置
    if exist backend\.env (
        for /f "tokens=2 delims==" %%a in ('findstr "DB_HOST" backend\.env') do set DB_HOST=%%a
        for /f "tokens=2 delims==" %%a in ('findstr "DB_PORT" backend\.env') do set DB_PORT=%%a
        for /f "tokens=2 delims==" %%a in ('findstr "DB_USER" backend\.env') do set DB_USER=%%a
        for /f "tokens=2 delims==" %%a in ('findstr "DB_PASS" backend\.env') do set DB_PASS=%%a
        for /f "tokens=2 delims==" %%a in ('findstr "DB_NAME" backend\.env') do set DB_NAME=%%a
        
        echo   配置信息:
        echo     主机: %DB_HOST%
        echo     端口: %DB_PORT%
        echo     用户: %DB_USER%
        echo     数据库: %DB_NAME%
        echo.
        
        mysql -h %DB_HOST% -P %DB_PORT% -u %DB_USER% -p%DB_PASS% -e "SELECT VERSION();" %DB_NAME% >nul 2>nul
        if %errorlevel% equ 0 (
            echo ✅ 数据库连接成功！
            mysql -h %DB_HOST% -P %DB_PORT% -u %DB_USER% -p%DB_PASS% -e "SELECT VERSION() as MySQL_Version;" %DB_NAME%
        ) else (
            echo ❌ 数据库连接失败！
            echo.
            echo   可能原因：
            echo     • MySQL服务未启动
            echo     • 用户名或密码错误
            echo     • 数据库名不存在
            echo     • 防火墙阻止3306端口
            echo.
            echo   解决方案：
            echo     1. 启动MySQL服务：net start mysql
            echo     2. 检查 .env 文件中的数据库配置
            echo     3. 创建数据库：CREATE DATABASE guinongtong;
        )
    ) else (
        echo ⚠️  未找到 backend\.env 配置文件
    )
) else (
    echo ℹ️  未检测到 MySQL 客户端，跳过数据库测试
    echo   如需测试，请安装 MySQL 或使用其他数据库管理工具
)
echo.

echo ========================================
echo  6. 防火墙与安全软件检查
echo ========================================
echo.

echo [6.1] Windows防火墙状态:
netsh advfirewall show currentprofile state | findstr "State"
echo.

echo [6.2] 检查常见端口防火墙规则:
netsh advfirewall firewall show rule name=all dir=in | findstr "3001" >nul 2>nul
if %errorlevel% equ 0 (
    echo ✅ 发现端口3001的防火墙规则
) else (
    echo ℹ️  未发现端口3001的专用防火墙规则（通常不影响本地开发）
)

netsh advfirewall firewall show rule name=all dir=in | findstr "5173" >nul 2>nul
if %errorlevel% equ 0 (
    echo ✅ 发现端口5173的防火墙规则
) else (
    echo ℹ️  未发现端口5173的专用防火墙规则
)
echo.

echo ========================================
echo  7. 项目文件完整性检查
echo ========================================
echo.

echo [7.1] 检查关键文件:
set "MISSING_FILES="

if not exist "backend\package.json" set "MISSING_FILES=%MISSING_FILES% backend\package.json"
if not exist "backend\server.js" set "MISSING_FILES=%MISSING_FILES% backend\server.js"
if not exist "backend\app.js" set "MISSING_FILES=%MISSING_FILES% backend\app.js"
if not exist "backend\.env" set "MISSING_FILES=%MISSING_FILES% backend\.env"

if not exist "frontend\package.json" set "MISSING_FILES=%MISSING_FILES% frontend\package.json"
if not exist "frontend\vite.config.js" set "MISSING_FILES=%MISSING_FILES% frontend\vite.config.js"
if not exist "frontend\.env" set "MISSING_FILES=%MISSING_FILES% frontend\.env"

if defined MISSING_FILES (
    echo ❌ 缺少以下关键文件:
    echo %MISSING_FILES%
    echo.
    echo   请确保项目文件完整，或重新克隆项目
) else (
    echo ✅ 所有关键文件存在
)
echo.

echo [7.2] 检查 node_modules:
if not exist "backend\node_modules" (
    echo ⚠️  后端依赖未安装
    echo   请运行: cd backend && npm install
) else (
    echo ✅ 后端依赖已安装
)

if not exist "frontend\node_modules" (
    echo ⚠️  前端依赖未安装
    echo   请运行: cd frontend && npm install
) else (
    echo ✅ 前端依赖已安装
)
echo.

echo ========================================
echo  8. 日志与错误信息收集
echo ========================================
echo.

echo [8.1] 最近的后端日志（如果有）:
if exist "backend\logs\*.log" (
    dir /b /o-d backend\logs\*.log 2>nul | findstr /n "." | findstr "^1:" >nul
    if %errorlevel% equ 0 (
        for /f "tokens=1,* delims=: " %%a in ('dir /b /o-d backend\logs\*.log 2^| findstr /n "." ^| findstr "^1:"') do (
            echo   最新日志: %%b
            type "backend\logs\%%b" | more +0 | findstr /n "." | findstr "^[1-20]:" 
        )
    )
) else (
    echo ℹ️  未发现日志文件
)
echo.

echo ========================================
echo           📋 诊断总结与建议
echo ========================================
echo.

echo 根据以上检测结果，请按以下顺序排查问题：
echo.
echo 🔴 高优先级问题：
echo   1. 如果后端服务未启动 → 运行 start-services.bat
echo   2. 如果数据库连接失败 → 启动MySQL服务
echo   3. 如果端口被占用 → 终止占用进程或修改端口
echo.
echo 🟡 中优先级问题：
echo   4. 如果依赖未安装 → 运行 npm install
echo   5. 如果配置文件缺失 → 检查 .env.example 并创建 .env
echo.
echo 🟢 低优先级建议：
echo   6. 定期更新 Node.js 和依赖包版本
echo   7. 使用 VS Code 的终端查看实时日志
echo   8. 安装浏览器扩展 React DevTools 辅助调试
echo.
echo ========================================
echo.

set /p next_step="请选择下一步操作:"
echo   1. 启动所有服务（推荐）
echo   2. 仅启动后端
echo   3. 仅启动前端
echo   4. 重启MySQL服务
echo   5. 打开项目文档
echo   6. 导出完整诊断报告
echo   0. 退出
echo.
set /p choice="输入选项 (0-6): "

if "%choice%"=="1" (
    echo.
    echo 🚀 正在启动所有服务...
    call start-services.bat
) else if "%choice%"=="2" (
    echo.
    echo 🚀 启动后端服务...
    start "桂农通-后端" cmd /k "cd backend && npm run dev"
) else if "%choice%"=="3" (
    echo.
    echo 🚀 启动前端服务...
    start "桂农通-前端" cmd /k "cd frontend && npm run dev"
) else if "%choice%"=="4" (
    echo.
    echo 🔄 尝试重启MySQL服务...
    net stop mysql >nul 2>nul
    net start mysql
    if %errorlevel% equ 0 (
        echo ✅ MySQL服务重启成功
    ) else (
        echo ❌ MySQL服务重启失败
        echo   请手动在服务管理器中重启
    )
) else if "%choice%"=="5" (
    start https://docs.guinongtong.com/troubleshooting
) else if "%choice%"=="6" (
    echo.
    echo 📄 正在导出诊断报告...
    
    set "REPORT_FILE=network-diagnostic-%datetime%.txt"
    
    (
        echo 桂农通网络诊断报告
        echo ================================
        echo 生成时间: %date% %time%
        echo.
        echo 系统信息:
        ver
        echo.
        echo Node.js: 
        node --version 2>nul || echo 未安装
        echo.
        echo 网络配置:
        ipconfig
        echo.
        echo 端口占用情况:
        netstat -ano | findstr ":3001 :5173 :3306"
        echo.
        echo 服务响应测试结果已显示在上方
    ) > "%REPORT_FILE%"
    
    echo ✅ 报告已保存至: %REPORT_FILE%
    explorer /select,"%REPORT_FILE%"
)

echo.
pause