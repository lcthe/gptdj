# GPTDJ

[中文](./README.md) | [English](./README_EN.md)

GPTDJ 是一个 AI 音乐电台产品原型项目，当前以 Web/PWA 为优先形态，结合对话式 AI DJ、场景化播放计划和 24 小时在线电台的产品方向进行探索。

## 项目简介

当前仓库主要包含三部分：

- 一个偏 PWA 方向的 Web 播放端
- 一个用于承接 AI 编排与播放计划的后端服务骨架
- 一套持续沉淀产品与技术决策的文档

目前项目已经完成了基础脚手架、首页视觉方向、PWA 基础能力和后端 mock API，但还没有接入真实音乐平台、真实播放能力和大模型编排链路。

## 仓库结构

```text
gptdj/
├── apps/
│   ├── web/        # Next.js 前端，当前为 AI 电台控制台风格原型
│   └── server/     # Fastify 后端，当前为 mock API 与编排服务骨架
├── docs/           # 产品、架构、路线图、上下文交接文档
├── package.json
└── pnpm-workspace.yaml
```

## 为什么这样拆分

- `apps/web`：适合快速迭代 AI 电台界面、PWA 能力和交互体验
- `apps/server`：集中承接音乐源接入、播放计划、会话状态、LLM API 等能力
- `docs`：把产品思路、约束、风险和后续路线持续沉淀下来，方便人和 AI 接手

## 当前已完成内容

- 基于 `pnpm` 的 monorepo 脚手架
- `Next.js 15 + React 18 + Tailwind CSS` 的前端基础工程
- `Fastify + TypeScript` 的后端基础工程
- AI 电台控制台风格首页原型
- PWA 基础能力：
  - `manifest.webmanifest`
  - service worker 注册
  - 基础离线页
  - 图标与 Apple Touch Icon
- 项目上下文交接文档：
  - [项目上下文汇总](./docs/PROJECT_CONTEXT_SUMMARY.md)

## MVP 方向

- 导入外部音乐平台的歌单元数据
- 提供基础播放界面与播放队列
- 支持学习、工作、深夜、放松等场景选择
- 通过与 AI 对话动态调整播放计划
- 呈现“正在播放”“队列变化”“电台在线状态”等广播式体验

## 技术栈

- 前端：Next.js、React、TypeScript、Tailwind CSS、PWA
- 后端：Fastify、TypeScript、Zod
- 规划中的基础设施：Redis、PostgreSQL、WebSocket
- 规划中的大模型接入：Alibaba DashScope / Qwen

## 快速开始

1. 安装 `Node.js 20+` 与 `pnpm`
2. 在仓库根目录执行 `pnpm install`
3. 准备环境变量文件：
   - 复制 `apps/web/.env.example` 为 `apps/web/.env.local`
   - 复制 `apps/server/.env.example` 为 `apps/server/.env`
4. 启动前端：
   - `pnpm dev:web`
5. 启动后端：
   - `pnpm dev:server`

## 常用命令

- `pnpm dev:web`
- `pnpm dev:server`
- `pnpm build`
- `pnpm lint`
- `pnpm typecheck`

## 当前重点风险

这个项目真正的难点不在首页视觉，也不在是否接入某个大模型，而在于：

- 如何稳定获取歌单元数据
- 如何合法、稳定地获得可播放音源
- 如何把“歌单来源”“推荐/编排来源”“真实播放来源”解耦

后续设计时，建议始终保持这些能力可以独立替换。

## 推荐优先阅读

- [项目上下文汇总](./docs/PROJECT_CONTEXT_SUMMARY.md)
- [产品简述](./docs/product-brief.md)
- [架构设计](./docs/architecture.md)
- [路线图](./docs/roadmap.md)
- [数据模型草案](./docs/data-model.md)

## 当前状态总结

现在的 GPTDJ 更适合被理解为：

- 一个方向已经比较清晰的 AI 音乐产品原型
- 一个具备较强视觉风格的 Web/PWA 壳子
- 一个等待被逐步接入真实播放、真实 AI 编排和真实数据源的工程底座
