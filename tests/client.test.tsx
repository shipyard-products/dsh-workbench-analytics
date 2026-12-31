import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Context, Service } from '@deepseek-ai/cordis'
import { describe, expect, it } from 'vitest'
import { aggregateWorkbenchSummary } from '../src/aggregator.js'
import * as clientPlugin from '../src/client/index.js'
import { en, interpolate, zh, type WorkbenchLocaleKey } from '../src/client/locales.js'
import { WorkbenchAnalyticsPage } from '../src/client/WorkbenchAnalyticsPage.js'

describe('workbench-analytics client UI', () => {
  it('renders 6-tab dashboard including merged 任务看板 tab, KPI grid, heatmap, and insights', () => {
    const now = Date.UTC(2026, 11, 1, 12, 0, 0)
    const summary = aggregateWorkbenchSummary(
      [
        {
          id: 'draft-179611',
          title: '新对话',
          project: 'xworkmate-app',
          model: 'qwen2.5-coder:latest',
          status: 'pending',
          messageCount: 2,
          totalTokens: 0,
          artifactCount: 0,
          createdAtMs: now - 3600_000,
          updatedAtMs: now - 1800_000,
        },
      ],
      'all',
      now,
    )

    const html = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, {
        initialSummary: summary,
        initialBoard: {
          items: [],
          projects: [],
          counts: {
            backlog: 0,
            todo: 2,
            in_progress: 1,
            done: 0,
            failed: 0,
            archived: 0,
            total: 3,
          },
        },
      }),
    )

    expect(html).toContain('数据总览')
    expect(html).toContain('模型分析')
    expect(html).toContain('我的待办')
    expect(html).toContain('项目 / 专项')
    expect(html).toContain('任务看板')
    expect(html).not.toContain('data-wb-tab="schedules"')
    expect(html).toContain('收件箱')
    expect(html).toContain('工作洞察')
    expect(html).toContain('任务看板与 GitHub 连接')
    expect(html).toContain('7 日工作负荷趋势')
    expect(html).toContain('本周节奏')
    expect(html).toContain('AI 整理建议')
    expect(html).toContain('最近 TaskThreads')
    expect(html).toContain('qwen2.5-coder:latest')
  })

  it('renders 任务看板 5 Kanban columns, board cards, and GitHub sync controls', () => {
    const now = Date.UTC(2026, 11, 1, 12, 0, 0)
    const summary = aggregateWorkbenchSummary([], 'all', now)
    const html = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, {
        initialSummary: summary,
        initialTab: 'board',
        onStartPrompt: () => {},
        initialBoard: {
          projects: ['ai-workspace-lab/dsh-workbench-analytics'],
          counts: {
            backlog: 0,
            todo: 1,
            in_progress: 0,
            done: 0,
            failed: 0,
            archived: 0,
            total: 1,
          },
          items: [
            {
              id: 'tb-gh-1',
              title: 'Merge Task Board into Workbench Tab',
              description: 'GitHub Issue · @shenlan',
              status: 'todo',
              priority: 'high',
              project: 'ai-workspace-lab/dsh-workbench-analytics',
              org: 'ai-workspace-lab',
              archived: false,
              source: 'github',
              githubRef: 'ai-workspace-lab/dsh-workbench-analytics#18',
              githubUrl: 'https://github.com/ai-workspace-lab/dsh-workbench-analytics/issues/18',
              labels: ['enhancement'],
              taskTotal: 3,
              taskDone: 1,
              createdAtMs: now - 1000,
              updatedAtMs: now,
            },
          ],
        },
      }),
    )

    expect(html).toContain('data-wb-panel="board"')
    expect(html).toContain('待规划')
    expect(html).toContain('待办')
    expect(html).toContain('进行中')
    expect(html).toContain('已完成')
    expect(html).toContain('已失败')
    expect(html).toContain('Merge Task Board into Workbench Tab')
    expect(html).toContain('ai-workspace-lab/dsh-workbench-analytics#18')
    expect(html).toContain('同步 GitHub 到看板')
    expect(html).toContain('执行')
  })

  it('renders GitHub organizations, projects, repos, and issues in 项目/专项 and 我的待办 tabs', () => {
    const now = Date.UTC(2026, 11, 1, 12, 0, 0)
    const summary = aggregateWorkbenchSummary([], 'all', now)
    const githubData = {
      status: {
        connectorAvailable: true,
        configured: true,
        enabled: true,
        connected: true,
        accountLabel: '@shenlan',
        login: 'shenlan',
        apiBaseUrl: 'https://api.github.com',
        lastSyncAtMs: now,
        counts: { organizations: 1, projects: 1, repos: 1, issues: 1, openTasks: 1 },
      },
      snapshot: {
        syncedAtMs: now,
        login: 'shenlan',
        apiBaseUrl: 'https://api.github.com',
        organizations: [
          {
            login: 'ai-workspace-lab',
            name: 'AI Workspace Lab',
            description: 'Lab org',
            htmlUrl: 'https://github.com/ai-workspace-lab',
          },
        ],
        projects: [
          {
            id: 'proj-1',
            number: 5,
            title: 'XWorkmate DSH Release',
            owner: 'ai-workspace-lab',
            ownerType: 'org' as const,
            shortDescription: 'Main tracker',
            url: 'https://github.com/orgs/ai-workspace-lab/projects/5',
            closed: false,
            itemCount: 8,
            updatedAt: '2026-12-01T12:00:00Z',
          },
        ],
        repos: [
          {
            id: 1,
            fullName: 'ai-workspace-lab/xworkmate-app',
            owner: 'ai-workspace-lab',
            name: 'xworkmate-app',
            description: 'Desktop shell',
            htmlUrl: 'https://github.com/ai-workspace-lab/xworkmate-app',
            isPrivate: false,
            defaultBranch: 'main',
            language: 'Dart',
            openIssuesCount: 3,
            stargazersCount: 20,
            updatedAt: '2026-12-01T12:00:00Z',
            isOrgRepo: true,
          },
        ],
        issues: [
          {
            id: 99,
            number: 42,
            repoFullName: 'ai-workspace-lab/xworkmate-app',
            owner: 'ai-workspace-lab',
            title: 'Sync GitHub Issues inside Workbench',
            state: 'open' as const,
            kind: 'issue' as const,
            htmlUrl: 'https://github.com/ai-workspace-lab/xworkmate-app/issues/42',
            author: 'shenlan',
            assignees: ['shenlan'],
            labels: ['feature'],
            taskTotal: 3,
            taskDone: 2,
            updatedAt: '2026-12-01T12:00:00Z',
            createdAt: '2026-12-01T09:00:00Z',
          },
        ],
      },
    }

    const projectsHtml = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, {
        initialSummary: summary,
        initialTab: 'projects',
        initialGitHub: githubData,
      }),
    )
    expect(projectsHtml).toContain('AI Workspace Lab (ai-workspace-lab)')
    expect(projectsHtml).toContain('XWorkmate DSH Release #5')
    expect(projectsHtml).toContain('ai-workspace-lab/xworkmate-app')

    const todosHtml = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, {
        initialSummary: summary,
        initialTab: 'todos',
        initialGitHub: githubData,
        onStartPrompt: () => {},
      }),
    )
    expect(todosHtml).toContain('Sync GitHub Issues inside Workbench')
    expect(todosHtml).toContain('任务清单 2/3')
    expect(todosHtml).toContain('在 DSH 中处理')
  })

  it('redirects task-board panel to workbench-analytics and keeps schedules untouched', async () => {
    const ctx = new Context()
    const registered: Array<Record<string, unknown>> = []
    const mainComponents: Array<() => ReactElement | null> = []
    const selectedPanels: Array<string | null> = []
    let activePanelId: string | null = 'schedules'
    let activeLocale = 'zh'
    const dicts = new Map<string, Map<string, Record<string, string>>>()
    const localeListeners = new Set<() => void>()
    const listeners = new Set<() => void>()

    class MockSlots extends Service {
      constructor(c: Context) {
        super(c, 'slots')
      }
      inject(_name: string, factory: () => () => void) {
        return factory()
      }
      register(options: Record<string, unknown>, component?: () => ReactElement | null) {
        registered.push(options)
        if (options.name === 'main' && component) mainComponents.push(component)
        return () => {}
      }
    }

    class MockLocale extends Service {
      constructor(c: Context) {
        super(c, 'locale')
      }
      register(ns: string, locale: string, dictionary: Record<string, string>) {
        let byLocale = dicts.get(ns)
        if (!byLocale) {
          byLocale = new Map()
          dicts.set(ns, byLocale)
        }
        byLocale.set(locale, dictionary)
        return () => {
          byLocale?.delete(locale)
        }
      }
      bind(ns: string) {
        return (key: string) => dicts.get(ns)?.get(activeLocale)?.[key] ?? key
      }
      subscribe(fn: () => void) {
        localeListeners.add(fn)
        return () => localeListeners.delete(fn)
      }
      getSnapshot() {
        return { active: activeLocale }
      }
    }

    class MockLayout extends Service {
      readonly panelInfo = {
        getSnapshot: () => ({ activePanelId }),
        subscribe: (fn: () => void) => {
          listeners.add(fn)
          return () => listeners.delete(fn)
        },
      }
      constructor(c: Context) {
        super(c, 'layout')
      }
      selectPanel(panelId: string | null) {
        activePanelId = panelId
        selectedPanels.push(panelId)
        for (const l of listeners) l()
      }
    }

    ctx.plugin(MockSlots)
    ctx.plugin(MockLocale)
    ctx.plugin(MockLayout)
    ctx.plugin(clientPlugin)
    await new Promise((r) => setTimeout(r, 20))

    const sidebarEntry = registered.find((o) => o.name === 'sidebar.panellist' && o.id === 'workbench-analytics')
    expect(sidebarEntry).toBeDefined()
    expect(registered.some((o) => o.name === 'main' && o.key === 'workbench-analytics')).toBe(true)
    const labelFn = sidebarEntry?.label as (() => string) | undefined
    expect(labelFn?.()).toBe('工作台')

    // SSR rendering of registered main slot component must not throw (requires server snapshot)
    expect(mainComponents.length).toBeGreaterThan(0)
    const zhHtml = renderToStaticMarkup(createElement(mainComponents[0]!))
    expect(zhHtml).toContain('数据总览')

    activeLocale = 'en'
    for (const l of localeListeners) l()
    expect(labelFn?.()).toBe('Workbench')
    const enHtml = renderToStaticMarkup(createElement(mainComponents[0]!))
    expect(enHtml).toContain('Overview')
    expect(enHtml).toContain('Model analysis')
    expect(enHtml).toContain('Task board')
    expect(enHtml).toContain('Work insights')

    // 'schedules' remains completely independent
    expect(selectedPanels).toEqual([])

    // Selecting 'task-board' redirects to 'workbench-analytics'
    activePanelId = 'task-board'
    for (const l of listeners) l()
    expect(selectedPanels).toContain('workbench-analytics')
  })

  it('renders redesigned 模型分析 tab with 5 KPIs, charts, 4 donuts, and detailed records', () => {
    const now = new Date(2026, 11, 15, 19, 5, 0, 0).getTime()
    const summary = aggregateWorkbenchSummary(
      [
        {
          id: 's-rich',
          title: 'XConnect Audit',
          project: 'xconnect-app',
          model: 'google/gemini-4-hydrogen',
          status: 'in_progress',
          messageCount: 4,
          totalTokens: 1_500_000,
          artifactCount: 1,
          createdAtMs: now - 3600_000,
          updatedAtMs: now,
          calls: [
            {
              id: 'call-1',
              sessionId: 's-rich',
              sessionTitle: 'XConnect Audit',
              project: 'xconnect-app',
              provider: 'google',
              model: 'google/gemini-4-hydrogen',
              timestampMs: now - 60_000,
              reasoningEffort: 'high',
              sourceKind: 'conversation',
              uncachedInputTokens: 3134,
              outputTokens: 368,
              reasoningTokens: 120,
              replyOutputTokens: 248,
              cacheReadTokens: 37404,
              cacheWriteTokens: 0,
              totalTokens: 40906,
              ttftMs: 1200,
              thinkingMs: 800,
              generationMs: 1600,
              durationMs: 3600,
              tokensPerSec: 185,
              status: 'ok',
            },
            {
              id: 'call-err',
              sessionId: 's-rich',
              sessionTitle: 'XConnect Audit',
              project: 'xconnect-app',
              provider: 'nvidia-nim',
              model: 'nvidia-nim/bigcode/starcoder2-15b',
              timestampMs: now,
              reasoningEffort: 'low',
              sourceKind: 'conversation',
              uncachedInputTokens: 0,
              outputTokens: 0,
              reasoningTokens: 0,
              replyOutputTokens: 0,
              cacheReadTokens: 0,
              cacheWriteTokens: 0,
              totalTokens: 0,
              ttftMs: null,
              thinkingMs: null,
              generationMs: null,
              durationMs: 9200,
              tokensPerSec: null,
              status: 'error',
              errorCode: 'UNSUPPORTED_MODEL',
              errorStatus: 404,
              errorMessage: 'Model not served',
            },
          ],
        },
      ],
      'all',
      now,
    )

    const html = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, {
        initialSummary: summary,
        initialTab: 'models',
      }),
    )

    expect(html).toContain('data-wb-panel="models"')
    expect(html).toContain('总 Token')
    expect(html).toContain('输入 Token')
    expect(html).toContain('输出 Token')
    expect(html).toContain('缓存 Token')
    expect(html).toContain('缓存命中率')
    expect(html).toContain('小时趋势')
    expect(html).toContain('分时活跃')
    expect(html).toContain('模型分布')
    expect(html).toContain('项目分布')
    expect(html).toContain('推理强度分布')
    expect(html).toContain('Token 构成')
    expect(html).toContain('详细记录')
    expect(html).toContain('92.3%')
    expect(html).toContain('异常 404')
    expect(html).toContain('XConnect Audit')
  })

  it('renders clean empty state in 模型分析 tab when no calls exist', () => {
    const now = Date.UTC(2026, 11, 15, 12, 0, 0)
    const summary = aggregateWorkbenchSummary([], 'all', now)
    const html = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, {
        initialSummary: summary,
        initialTab: 'models',
      }),
    )

    expect(html).toContain('data-wb-panel="models"')
    expect(html).toContain('暂无模型调用分析数据')
  })

  it('maintains en/zh dictionary parity and translates tabs, insights, and sub-tabs to English', () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort())
    const tEn = (key: WorkbenchLocaleKey, values?: Record<string, string | number>) =>
      interpolate(en[key], values)
    const now = Date.UTC(2026, 11, 15, 12, 0, 0)
    const summary = aggregateWorkbenchSummary([], 'all', now)

    const overviewHtml = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, { initialSummary: summary, t: tEn }),
    )
    expect(overviewHtml).toContain('Overview')
    expect(overviewHtml).toContain('Model analysis')
    expect(overviewHtml).toContain('My tasks')
    expect(overviewHtml).toContain('Projects')
    expect(overviewHtml).toContain('Task board')
    expect(overviewHtml).toContain('Inbox')
    expect(overviewHtml).toContain('Work insights')
    expect(overviewHtml).toContain('0 items')
    expect(overviewHtml).not.toContain('工作洞察')
    expect(overviewHtml).toContain('Mon')
    expect(overviewHtml).toContain('Wed')
    expect(overviewHtml).toContain('Fri')
    expect(overviewHtml).not.toContain('1月')
    expect(overviewHtml).not.toContain('当前工作节奏平稳')
    expect(overviewHtml).toContain('Work rhythm is steady')

    const overviewZhHtml = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, { initialSummary: summary }),
    )
    expect(overviewZhHtml).toContain('周一')
    expect(overviewZhHtml).toContain('周三')
    expect(overviewZhHtml).toContain('周五')
    expect(overviewZhHtml).toContain('1月')
    expect(overviewZhHtml).toContain('当前工作节奏平稳')

    // Regression: sparkline weekdays & AI suggestion focus-next translate in en mode
    const focusSummary = aggregateWorkbenchSummary(
      [
        {
          id: 'draft-focus',
          title: 'NextTask',
          project: 'xworkmate-app',
          model: 'qwen2.5-coder:latest',
          status: 'pending',
          messageCount: 1,
          totalTokens: 100,
          artifactCount: 0,
          createdAtMs: now - 3600_000,
          updatedAtMs: now - 1800_000,
        },
      ],
      'all',
      now,
    )
    const focusEnHtml = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, { initialSummary: focusSummary, t: tEn }),
    )
    expect(focusEnHtml).not.toContain('为「')
    expect(focusEnHtml).toContain('Clarify next steps for &quot;NextTask&quot;')
    expect(focusEnHtml).not.toMatch(/>[日一二三四五六]</)

    const inboxEnHtml = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, { initialSummary: focusSummary, initialTab: 'inbox', t: tEn }),
    )
    expect(inboxEnHtml).not.toContain('待跟进会话')
    expect(inboxEnHtml).toContain('Follow-up needed: NextTask')

    const boardHtml = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, { initialSummary: summary, initialTab: 'board', t: tEn }),
    )
    expect(boardHtml).toContain('Backlog')
    expect(boardHtml).toContain('Sync GitHub to board')
    expect(boardHtml).toContain('+ New task')

    const todosHtml = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, { initialSummary: summary, initialTab: 'todos', t: tEn }),
    )
    expect(todosHtml).toContain('All tasks (0)')
    expect(todosHtml).toContain('No local pending TaskThreads')

    const projectsHtml = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, { initialSummary: summary, initialTab: 'projects', t: tEn }),
    )
    expect(projectsHtml).toContain('Local workspaces / projects (0)')

    const modelsHtml = renderToStaticMarkup(
      createElement(WorkbenchAnalyticsPage, { initialSummary: summary, initialTab: 'models', t: tEn }),
    )
    expect(modelsHtml).toContain('No model call analytics yet')
  })
})
