# 桂农通 · 东盟跨境助农小助手

桂农通是一个面向广西农户和东盟采购商的校园 Web 项目。农户发布商品、价格和起订量，采购商按品类和名称寻找货源，还可以沿时间线查看一批沃柑从种植到发运的记录。首页提供农户、采购商和管理员演示入口。

[本地运行](#本地运行) · [查看源码](#功能与源码) · [复测](#复测)

![桂农通首页与演示入口](docs/landing.png)

## 采购商视角

**找货源**　打开农产品市场，选择“柑橘”，8 件示例商品中会留下 3 件。可以按价格排序，也可以搜索中文、英文、越南语或泰语商品名。卡片上的起订量来自商品记录。

![采购商的产品市场，展示商品搜索、品类筛选、价格与起订量](docs/market.png)

**查来源**　武鸣沃柑的样例有 7 条记录。点击任一阶段可展开地点和操作人。后端按商品编号查询 MySQL 并按时间排序，页面展示的是数据库记录，不提供第三方认证。

![武鸣沃柑的溯源时间线，展开种植阶段](docs/trace.png)

截图来自本地运行的演示库。商品图片为示意，部分页面的经营指标为静态示例，不能作为平台实际交易或用户规模的依据。

## 功能与源码

| 场景 | 实现 | 代码入口 |
| --- | --- | --- |
| 发布商品 | 校验农户身份、价格、库存和起订量，写入商品表 | [商品控制器](backend/controllers/products.controller.js) |
| 浏览与筛选 | 市场页加载最多 100 件商品后在浏览器内筛选。列表 API 另支持分页、价格区间和产地条件 | [市场页面](frontend/src/pages/buyer/ProductMarket.jsx) · [接口路由](backend/routes/products.routes.js) |
| 登录与权限 | bcrypt 校验密码，JWT 中间件验证受保护请求 | [登录](backend/controllers/auth.controller.js) · [认证](backend/middlewares/auth.middleware.js) |
| 查询溯源 | 根据商品编号关联农户与阶段记录，按时间展示 | [后端查询](backend/controllers/logistics.controller.js) · [时间线](frontend/src/pages/buyer/TraceVerify.jsx) |
| 助农问答 | 将语言、角色和页面路径加入提示词，通过火山方舟的 OpenAI 兼容接口获取回答，使用 SSE 逐段返回 | [模型服务](backend/services/aiService.js) · [前端读取](frontend/src/hooks/useAIChat.js) |

前端采用 React 19、Vite 8、Ant Design、Zustand 和 i18next。后端采用 Node.js、Express 和 mysql2。界面提供中、英、越、泰语言资源，部分页面仍含中文文案。

## 本地运行

以下步骤适用于全新副本。验证环境为 Windows、Node.js 24 和 MySQL 8.0。请先启动本机 MySQL，预留 3001 和 5173 端口。

### 1. 安装依赖

```sh
git clone https://github.com/bnhfg02/guinongtong.git
cd guinongtong
npm ci
npm ci --prefix backend
npm ci --prefix frontend
```

### 2. 创建演示库

**仅在没有同名数据库的本地测试实例执行一次。** 在项目根目录打开 MySQL 客户端，使用有建库权限的本地账号。已有数据时请换用独立实例，不要强制继续执行脚本。

```sh
mysql -h 127.0.0.1 -P 3306 -u root -p --default-character-set=utf8mb4
```

先检查库名，确认查询结果为空再执行第二行。

```sql
SHOW DATABASES LIKE 'guinongtong';
SOURCE backend/sql/init.sql;
```

脚本创建 13 张表并写入 9 个演示用户、8 件商品和 2 笔订单。无需再运行 seed.sql 或旧修复脚本。

### 3. 配置后端

在 backend 目录创建 .env 文件，填入有权读写演示库的本地账号和密码。用下面的命令生成独立的 JWT 密钥，将输出填入 JWT_SECRET。

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=guinongtong
DB_USER=your_local_user
DB_PASS=your_local_password
JWT_SECRET=replace_with_generated_value
PORT=3001
```

商品、登录和溯源功能不需要模型密钥。要使用真实问答，在同一文件增加 ARK_API_KEY 和 ARK_MODEL_ID，填写自己的火山方舟密钥与模型或推理接入点 ID。调用可能产生费用。未配置时聊天接口返回 503，前端将示例回复标为离线内容。

前端默认无需 .env。请勿将密钥写入 VITE_ 变量或提交到 Git。

### 4. 启动并体验

在仓库根目录运行：

```sh
npm run dev
```

打开 [登录页](http://127.0.0.1:5173/login)，选择账号密码登录。下列账号仅供本地演示，**请勿将演示库直接暴露到公网**。

| 角色 | 用户名 | 密码 | 体验路径 |
| --- | --- | --- | --- |
| 采购商 | buyer_vietnam | password | [产品市场](http://127.0.0.1:5173/buyer/market) → [沃柑溯源](http://127.0.0.1:5173/buyer/trace/p-citrus-001) |
| 农户 | farmer_wuming | password | [发布商品](http://127.0.0.1:5173/farmer/products/add)，起订量不能超过库存 |

## 复测

使用演示库时，可以依次体验以下流程。

1. 以农户身份发布商品，填写价格、库存、起订量及至少十个字的说明。保存后确认商品出现在列表中。
2. 在另一个浏览器会话以采购商身份打开该商品，确认单价与购买数量后下单。
3. 农户在订单页确认订单、开始备货并发货，采购商确认收货并完成订单。还可以新建另一笔订单，在发货前取消并核对库存。
4. 在农户端登记示例证书，在管理端审核。通过后，未过期的记录计入商品认证筛选。

### 自动化检查

保持开发服务运行，在另一个终端的项目根目录执行以下命令。

```sh
npm run smoke
npm run build
```

[接口检查脚本](scripts/smoke.cjs)使用本地演示账号和样例商品，覆盖健康检查、列表分页、详情、英文检索、两个溯源入口、登录、市场访问和角色限制。登录会刷新演示账号的登录时间。脚本不调用大模型。

### 隔离集成测试

在本机测试用 MySQL 实例上执行 `npm run test:integration`。该命令读取 backend/.env 中的端口及数据库账号，连接 127.0.0.1。测试账号需要创建和删除临时库的权限。脚本自行创建随机命名的测试库、加载演示数据、启动临时端口，在结束时清理该库。不要为此给生产账号增加权限。

测试覆盖注册、登录、商品增改、询价、报价、订单流转、并发下单、取消回补、证书审核、聊天、上传、统计与物流。模型部分使用本地固定响应检查流式传输和文案解析，不评估真实模型的可用性和回答质量。

管理端用户列表、系统设置及部分统计仍为演示，未接入完整的生产管理系统。登录使用账号密码，未接入短信和邮箱验证服务。

- 仅 [健康检查](http://127.0.0.1:3001/health) 成功不能证明数据库连接正常，请同时检查后端日志和商品接口。
- 市场查询提示缺少字段时，请核对数据库是否由当前版本的初始化脚本创建。旧库需要先备份并迁移。
- 前端生产构建输出到 frontend/dist。线上部署需要另行配置接口地址、上传目录、SSE 代理和生产账号权限。
