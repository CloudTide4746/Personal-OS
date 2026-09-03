<div align="center">

# Personal OS

本地优先的个人生活与执行系统

![React](https://img.shields.io/badge/React-19-149eca) ![Electron](https://img.shields.io/badge/Electron-Windows%20x64-47848f) ![License](https://img.shields.io/badge/data-local%20only-2f855a)

</div>

![Personal OS preview](src/assets/hero.png)

Personal OS 把日常记录、执行启动、专注恢复、认知行为练习和复盘整合在一个界面中。数据保存在浏览器或 Electron 本地的 IndexedDB，不上传云端。

## 功能

| 区域 | 用途 |
| --- | --- |
| 仪表盘 | 查看今日状态和快捷入口 |
| 执行中心 | 把想法转成下一步行动 |
| 成长工作台 | CBT、游戏化学习、硬启动和专注恢复 |
| 努力系统 | 计时、记录、统计和奖励 |
| 生活模块 | 习惯、运动、复盘和个人记录 |

```mermaid
flowchart LR
  Dashboard --> Execution[执行中心]
  Dashboard --> Growth[成长工作台]
  Dashboard --> Life[生活模块]
  Execution --> Records[(IndexedDB 本地记录)]
  Growth --> Records
  Life --> Records
  Records --> Export[JSON 导出/导入]
```

## Windows 桌面版

首个桌面版本目标为 Windows x64，提供 NSIS 安装包和 portable 便携版。安装后直接启动 `Personal OS.exe` 即可。

桌面端和浏览器端使用不同的本地数据存储，不会自动同步。更换设备或升级前，请在应用内导出 JSON；需要恢复时使用导入功能。

## 开发与构建

```powershell
# 浏览器开发
npm install
npm run dev

# Electron 开发（包含 Vite 热更新）
npm run dev:desktop

# 生产构建
npm run build
npm run build:desktop

# 生成 Windows x64 安装包和便携版
npm run dist:win
```

构建结果位于 `release/`。桌面构建使用 context isolation、sandbox 和关闭 Node integration；renderer 只能通过受限 preload bridge 请求打开 `https:` 外链。

## 目录

```text
electron/               Electron 主进程与 preload
src/components/         页面组件
src/pages/              功能页面
src/lib/                IndexedDB、导入导出和业务逻辑
src/stores/              Zustand 状态
electron.vite.config.ts 三段式 Electron/Vite 构建配置
```

## 常见问题

**数据保存在哪里？**

保存于当前浏览器或桌面应用的 Chromium IndexedDB 配置中。应用不会主动上传记录。

**浏览器和桌面端为什么看不到同一批记录？**

两者是独立的本地存储。请使用 JSON 导出和导入迁移数据。

**支持 macOS 或 Linux 吗？**

当前首个发行版只打包 Windows x64；其他平台暂不在发布范围内。
