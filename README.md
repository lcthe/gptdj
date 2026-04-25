# GPTDJ

[中文](./README.md) | [English](./README_EN.md)

GPTDJ 是一个 Web / PWA 优先的 AI DJ 产品原型。当前项目已经不是纯视觉 Demo，而是一个打通了前端播放器、AI 对话、网易云歌单导入、真实播放桥接、会话持久化、聊天记忆和 Fish Audio TTS 的全栈原型。

## 当前状态

项目目前已经具备这些真实能力：

- 单页播放器与聊天界面
- 网易云扫码登录和 Cookie 登录
- 歌单导入与数据库持久化
- 已导入歌曲的真实播放源解析与播放
- AI 对话、推荐候选歌曲、队列调整
- AI 回复语音播放
- Redis 优先、文件兜底的会话存储
- 聊天会话持久化与页面刷新后的聊天恢复
- 基于聊天内容的长期偏好记忆摘要

当前完整链路大致是：

1. 登录网易云
2. 导入歌单
3. 浏览持久化歌单与歌曲
4. 把歌曲加入播放列表
5. 播放真实音源
6. 与 GPTDJ 聊天
7. 让 AI 基于当前上下文继续排歌
8. 刷新后恢复聊天历史，并延续偏好记忆

## 仓库结构

```text
gptdj/
|- apps/
|  |- web/        # Next.js 前端
|  \- server/     # Fastify 后端
|- docs/          # 产品、架构、上下文文档
|- package.json
|- pnpm-workspace.yaml
\- pnpm-lock.yaml
```

## 技术栈

前端：

- Next.js 15
- React 18
- TypeScript
- Tailwind CSS
- wavesurfer.js

后端：

- Fastify 5
- TypeScript
- Zod
- PostgreSQL
- Redis
- Fish Audio SDK
- undici

外部集成：

- 网易云音乐
- DeepSeek / DashScope / OpenAI 兼容 LLM
- Fish Audio TTS

## 已实现能力

### 前端

- 电台风格播放器 UI
- 聊天区、播放区、网易云侧栏联动
- 波形渲染
- 播放列表手动增删与播放模式切换
- AI 回复候选歌曲卡片
- AI 回复语音播放 / 自动播报
- 中英文切换
- 日夜主题切换
- 本地保存聊天会话 id，用于聊天恢复

### 后端

- 聊天接口
- 网易云登录与同步接口
- 持久化歌单与歌曲读取接口
- 真实播放地址解析接口
- Fish Audio TTS 接口
- 健康检查与数据库状态接口
- 聊天会话与聊天消息持久化
- 长期记忆摘要与结构化偏好更新

## 聊天记忆设计

当前聊天记忆分成两层：

- 短期会话记忆
  - 每轮用户消息和 AI 回复都会写入数据库
  - 前端会保存 `chatSessionId`
  - 页面刷新后可恢复当前会话历史
- 长期偏好记忆
  - 服务端会从对话里提炼稳定偏好
  - 例如喜欢的歌手、风格、场景、明确不喜欢的内容、偏好的回复口吻
  - 下次聊天时会作为 memory context 注入系统 prompt

当前数据库新增了这些表：

- `chat_sessions`
- `chat_messages`
- `chat_memory_profiles`

### 为什么这版暂时不上向量检索

当前最重要的是先解决：

- 聊天记录不丢
- 刷新后能恢复
- AI 能记住稳定口味

这些用 PostgreSQL + 结构化摘要已经足够，而且更容易调试、成本更低。

向量检索更适合后续这些场景：

- 从很久以前的聊天里语义召回旧记忆
- 找回某首歌和某段经历之间的隐性关联
- 在大量历史对话里做相关性检索

所以当前策略是：

- 先做“消息持久化 + 长期偏好摘要”
- 等记忆规模和召回需求上来，再补向量层

## 本地开发

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置环境变量

准备：

- `apps/server/.env`
- `apps/web/.env.local`

服务端可参考：

- [apps/server/.env.example](./apps/server/.env.example)

如果你的后端网络环境不能直接访问外部服务，可以开启代理：

```env
SERVER_PROXY_ENABLED=true
SERVER_PROXY_URL=http://127.0.0.1:6324
```

关闭代理：

```env
SERVER_PROXY_ENABLED=false
```

### 3. 启动项目

```bash
pnpm dev:server
pnpm dev:web
```

默认地址：

- 前端：`http://localhost:3000`
- 后端：`http://localhost:4000`
- 健康检查：`http://localhost:4000/health`

### 4. 数据库迁移

```bash
pnpm --filter @gptdj/server db:migrate
pnpm --filter @gptdj/server db:migrate:status
```

聊天记忆相关表会通过迁移自动创建。

## 常用命令

```bash
pnpm dev:web
pnpm dev:server
pnpm build
pnpm lint
pnpm typecheck
pnpm --filter @gptdj/server db:migrate
```

## 重要说明

### 网易云播放

- 当前不是 demo 音源
- 已导入且可播放的网易云歌曲会走真实播放桥接
- 播放仍然依赖网易云接口与当前登录会话有效

### 会话存储

- Redis 为主存储
- Redis 不可用时会 fallback 到本地文件
- 活跃使用中的 session 会自动续期 TTL

### 聊天会话恢复

- 聊天接口现在会返回 `chatSessionId`
- 前端会在本地保存它
- 刷新页面后会自动从后端恢复这次聊天历史

### 长期偏好记忆

- 每轮聊天后都会尝试更新听众偏好摘要
- 登录用户按网易云 uid 聚合记忆
- 未登录用户按 `chatSessionId` 聚合记忆
- 当前还没有做向量检索，记忆以结构化偏好和摘要为主

### Fish Audio

- 后端已接入官方 SDK
- 前端会优先请求后端 TTS，再降级到浏览器语音
- 在当前这台机器上，后端访问 Fish Audio 需要代理

## 当前风险与待改进点

- `apps/web/app/page.tsx` 仍然偏大
- 前后端共享类型还没有完全抽离
- 聊天长期记忆目前依赖 LLM 摘要，仍需继续加防误记策略
- 同步任务状态依然是进程内内存
- 网易云与 Fish Audio 都依赖外部服务稳定性
- 还没有完善的自动化测试

## 推荐先读

- [docs/PROJECT_CONTEXT_SUMMARY.md](./docs/PROJECT_CONTEXT_SUMMARY.md)
- [docs/product-brief.md](./docs/product-brief.md)
- [docs/architecture.md](./docs/architecture.md)
- [apps/server/src/index.ts](./apps/server/src/index.ts)
- [apps/server/src/chat-memory-store.ts](./apps/server/src/chat-memory-store.ts)

## 一句话总结

现在的 GPTDJ 更适合被理解为：一个已经打通“歌单导入、真实播放、AI 调度、语音回复、聊天持久化、长期口味记忆”关键链路的 AI DJ 全栈原型。
