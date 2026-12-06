# 桂农通 (GuinongTong) - 启动说明

## 项目简介

桂农通·东盟跨境助农小助手 - 中国大学生计算机设计大赛参赛项目

### 技术栈

| 模块 | 技术 | 版本 |
|------|------|------|
| 前端 | React | 19.2.4 |
| 前端构建 | Vite | 8.0.4 |
| 后端 | Node.js | 18+ LTS |
| 后端框架 | Express | 4.18.2 |
| 数据库 | MySQL | 8.0+ |
| UI组件 | Ant Design | 6.3.5 |

## 快速启动

### 方法一：一键启动（推荐）

**Windows 用户**：
```bash
# 双击运行或在命令行执行
start-services.bat
```

**功能说明**：
- 自动检测 Node.js 环境
- 自动安装前后端依赖
- 自动检测端口占用并提示
- 自动启动后端服务（端口 3001）
- 自动启动前端服务（端口 5173）
- 可选自动打开浏览器

### 方法二：使用 npm 命令

```bash
# 进入项目目录
cd guinongtong

# 安装所有依赖（首次运行）
npm run install:all

# 启动开发环境（同时启动前后端）
npm run dev
```

### 方法三：手动启动

**启动后端服务**：
```bash
cd backend
npm install
npm run dev
```

**启动前端服务**（新开终端）：
```bash
cd frontend
npm install
npm run dev
```

## 服务地址

| 服务 | 地址 | 说明 |
|------|------|------|
| 前端页面 | http://localhost:5173 | 开发服务器 |
| 后端API | http://localhost:3001/api | RESTful API |
| 健康检查 | http://localhost:3001/health | 服务状态 |

## 常用页面

| 角色 | 路径 | 说明 |
|------|------|------|
| 首页 | / | 登录/注册页面 |
| 农户端 | /farmer | 农户工作台 |
| 采购商 | /buyer | 采购商工作台 |
| 管理员 | /admin | 管理后台 |

## 环境要求

### 必装依赖
- **Node.js** >= v18 LTS
  - 下载地址: https://nodejs.org/
- **MySQL** >= 8.0
  - 默认配置: localhost:3306
  - 默认数据库: guinongtong
  - 默认用户: root / 1234

### 可选依赖
- **MySQL Client**（用于数据库连接测试）

## 数据库配置

创建 `.env` 文件（参考 `.env.example`）：

```env
# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_NAME=guinongtong
DB_USER=root
DB_PASSWORD=1234

# 服务配置
PORT=3001
JWT_SECRET=your-secret-key

# AI配置（可选）
OPENAI_API_KEY=your-api-key
```

### 初始化数据库

```bash
cd backend

# 执行初始化脚本
node init-db.js

# 或手动执行SQL文件
mysql -u root -p1234 guinongtong < sql/init.sql
```

## 项目结构

```
guinongtong/
├── backend/           # 后端服务
│   ├── config/        # 配置文件
│   ├── controllers/   # 控制器
│   ├── routes/        # 路由
│   ├── services/      # 业务逻辑
│   ├── middlewares/   # 中间件
│   ├── sql/           # 数据库脚本
│   ├── scripts/       # 一次性维护脚本（数据修复/诊断，不参与运行时）
│   ├── uploads/       # 上传文件（仅被数据库引用的演示图入库）
│   ├── app.js         # Express 应用装配
│   └── server.js      # 入口文件
├── frontend/          # 前端应用
│   ├── src/
│   │   ├── pages/     # 页面组件
│   │   ├── components/# 通用组件
│   │   ├── api/       # API接口
│   │   └── store/     # 状态管理
│   └── package.json
├── start-services.bat # 一键启动脚本
├── troubleshoot.bat   # 问题排查脚本
└── package.json
```

## 常见问题

### 端口被占用
- 后端默认端口: 3001
- 前端默认端口: 5173
- 启动脚本会自动检测端口占用，可选择终止占用进程

### 数据库连接失败
1. 确保 MySQL 服务正在运行
2. 检查 `.env` 文件中的数据库配置
3. 确认数据库用户名和密码正确

### 依赖安装失败
```bash
# 清除缓存后重新安装
npm cache clean --force
npm install
```

### 前端页面无法打开
- 等待10-20秒让服务完全启动
- 检查前端终端是否有报错信息
- 确认端口 5173 未被占用

## 命令参考

```bash
# 安装依赖
npm run install:all

# 启动开发环境
npm run dev
npm run dev:backend   # 仅启动后端
npm run dev:frontend  # 仅启动前端

# 构建生产版本
npm run build

# 预览生产版本
npm run preview
```

## 生产部署

前端构建成静态文件交给 Nginx，后端用 PM2 守护，Nginx 把 `/api` 反向代理到 Node —— 前后端同源，省掉跨域配置。

仓库里的 `deploy/` 目录存放可直接使用的配置模板：

| 文件 | 用途 |
| --- | --- |
| `deploy/nginx.conf` | 静态托管 + `/api` 反代 + 静态资源 30 天 immutable 缓存 |
| `deploy/ecosystem.config.js` | PM2 进程守护（崩溃自动拉起、日志落盘、内存超限重启） |
| `scripts/deploy-build.sh` | 安装依赖并构建前端 |
| `scripts/deploy-run.sh` | 起一个静态服务器预览构建产物 |

### 部署步骤

1. 服务器准备 Node.js 18+、MySQL 8+、Nginx、PM2
2. 拉取代码后安装依赖：根目录 `npm install`，再分别进 `backend/` 和 `frontend/` 各跑一次 `npm install`
3. 复制 `backend/.env.example` 为 `backend/.env`，填入数据库与模型接口配置
4. 初始化数据库：`cd backend && npm run init-db`
5. 构建前端：`cd frontend && npm run build`
6. 启动后端：`pm2 start deploy/ecosystem.config.js`，随后 `pm2 save` 与 `pm2 startup` 注册开机自启
7. 配置 Nginx：把 `deploy/nginx.conf` 放进 `/etc/nginx/conf.d/`，改掉所有标了 `[替换]` 的域名与路径，执行 `nginx -t && nginx -s reload`

### 注意

- 两个配置文件里的路径均为占位符，上线前必须替换成服务器实际路径
- `.env` 已在 `.gitignore` 中，仓库内只保留占位值的 `.env.example`
- 用户上传的图片默认落在 `backend/uploads/`，Nginx 配置里已做直出，不经过 Node 进程

## 开发模式说明

### Mock 数据
前端开发环境默认启用 Mock 数据，便于离线开发。如需连接真实后端，请修改配置。

### 热更新
- 前端：Vite 自动热更新
- 后端：Nodemon 自动重启



---

**桂农通团队** | 中国大学生计算机设计大赛参赛项目