import { useMemo, useState, type DragEvent, type ReactElement } from 'react'
import type {
  GitHubConnectorStatus,
  GitHubWorkbenchSnapshot,
  TaskBoardColumn,
  TaskBoardCreateInput,
  TaskBoardItem,
  TaskBoardListResponse,
  TaskBoardPriority,
  TaskBoardUpdateInput,
} from '../types.js'
import { GitHubSyncBar } from './GitHubSyncBar.js'
import { useWorkbenchT, type WorkbenchLocaleKey, type WorkbenchTranslate } from './locales.js'

export interface TaskBoardTabProps {
  readonly board: TaskBoardListResponse | null
  readonly loading: boolean
  readonly error: string | null
  readonly includeArchived: boolean
  readonly githubStatus: GitHubConnectorStatus | null
  readonly githubSnapshot: GitHubWorkbenchSnapshot | null
  readonly selectedOrg: string
  readonly syncingGitHub: boolean
  readonly syncError: string | null
  readonly onToggleArchived: () => void
  readonly onRefresh: () => void
  readonly onCreateTask: (input: TaskBoardCreateInput) => Promise<void>
  readonly onUpdateTask: (input: TaskBoardUpdateInput) => Promise<void>
  readonly onDeleteTask: (id: string) => Promise<void>
  readonly onSelectOrg: (org: string) => void
  readonly onSyncGitHubToBoard: () => Promise<string | void>
  readonly onStartPrompt?: (prompt: string) => void
}

const COLUMNS: readonly { readonly id: TaskBoardColumn; readonly labelKey: WorkbenchLocaleKey }[] = [
  { id: 'backlog', labelKey: 'colBacklog' },
  { id: 'todo', labelKey: 'colTodo' },
  { id: 'in_progress', labelKey: 'colInProgress' },
  { id: 'done', labelKey: 'colDone' },
  { id: 'failed', labelKey: 'colFailed' },
]

function priorityLabel(priority: TaskBoardPriority, t: WorkbenchTranslate): string {
  if (priority === 'high') return t('priorityHigh')
  if (priority === 'low') return t('priorityLow')
  return t('priorityMedium')
}

function safeExternalUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  try {
    const u = new URL(raw)
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString()
  } catch {
    // Ignore invalid URL.
  }
  return undefined
}

