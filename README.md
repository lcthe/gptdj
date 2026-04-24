# GPTDJ

[中文](./README.md) | [English](./README_EN.md)

GPTDJ 是一个 Web / PWA 优先的 AI DJ 产品原型。当前项目已经不是纯视觉 Demo，而是一个打通了前端播放器、AI 对话、网易云歌单导入、真实播放桥接、会话持久化和 Fish Audio TTS 的全栈原型。

## 当前状态

项目目前已经具备这些真实能力：

- 前端单页播放器与聊天界面
- 主播放器区域已拆出独立组件
- 网易云扫码登录 / Cookie 登录
- 歌单导入与本地持久化
- 已导入歌曲的真实播放源解析与播放
- AI 对话生成播放建议与队列调整
- AI 回复语音播放
- Redis 会话存储与本地文件 fallback
- 后端外网代理开关，支持 Fish Audio 等外部服务

当前仍然属于原型阶段，但已经具备一条可运行的完整链路：

1. 登录网易云
2. 导入歌单
3. 查看持久化歌单与歌曲
4. 把歌曲加入播放列表
5. 播放真实音源
6. 与 AI 对话并调整队列
7. 播放 AI 的语音回复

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

## 已实现的核心能力

### 前端

- 电台风格播放器 UI
- 主播放器区域已拆分为独立 `PlayerPanel` 组件
- 波形渲染
- 播放列表手动添加、删除
- 播放方式切换：
  - 顺序循环
  - 单曲循环
  - 随机循环
- 中英文切换
- 日夜主题切换
- AI 聊天与自动滚动
- AI 回复语音播放 / 自动朗读
- 网易云歌单与歌曲浏览

### 后端

- 聊天接口
- 网易云登录与同步接口
- 持久化歌单与歌曲读取接口
- 真实播放地址解析接口
- Fish Audio TTS 接口
- 健康检查与数据库状态接口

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

如果你的网络环境下后端不能直接访问外部服务，可以开启代理：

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

## 常用命令

```bash
pnpm dev:web
pnpm dev:server
pnpm build
pnpm lint
pnpm typecheck
```

## 当前重要说明

### 网易云播放

- 当前不是 demo 音源
- 已导入且可播放的网易云歌曲会走真实播放桥接
- 播放仍然依赖网易云接口与当前登录会话有效

### 会话存储

- 优先使用 Redis
- Redis 不可用时会 fallback 到本地文件
- 本地 fallback 可在开发环境下减少重启后重新登录的问题
- 当前活跃使用时会自动续期 TTL，更接近“持续使用就保持登录”的体验

### 会话恢复

- 前端现在不会因为一次歌单歌曲加载里的 session 错误就立刻清 cookie
- 会先尝试恢复当前 NetEase session
- 只有恢复也失败时，才会清 cookie 和本地登录态

### Fish Audio

- 后端已接入官方 SDK
- 前端会优先请求后端 TTS，再降级到浏览器语音
- 在当前这台机器上，后端访问 Fish Audio 需要代理
- 最近一次真实验证里，请求已能到达 Fish Audio，但返回的是账户侧 `402 Insufficient Balance`

## 风险与待改进点

- `apps/web/app/page.tsx` 仍然过大，虽然播放器主面板已经拆分出去
- 前后端共享类型还没有抽离
- 同步任务状态仍然是进程内内存
- 网易云与 Fish Audio 都依赖外部服务稳定性
- 还没有完善的自动化测试

## 推荐先读

- [docs/PROJECT_CONTEXT_SUMMARY.md](./docs/PROJECT_CONTEXT_SUMMARY.md)
- [docs/product-brief.md](./docs/product-brief.md)
- [docs/architecture.md](./docs/architecture.md)
- [apps/web/app/page.tsx](./apps/web/app/page.tsx)
- [apps/server/src/index.ts](./apps/server/src/index.ts)

## 一句话总结

现在的 GPTDJ 更适合被理解为：一个已经打通“导入歌单、持久化、真实播放、AI 调度、语音回复”关键链路的 AI DJ 全栈原型，而不是单纯的界面样稿。
