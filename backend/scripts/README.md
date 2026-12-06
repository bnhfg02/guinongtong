# scripts — 一次性维护与诊断脚本

这里存放开发过程中用过的一次性脚本：修复字段、清洗脏数据、诊断图片加载、导数据等。
它们**不是**应用运行时的一部分，`server.js` / `app.js` 不会引用其中任何一个，删掉也不影响系统运行。

保留的原因是可以复现当时的数据修复过程，也方便以后遇到同类问题时直接改。

## 使用方式

在 `backend/` 目录下执行（脚本内部路径已按 `scripts/` 层级适配）：

```bash
cd backend
node scripts/<脚本名>.js
```

脚本会读取 `backend/.env` 里的数据库与上传目录配置，运行前确认 `.env` 存在且数据库可用。

## 分类

| 类别 | 脚本 | 作用 |
| --- | --- | --- |
| 结构修复 | `fix-all-missing-columns.js`、`fix-cover-image-column.js`、`fix-grade-column.js`、`add-description.js`、`add-min-order-qty.js` | 给表补字段 / 加字段说明，对应 `sql/` 下的 DDL |
| 数据清洗 | `fix-cover-images.js`、`fix-cover-image-with-credentials.js`、`fix-missing-images.js`、`fix-image-loading.js`、`fix-remaining.js`、`clean-invalid-images.js`、`check-images.js` | 修正商品图片字段、清理失效图片路径 |
| 诊断排查 | `comprehensive-diagnose.js`、`quick-diagnose.js`、`diagnose-images.js`、`diagnose-cross-farmer.js`、`debug-image-flow.js`、`verify-status.js` | 检查图片能否访问、跨农户数据权限、接口返回状态 |
| 数据核对 | `find-users.js`、`test-market-images.js` | 查用户记录、验证市场页图片链路 |

## 注意

- 这些脚本直接读写数据库，**没有事务保护**，在生产库上跑之前先备份。
- 部分脚本带调试输出（`console.log` 打印中间结果），属于诊断用途，不必清理。
- 命名里的 `fix-` / `diagnose-` / `debug-` 是历史遗留，不代表当前代码有问题。