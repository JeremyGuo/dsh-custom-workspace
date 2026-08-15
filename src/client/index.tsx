/**
 * Browser half of dsh-custom-workspace: binds the `custom-workspace` settings
 * scope, projects the active workspace's appearance onto the document through
 * the presenter, and registers a General-settings row that opens the popup
 * dialog. The bundle is a module-table consumer only (react + react-dom +
 * cordis externals); all dsh collaboration goes through cordis services with
 * type-only imports.
 */

import { createRoot, type Root } from 'react-dom/client'
import type { Context } from '@deepseek-ai/cordis'
import type { ConnectionHandle } from '@deepseek-ai/dsh-client-connection/client'
// Type-only: pulls the runtime Context merges (ctx.slots/sessions/workspaces)
// and the settings-scope/slot types. Cross-plugin collaboration goes through
// the service, never a value import (client bundle purity gate).
import type {
  ObservableSnapshot, SessionListState, WorkspaceListState,
} from '@deepseek-ai/dsh-client-runtime/client'
import type {} from '@deepseek-ai/dsh-client-runtime/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { WorkspacePresenter } from './presenter.ts'
import { WorkspaceAppearancePopup, activeWorkspaceId, type PopupSources } from './popup.tsx'
import { WorkspaceSettingsScope } from './settings-scope.ts'
import { GLOBAL_WORKSPACE_ID } from '../appearance.ts'

/** Services required before this plugin activates. */
export const inject = ['slots', 'sessions', 'workspaces', 'connection']

/** Injected business face of the settings row: open the popup. */
interface CustomWorkspaceRowInjected {
  open: () => void
}

/** Full row props: the runtime share plus the injected face. */
type CustomWorkspaceRowProps = PropsRuntime<'settings.general.item'> & CustomWorkspaceRowInjected

/** The General-settings row that opens the popup dialog. */
function CustomWorkspaceRow({ open }: CustomWorkspaceRowProps): JSX.Element {
  return (
    <button type="button" className="cw-row-button" onClick={open}>
      <span>Workspace 外观</span>
      <span className="cw-row-arrow">›</span>
    </button>
  )
}

/** Owns the popup React root; renders on demand, unmounts on close/teardown. */
class PopupController {
  private root: Root | null = null
  private container: HTMLDivElement | null = null
  private active: string | undefined

  constructor(private readonly sources: Omit<PopupSources, 'close' | 'initialWorkspaceId'>) {}

  /** Track the active workspace so the popup preselects it when opened. */
  setActive(workspaceId: string | undefined): void {
    this.active = workspaceId
  }

  /** Mount the popup dialog over the page. */
  open(): void {
    if (this.root !== null) return
    this.container = document.createElement('div')
    document.body.appendChild(this.container)
    this.root = createRoot(this.container)
    this.root.render(
      <WorkspaceAppearancePopup
        {...this.sources}
        initialWorkspaceId={this.active}
        close={() => this.close()}
      />,
    )
  }

  /** Unmount the popup dialog. */
  close(): void {
    this.root?.unmount()
    this.root = null
    this.container?.remove()
    this.container = null
  }
}

/**
 * Client plugin body: bind the settings scope, wire the presenter to the live
 * session/workspace feeds, and register the settings row.
 * @param ctx - client cordis context.
 */
export function apply(ctx: Context): void {
  const connection = ctx.connection as unknown as ConnectionHandle
  const scope = new WorkspaceSettingsScope(connection.rpc)
  void scope.load()
  const presenter = new WorkspacePresenter()
  presenter.mount()
  const popup = new PopupController({
    workspaces: ctx.workspaces.list as ObservableSnapshot<WorkspaceListState>,
    sessions: ctx.sessions.list,
    scope,
  })

  const refresh = (): void => {
    const snapshot = scope.getSnapshot()
    const globalAppearance = snapshot.value?.[GLOBAL_WORKSPACE_ID]
    if (globalAppearance !== undefined) {
      // Global mode: apply the shared appearance on every workspace.
      popup.setActive(undefined)
      presenter.apply(GLOBAL_WORKSPACE_ID, globalAppearance)
      return
    }
    const workspaceId = activeWorkspaceId(ctx.sessions.list.getSnapshot(), ctx.workspaces.list.getSnapshot())
    popup.setActive(workspaceId)
    presenter.apply(workspaceId, workspaceId === undefined ? undefined : snapshot.value?.[workspaceId])
  }
  const unsubscribe: Array<() => void> = [
    ctx.workspaces.list.subscribe(refresh),
    ctx.sessions.list.subscribe(refresh),
    scope.subscribe(refresh),
  ]
  refresh()

  ctx.effect(() => () => {
    for (const dispose of unsubscribe) dispose()
    scope.dispose()
    presenter.dispose()
    popup.close()
  }, 'dsh-custom-workspace: presenter, subscriptions, and popup teardown')

  // The General section declares the item slot at runtime; wait for it and
  // contribute the row for the declaration's lifetime (HMR-safe).
  ctx.slots.inject('settings.general.item', () =>
    ctx.slots.register({
      name: 'settings.general.item',
      id: 'custom-workspace',
      order: 20,
      inject: () => ({ open: () => popup.open() }),
    }, CustomWorkspaceRow),
  )
}