export function TaskBoardTab({
  board,
  loading,
  error,
  includeArchived,
  githubStatus,
  githubSnapshot,
  selectedOrg,
  syncingGitHub,
  syncError,
  onToggleArchived,
  onRefresh,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onSelectOrg,
  onSyncGitHubToBoard,
  onStartPrompt,
}: TaskBoardTabProps): ReactElement {
  const t = useWorkbenchT()
  const [selectedProject, setSelectedProject] = useState('')
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dragOverCol, setDragOverCol] = useState<TaskBoardColumn | null>(null)
  const [actionMsg, setActionMsg] = useState<string | null>(null)
  const [actionErr, setActionErr] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [project, setProject] = useState('')
  const [priority, setPriority] = useState<TaskBoardPriority>('medium')
  const [status, setStatus] = useState<TaskBoardColumn>('todo')
  const [description, setDescription] = useState('')

  const items = board?.items ?? []
  const projects = board?.projects ?? []
  const counts = board?.counts ?? {
    backlog: 0,
    todo: 0,
    in_progress: 0,
    done: 0,
    failed: 0,
    archived: 0,
    total: 0,
  }

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    const orgLower = selectedOrg.trim().toLowerCase()
    return items.filter((item) => {
      if (selectedProject && item.project !== selectedProject) return false
      if (orgLower && item.org?.toLowerCase() !== orgLower && !item.project.toLowerCase().startsWith(`${orgLower}/`)) {
        return false
      }
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.project.toLowerCase().includes(q) ||
        (item.githubRef?.toLowerCase().includes(q) ?? false) ||
        item.labels.some((l) => l.toLowerCase().includes(q))
      )
    })
  }, [items, selectedProject, selectedOrg, query])

  const handleCreate = async (): Promise<void> => {
    setActionErr(null)
    setActionMsg(null)
    setSubmitting(true)
    try {
      await onCreateTask({
        title,
        description,
        project: project.trim() || t('defaultProject'),
        priority,
        status,
      })
      setTitle('')
      setDescription('')
      setCreating(false)
      setActionMsg(t('boardTaskCreated'))
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : String(err))
    } finally {
      setSubmitting(false)
    }
  }

  const handleDrop = async (e: DragEvent<HTMLDivElement>, targetCol: TaskBoardColumn): Promise<void> => {
    e.preventDefault()
    setDragOverCol(null)
    const id = e.dataTransfer?.getData('text/plain') || draggingId
    setDraggingId(null)
    if (!id) return
    const existing = items.find((i) => i.id === id)
    if (!existing || existing.status === targetCol) return
    setBusyId(id)
    setActionErr(null)
    try {
      await onUpdateTask({ id, status: targetCol })
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : String(err))
    } finally {
      setBusyId(null)
    }
  }

  const handleSyncImport = async (): Promise<void> => {
    setActionErr(null)
    setActionMsg(null)
    try {
      const msg = await onSyncGitHubToBoard()
      if (typeof msg === 'string' && msg) {
        setActionMsg(msg)
      }
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : String(err))
    }
  }

  const buildExecutePrompt = (item: TaskBoardItem): string => {
    const refText = item.githubRef
      ? t('executeTaskRef', { ref: item.githubRef, url: item.githubUrl ?? '' })
      : ''
    const descText = item.description ? t('executeTaskDesc', { desc: item.description }) : ''
    return t('executeTaskPrompt', {
      title: item.title,
      ref: refText,
      project: item.project,
      priority: priorityLabel(item.priority, t),
      desc: descText,
    })
  }

  return (
    <div data-wb-panel="board" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <GitHubSyncBar
        status={githubStatus}
        organizations={githubSnapshot?.organizations ?? []}
        selectedOrg={selectedOrg}
        syncing={syncingGitHub}
        syncError={syncError}
        onSelectOrg={onSelectOrg}
        onSync={() => void handleSyncImport()}
      />

      <div className="wb-card wb-toolbar">
        <div className="wb-toolbar-actions">
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--wb-text-muted)' }}>
            <span>{t('projectFilterLabel')}</span>
            <select
              className="wb-input"
              style={{ minWidth: 130 }}
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
            >
              <option value="">{t('allProjects')}</option>
              {projects.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
          <input
            type="search"
            className="wb-input"
            placeholder={t('searchBoardPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="wb-toolbar-actions">
          <button
            type="button"
            className="wb-chip"
            data-active={includeArchived ? 'true' : 'false'}
            onClick={onToggleArchived}
          >
            {t('archivedChip', { count: counts.archived })}
          </button>
          <button type="button" className="wb-btn" onClick={onRefresh} disabled={loading}>
            {loading ? t('refreshing') : t('refresh')}
          </button>
          <button
            type="button"
            className="wb-btn"
            disabled={syncingGitHub || !githubStatus?.configured}
            onClick={() => void handleSyncImport()}
          >
            {syncingGitHub ? t('importing') : t('syncGitHubToBoard')}
          </button>
          <button
            type="button"
            className="wb-btn wb-btn-primary"
            data-wb-board-new="true"
            onClick={() => setCreating((prev) => !prev)}
          >
            {creating ? t('cancel') : t('newBoardTaskBtn')}
          </button>
        </div>
      </div>

      {(error || actionErr || actionMsg) && (
        <div
          role={error || actionErr ? 'alert' : 'status'}
          className="wb-card"
          style={{
            padding: '10px 14px',
            color: error || actionErr ? '#dc2626' : '#16a34a',
          }}
        >
          {error || actionErr || actionMsg}
        </div>
      )}

      {creating && (
        <div className="wb-card wb-form" data-wb-board-form="true">
          <h3 className="wb-section-title" style={{ marginBottom: 4 }}>{t('newBoardTaskHeading')}</h3>
          <div className="wb-form-grid">
            <label className="wb-field">
              <span>{t('taskTitleLabel')}</span>
              <input
                type="text"
                className="wb-input"
                placeholder={t('taskTitlePlaceholder')}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label className="wb-field">
              <span>{t('projectFieldLabel')}</span>
              <input
                type="text"
                className="wb-input"
                placeholder={t('defaultProject')}
                value={project}
                onChange={(e) => setProject(e.target.value)}
              />
            </label>
            <label className="wb-field">
              <span>{t('initialColLabel')}</span>
              <select
                className="wb-input"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskBoardColumn)}
              >
                {COLUMNS.map((c) => (
                  <option key={c.id} value={c.id}>{t(c.labelKey)}</option>
                ))}
              </select>
            </label>
            <label className="wb-field">
              <span>{t('priorityLabel')}</span>
              <select
                className="wb-input"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskBoardPriority)}
              >
                <option value="high">{t('priorityHigh')}</option>
                <option value="medium">{t('priorityMedium')}</option>
                <option value="low">{t('priorityLow')}</option>
              </select>
            </label>
          </div>
          <label className="wb-field">
            <span>{t('taskDescLabel')}</span>
            <textarea
              className="wb-input wb-textarea"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="wb-btn" onClick={() => setCreating(false)}>
              {t('cancel')}
            </button>
            <button
              type="button"
              className="wb-btn wb-btn-primary"
              disabled={submitting || !title.trim()}
              onClick={() => void handleCreate()}
            >
              {submitting ? t('saving') : t('addToBoard')}
            </button>
          </div>
        </div>
      )}

      <div className="wb-board-grid">
        {COLUMNS.map((col) => {
          const colItems = filteredItems.filter((item) => item.status === col.id)
          return (
            <div
              key={col.id}
              className="wb-board-col"
              data-wb-board-col={col.id}
              data-drag-over={dragOverCol === col.id ? 'true' : 'false'}
              onDragOver={(e) => {
                e.preventDefault()
                if (dragOverCol !== col.id) setDragOverCol(col.id)
              }}
              onDragLeave={() => {
                if (dragOverCol === col.id) setDragOverCol(null)
              }}
              onDrop={(e) => void handleDrop(e, col.id)}
            >
              <div className="wb-board-col-head">
                <strong>{t(col.labelKey)}</strong>
                <span className="wb-pill" data-tone="muted">{colItems.length}</span>
              </div>

              <div className="wb-board-col-body">
                {colItems.map((item) => {
                  const href = safeExternalUrl(item.githubUrl)
                  const busy = busyId === item.id
                  return (
                    <div
                      key={item.id}
                      className="wb-board-card"
                      draggable
                      data-wb-board-card={item.id}
                      onDragStart={(e) => {
                        setDraggingId(item.id)
                        e.dataTransfer?.setData('text/plain', item.id)
                      }}
                      onDragEnd={() => {
                        setDraggingId(null)
                        setDragOverCol(null)
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                        <strong style={{ fontSize: 13, lineHeight: 1.35 }}>{item.title}</strong>
                        <span
                          className="wb-pill"
                          data-tone={item.priority === 'high' ? 'info' : 'muted'}
                        >
                          {priorityLabel(item.priority, t)}
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, fontSize: 11, color: 'var(--wb-text-muted)' }}>
                        <span className="wb-pill" data-tone={item.source === 'github' ? 'info' : 'muted'}>
                          {item.githubRef || t('localBadge')}
                        </span>
                        <span>{item.project}</span>
                        {item.taskTotal > 0 && (
                          <span className="wb-pill" data-tone="success">
                            {`${item.taskDone}/${item.taskTotal}`}
                          </span>
                        )}
                      </div>

                      {item.description && (
                        <div style={{ fontSize: 12, color: 'var(--wb-text-muted)', lineHeight: 1.4 }}>
                          {item.description}
                        </div>
                      )}

                      {item.labels.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {item.labels.slice(0, 3).map((label) => (
                            <span key={label} className="wb-pill" data-tone="muted">{label}</span>
                          ))}
                        </div>
                      )}

                      <div className="wb-board-card-actions">
                        <select
                          aria-label={t('moveStatusAria', { title: item.title })}
                          className="wb-input"
                          style={{ minWidth: 82, padding: '3px 6px', fontSize: 11 }}
                          value={item.status}
                          disabled={busy}
                          onChange={(e) =>
                            void (async () => {
                              setBusyId(item.id)
                              try {
                                await onUpdateTask({
                                  id: item.id,
                                  status: e.target.value as TaskBoardColumn,
                                })
                              } finally {
                                setBusyId(null)
                              }
                            })()
                          }
                        >
                          {COLUMNS.map((c) => (
                            <option key={c.id} value={c.id}>{t(c.labelKey)}</option>
                          ))}
                        </select>

                        {href && (
                          <a href={href} target="_blank" rel="noreferrer" className="wb-btn" style={{ padding: '3px 8px', fontSize: 11 }}>
                            ↗
                          </a>
                        )}

                        {onStartPrompt && (
                          <button
                            type="button"
                            className="wb-btn wb-btn-primary"
                            style={{ padding: '3px 8px', fontSize: 11 }}
                            onClick={() => onStartPrompt(buildExecutePrompt(item))}
                          >
                            {t('execute')}
                          </button>
                        )}

                        <button
                          type="button"
                          className="wb-btn"
                          style={{ padding: '3px 7px', fontSize: 11 }}
                          disabled={busy}
                          onClick={() => void onUpdateTask({ id: item.id, archived: !item.archived })}
                        >
                          {item.archived ? t('restore') : t('archive')}
                        </button>

                        <button
                          type="button"
                          className="wb-btn wb-btn-danger"
                          style={{ padding: '3px 7px', fontSize: 11 }}
                          disabled={busy}
                          onClick={() => void onDeleteTask(item.id)}
                        >
                          {t('delete')}
                        </button>
                      </div>
                    </div>
                  )
                })}

                {colItems.length === 0 && (
                  <div style={{ padding: '14px 8px', textAlign: 'center', fontSize: 12, color: 'var(--wb-text-muted)' }}>
                    {t('emptyColHint')}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
