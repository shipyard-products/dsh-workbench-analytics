[English](./README.md) | [简体中文](./README.zh.md)

# Workbench Analytics

![XWorkmate v1.2.7](https://img.shields.io/badge/XWorkmate-v1.2.7-1455aa) ![DSH 0.4.0-rc.1](https://img.shields.io/badge/DSH-0.4.0--rc.1-1455aa) ![Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-087554) ![MITNC-1.0](https://img.shields.io/badge/Addendum-MITNC--1.0-875312) ![No-Anthropic](https://img.shields.io/badge/No--Anthropic-087554) ![Desktop / Cloud-Web](https://img.shields.io/badge/Desktop-Cloud--Web-485569)

See which models used the most tokens this week and follow up on unfinished work in the same dashboard.

## Showcase

Plugin views rendered with sample sessions.

![Activity overview and recent threads](docs/screenshots/overview.png)

![Token usage by model and project](docs/screenshots/models.png)

## Features

- Filter host sessions by the last 7 days, 30 days or all time. Compare the annual heatmap with the seven-day workload trend.
- Break down token use by model and project. Open Todos, Projects or Inbox to review work behind the totals.
- Move tasks across five board columns. The board imports legacy `task-board/ledger-v2.json` tasks and keeps schedules separate.
- Optionally sync GitHub projects and issues via the host connector. Grant read access only to the repositories you need. No credentials belong in the browser or patch.

## Installation

```sh
dsh plugin add @ai-workspace-lab/dsh-workbench-analytics
```

Once listed, search DSH Market (`dshmarket`) for `@ai-workspace-lab/dsh-workbench-analytics`, install it in the active profile, enable it and open Workbench.

For manual registration, use the bundled `cordis.patch.yml` once. Skip this step if the installer already applied it.

```yaml
- insert:
    - id: workbench-analytics
      name: '@ai-workspace-lab/dsh-workbench-analytics'
```

The host reads `DSH_HOME/sessions/`. For GitHub sync, configure the GitHub connector in `@ai-workspace-lab/dsh-connectors` using the host credential store or a `GITHUB_TOKEN` environment reference.

## Compatibility

| Component | Target |
| --- | --- |
| DSH | 0.4.0-rc.1 |
| XWorkmate | v1.2.7 |
| Node.js | ≥22 |
| Desktop | Local DSH host |
| Cloud-Web | Requires host plugin routes and web client injection. Live validation pending. |

## License & Compliance

[Apache-2.0](./LICENSE) + [MITNC-1.0](./LICENSE-MITNC-1.0) · **No-Anthropic**. The plugin requires no Anthropic SDK or model and does not invoke Claude Code. It does not save GitHub credentials in plaintext.

The addendum restricts certain parties and applies only to Shipyard original work and modifications. The combined terms are source-available. Upstream licensing is unchanged.

## About XWorkmate


Powered by [XWork Technologies 官网](https://xworktech.com/)

[XWorkmate](https://xworktech.com/products/xworkmate/) is an open-source DeepSeek Harness distribution. This optional Desktop / Cloud-Web plugin targets XWorkmate v1.2.7 with DSH 0.4.0-rc.1 and uses Apache-2.0 + MITNC-1.0 and adheres to No-Anthropic.
