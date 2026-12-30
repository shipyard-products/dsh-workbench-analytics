import { useMemo, useState, type ReactElement } from 'react'
import type {
  GitHubConnectorStatus,
  GitHubIssueTaskItem,
  GitHubWorkbenchSnapshot,
  RecentThreadRow,
} from '../types.js'
import { GitHubSyncBar } from './GitHubSyncBar.js'
import { useWorkbenchT, type WorkbenchTranslate } from './locales.js'

export interface TodosTabProps {
  readonly localTodos: readonly RecentThreadRow[]
  readonly githubStatus: GitHubConnectorStatus | null
  readonly githubSnapshot: GitHubWorkbenchSnapshot | null
  readonly selectedOrg: string
  readonly syncingGitHub: boolean
  readonly syncError: string | null
  readonly onSelectOrg: (org: string) => void
  readonly onSyncGitHub: () => void
  readonly onOpenSession?: (sessionId: string) => void
  readonly onStartPrompt?: (prompt: string) => void
}

type TodoSourceFilter = 'all' | 'local' | 'github'

function statusLabel(status: 'pending' | 'in_progress' | 'completed', t: WorkbenchTranslate): string {
  if (status === 'completed') return t('completed')
  if (status === 'in_progress') return t('inProgress')
  return t('pending')
}

function safeExternalUrl(raw: string): string | undefined {
  try {
    const u = new URL(raw)
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString()
  } catch {
    // Ignore malformed URL.
  }
  return undefined
}

export function TodosTab({
  localTodos,
  githubStatus,
  githubSnapshot,
  selectedOrg,
  syncingGitHub,
  syncError,
  onSelectOrg,
  onSyncGitHub,
  onOpenSession,
  onStartPrompt,
}: TodosTabProps): ReactElement {
  const t = useWorkbenchT()
  const [source, setSource] = useState<TodoSourceFilter>('all')
  const [query, setQuery] = useState('')

  const orgs = githubSnapshot?.organizations ?? []
  const selectedLower = selectedOrg.trim().toLowerCase()
  const q = query.trim().toLowerCase()

  const filteredIssues = useMemo(() => {
    const issues = githubSnapshot?.issues ?? []
    return issues.filter((issue) => {
      if (selectedLower && issue.owner.toLowerCase() !== selectedLower) return false
      if (!q) return true
      return (
        issue.title.toLowerCase().includes(q) ||
        issue.repoFullName.toLowerCase().includes(q) ||
        `#${issue.number}`.includes(q) ||
        issue.labels.some((l) => l.toLowerCase().includes(q))
      )
    })
  }, [githubSnapshot, selectedLower, q])

  const filteredLocal = useMemo(() => {
    if (!q) return localTodos
    return localTodos.filter(
      (row) =>
        row.title.toLowerCase().includes(q) || row.project.toLowerCase().includes(q),
    )
  }, [localTodos, q])

  const buildIssuePrompt = (issue: GitHubIssueTaskItem): string => {
    const checklistNote =
      issue.taskTotal > 0 ? t('issueChecklistNote', { done: issue.taskDone, total: issue.taskTotal }) : ''
    return t('issuePrompt', {
      kind: issue.kind === 'pull_request' ? 'PR' : 'Issue',
      repo: issue.repoFullName,
      number: issue.number,
      checklist: checklistNote,
      title: issue.title,
      url: issue.htmlUrl,
    })
  }

  return (
    <div data-wb-panel="todos" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <GitHubSyncBar
        status={githubStatus}
        organizations={orgs}
        selectedOrg={selectedOrg}
        syncing={syncingGitHub}
        syncError={syncError}
        onSelectOrg={onSelectOrg}
        onSync={onSyncGitHub}
      />

      <div className="wb-card wb-toolbar">
        <div className="wb-chip-row">
          {(
            [
              { id: 'all', label: t('allTodos', { count: filteredLocal.length + filteredIssues.length }) },
              { id: 'local', label: t('localTaskThread', { count: filteredLocal.length }) },
              { id: 'github', label: t('githubIssuesTasks', { count: filteredIssues.length }) },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className="wb-chip"
              data-wb-todo-source={item.id}
              data-active={source === item.id ? 'true' : 'false'}
              onClick={() => setSource(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="wb-input"
          placeholder={t('searchTodosPlaceholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {(source === 'all' || source === 'github') && (
        <div className="wb-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 className="wb-section-title" style={{ margin: 0 }}>
            {t('githubIssuesHeading', { count: filteredIssues.length })}
          </h3>
          {filteredIssues.map((issue) => {
            const href = safeExternalUrl(issue.htmlUrl)
            return (
              <div
                key={`${issue.repoFullName}#${issue.number}`}
                className="wb-subcard"
                data-wb-github-issue={`${issue.repoFullName}#${issue.number}`}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span className="wb-pill" data-tone={issue.state === 'open' ? 'info' : 'muted'}>
                      {issue.kind === 'pull_request' ? 'PR' : 'Issue'}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--wb-text-muted)' }}>
                      {`${issue.repoFullName}#${issue.number}`}
                    </span>
                    <strong>{issue.title}</strong>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6, fontSize: 12, color: 'var(--wb-text-muted)' }}>
                    {issue.taskTotal > 0 && (
                      <span className="wb-pill" data-tone="success">
                        {t('checklistBadge', { done: issue.taskDone, total: issue.taskTotal })}
                      </span>
                    )}
                    {issue.labels.slice(0, 4).map((label) => (
                      <span key={label} className="wb-pill" data-tone="muted">
                        {label}
                      </span>
                    ))}
                    {issue.assignees.length > 0 && (
                      <span>{t('assigneeLabel', { names: issue.assignees.join(', ') })}</span>
                    )}
                  </div>
                </div>

                <div className="wb-toolbar-actions">
                  {href && (
                    <a href={href} target="_blank" rel="noreferrer" className="wb-btn">
                      {t('openExternal')}
                    </a>
                  )}
                  {onStartPrompt && (
                    <button
                      type="button"
                      className="wb-btn wb-btn-primary"
                      onClick={() => onStartPrompt(buildIssuePrompt(issue))}
                    >
                      {t('handleInDsh')}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
          {filteredIssues.length === 0 && (
            <div style={{ fontSize: 12, color: 'var(--wb-text-muted)' }}>
              {githubSnapshot
                ? t('noMatchingIssues')
                : t('notSyncedIssuesHint')}
            </div>
          )}
        </div>
      )}

      {(source === 'all' || source === 'local') && (
        <div className="wb-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 className="wb-section-title" style={{ margin: 0 }}>
            {t('localTodosHeading', { count: filteredLocal.length })}
          </h3>
          {filteredLocal.map((row) => (
            <div
              key={row.id}
              className="wb-subcard"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
              onClick={() => onOpenSession?.(row.id)}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{row.title}</div>
                <div style={{ fontSize: 12, color: 'var(--wb-text-muted)' }}>
                  {`${row.project} · ${row.model} · ${statusLabel(row.status, t)}`}
                </div>
              </div>
              <span className="wb-link-btn">{t('continueAction')}</span>
            </div>
          ))}
          {filteredLocal.length === 0 && (
            <div style={{ fontSize: 12, color: 'var(--wb-text-muted)' }}>
              {t('noLocalTodos')}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
