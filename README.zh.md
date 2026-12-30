[English](./README.md) | [简体中文](./README.zh.md)

# Workbench Analytics

![XWorkmate v1.2.7](https://img.shields.io/badge/XWorkmate-v1.2.7-1455aa) ![DSH 0.4.0-rc.1](https://img.shields.io/badge/DSH-0.4.0--rc.1-1455aa) ![Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-087554) ![MITNC-1.0](https://img.shields.io/badge/Addendum-MITNC--1.0-875312) ![No-Anthropic](https://img.shields.io/badge/No--Anthropic-087554) ![Desktop / Cloud-Web](https://img.shields.io/badge/Desktop-Cloud--Web-485569)

在同一工作台查看本周各模型的 Token 用量，跟进尚未完成的任务。

## 插件展示截图

以下界面使用模拟会话数据渲染。

![活动热力图与最近会话](docs/screenshots/overview.png)

![各模型和项目的 Token 用量](docs/screenshots/models.png)

## 插件特性

- 按最近 7 天、30 天或全部时间筛选主机会话，结合全年热力图和近七天趋势查看工作量。
- 按模型和项目拆分 Token 用量，从待办、项目或收件箱查看具体任务。
- 在五列看板中推进任务。看板可导入旧版 `task-board/ledger-v2.json` 任务，定时任务仍独立管理。
- 可选用主机端连接器同步 GitHub 项目和 Issue。仅开放所需仓库的读取权限，浏览器和补丁配置均无需填写凭证。

## 安装与启用

```sh
dsh plugin add @ai-workspace-lab/dsh-workbench-analytics
```

上架后，在插件市场（`dshmarket`）搜索 `@ai-workspace-lab/dsh-workbench-analytics`，安装到当前配置并启用，然后打开工作台。

手动注册时使用包内的 `cordis.patch.yml`。安装器已应用补丁时请跳过。

```yaml
- insert:
    - id: workbench-analytics
      name: '@ai-workspace-lab/dsh-workbench-analytics'
```

插件读取主机的 `DSH_HOME/sessions/`。如需同步 GitHub，请在 `@ai-workspace-lab/dsh-connectors` 中配置 GitHub 连接器，使用主机凭证库或引用环境变量 `GITHUB_TOKEN`。

## 兼容性矩阵

| 组件 | 支持范围 |
| --- | --- |
| DSH | 0.4.0-rc.1 |
| XWorkmate | v1.2.7 |
| Node.js | ≥22 |
| Desktop | 本地 DSH 主机 |
| Cloud-Web | 需主机加载插件路由及 Web 客户端组件，待实机验证。 |

## 协议与合规声明

[Apache-2.0](./LICENSE) + [MITNC-1.0](./LICENSE-MITNC-1.0) · **No-Anthropic**。插件不依赖 Anthropic SDK 或模型，不调用 Claude Code，不将 GitHub 凭证明文写入磁盘。

附加条款仅适用于 Shipyard 原创部分及修改，限制特定主体使用。组合条款属于源码可用许可，上游代码保留原许可。

## 关于 XWorkmate


Powered by [XWork Technologies 官网](https://xworktech.com/)

[XWorkmate](https://xworktech.com/products/xworkmate/) 是开源 DeepSeek Harness 发行版。本插件面向 XWorkmate v1.2.7 搭配 DSH 0.4.0-rc.1，可在 Desktop / Cloud-Web 中按需启用，采用 Apache-2.0 + MITNC-1.0 附加条款，遵循 No-Anthropic 声明。
