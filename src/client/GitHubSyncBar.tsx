import type { ReactElement } from 'react'
import type { GitHubConnectorStatus, GitHubOrganizationItem } from '../types.js'
import { useWorkbenchT, type WorkbenchTranslate } from './locales.js'

export interface GitHubSyncBarProps {
  readonly status: GitHubConnectorStatus | null
  readonly organizations: readonly GitHubOrganizationItem[]
  readonly selectedOrg: string
  readonly syncing: boolean
  readonly syncError: string | null
  readonly onSelectOrg: (org: string) => void
  readonly onSync: () => void
}

function formatSyncTime(ms: number | undefined, t: WorkbenchTranslate): string {
  if (!ms) return t('notSyncedYet')
  try {
    return new Date(ms).toLocaleString(t('localeCode'), {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return t('synced')
  }
}

export function GitHubSyncBar({
  status,
  organizations,
  selectedOrg,
  syncing,
  syncError,
  onSelectOrg,
  onSync,
}: GitHubSyncBarProps): ReactElement {
  const t = useWorkbenchT()
  const connected = Boolean(status?.configured || status?.connected)
  const accountText = status?.accountLabel || (status?.login ? `@${status.login}` : t('githubConnector'))

  return (
    <div className="wb-card wb-gh-bar" data-wb-github-bar="true">
      <div className="wb-gh-bar-row">
        <div className="wb-gh-bar-meta">
          <span className="wb-pill" data-tone={connected ? 'success' : 'muted'}>
            <span className="wb-dot" data-status={connected ? 'completed' : 'pending'} />
            <span>{connected ? t('connectorConnected', { account: accountText }) : t('connectorNotAuthorized')}</span>
          </span>
          {connected ? (
            <span style={{ fontSize: 12, color: 'var(--wb-text-muted)' }}>
              {t('connectorMeta', {
                orgs: status?.counts.organizations ?? 0,
                repos: (status?.counts.projects ?? 0) + (status?.counts.repos ?? 0),
                openIssues: status?.counts.openTasks ?? 0,
                lastSync: formatSyncTime(status?.lastSyncAtMs, t),
              })}
            </span>
          ) : (
            <span style={{ fontSize: 12, color: 'var(--wb-text-muted)' }}>
              {t('connectorAuthorizeHint')}
            </span>
          )}
        </div>

        <button
          type="button"
          className="wb-btn wb-btn-primary"
          data-wb-github-sync="true"
          disabled={syncing || !connected}
          onClick={onSync}
        >
          {syncing ? t('syncing') : t('syncGitHub')}
        </button>
      </div>

      {organizations.length > 0 && (
        <div className="wb-chip-row" aria-label={t('githubOrgFilter')}>
          <button
            type="button"
            className="wb-chip"
            data-active={selectedOrg === '' ? 'true' : 'false'}
            onClick={() => onSelectOrg('')}
          >
            {t('allOrgs', { count: organizations.length })}
          </button>
          {organizations.map((org) => (
            <button
              key={org.login}
              type="button"
              className="wb-chip"
              data-active={selectedOrg === org.login ? 'true' : 'false'}
              onClick={() => onSelectOrg(org.login)}
            >
              {org.name !== org.login ? `${org.name} (${org.login})` : org.login}
            </button>
          ))}
        </div>
      )}

      {(syncError || status?.warning) && (
        <div role="alert" style={{ marginTop: 8, fontSize: 12, color: '#dc2626' }}>
          {syncError || status?.warning}
        </div>
      )}
    </div>
  )
}
