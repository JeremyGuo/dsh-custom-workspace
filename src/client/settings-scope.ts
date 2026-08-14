/** Browser settings scope backed by the plugin's private Host RPC channel. */

import type { ClientConnectionRpc } from '@deepseek-ai/dsh-client-connection/client'
import type { SettingsScope, SettingsScopeSnapshot } from '@deepseek-ai/dsh-client-runtime/client'
import { RPC_CHANNEL } from '../appearance.ts'
import type { CustomWorkspaceSettings, WorkspaceAppearance } from '../settings.ts'

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined
}

function appearance(value: unknown): WorkspaceAppearance | undefined {
  const input = record(value)
  if (input === undefined
    || typeof input.background !== 'string'
    || typeof input.backgroundImage !== 'string'
    || typeof input.fontSize !== 'number'
    || input.fontSize < 0 || input.fontSize > 28
    || typeof input.lineHeight !== 'number'
    || input.lineHeight < 0 || input.lineHeight > 56
    || typeof input.paragraphSpacing !== 'number'
    || input.paragraphSpacing < 0 || input.paragraphSpacing > 48
    || typeof input.retinaRendering !== 'boolean') return undefined
  return {
    background: input.background,
    backgroundImage: input.backgroundImage,
    fontSize: input.fontSize,
    lineHeight: input.lineHeight,
    paragraphSpacing: input.paragraphSpacing,
    retinaRendering: input.retinaRendering,
  }
}

function settings(value: unknown): CustomWorkspaceSettings | undefined {
  const input = record(value)
  if (input === undefined) return undefined
  const output: CustomWorkspaceSettings = {}
  for (const [workspaceId, candidate] of Object.entries(input)) {
    const decoded = appearance(candidate)
    if (decoded === undefined) return undefined
    output[workspaceId] = decoded
  }
  return output
}

/** Reactive settings handle for the custom-workspace namespace. */
export class WorkspaceSettingsScope implements SettingsScope<CustomWorkspaceSettings> {
  private snapshot: SettingsScopeSnapshot<CustomWorkspaceSettings> = {
    status: 'loading', value: undefined, base: undefined, user: undefined,
    revision: undefined, writable: false, mode: 'host',
  }
  private readonly listeners = new Set<() => void>()
  private tail: Promise<void> = Promise.resolve()
  private disposed = false

  /** @param rpc - active browser Connection RPC caller. */
  constructor(private readonly rpc: ClientConnectionRpc) {}

  /** @returns the current settings snapshot. */
  getSnapshot(): SettingsScopeSnapshot<CustomWorkspaceSettings> {
    return this.snapshot
  }

  /** Observe snapshot replacements. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  /** Refresh the complete plugin section from the Host. */
  load(): Promise<void> {
    return this.enqueue(async () => {
      try {
        const result = await this.rpc.call(RPC_CHANNEL, 'settings/describe', {})
        if (result.ok) this.accept(result.value)
        else this.unavailable()
      } catch {
        this.unavailable()
      }
    })
  }

  /** Set one workspace appearance. */
  set(workspaceId: string, value: unknown): Promise<void> {
    return this.write('settings/set', { workspaceId, appearance: value })
  }

  /** Clear one workspace appearance. */
  unset(workspaceId: string): Promise<void> {
    return this.write('settings/unset', { workspaceId })
  }

  /** Stop future publications after plugin teardown. */
  dispose(): void {
    this.disposed = true
    this.listeners.clear()
  }

  private write(endpoint: 'settings/set' | 'settings/unset', payload: object): Promise<void> {
    return this.enqueue(async () => {
      try {
        const result = await this.rpc.call(RPC_CHANNEL, endpoint, payload)
        if (result.ok) this.accept(result.value)
        else await this.reloadAfterFailure()
      } catch {
        await this.reloadAfterFailure()
      }
    })
  }

  private enqueue(operation: () => Promise<void>): Promise<void> {
    if (this.disposed) return Promise.resolve()
    const task = this.tail.then(async () => {
      if (!this.disposed) await operation()
    })
    this.tail = task.catch(() => {})
    return task
  }

  private async reloadAfterFailure(): Promise<void> {
    try {
      const result = await this.rpc.call(RPC_CHANNEL, 'settings/describe', {})
      if (result.ok) this.accept(result.value)
      else this.unavailable()
    } catch {
      this.unavailable()
    }
  }

  private accept(value: unknown): void {
    const decoded = settings(value)
    if (decoded === undefined || this.disposed) return
    this.publish({
      status: 'ready', value: decoded, base: undefined, user: decoded,
      revision: undefined, writable: true, mode: 'host',
    })
  }

  private unavailable(): void {
    if (this.disposed) return
    this.publish({ ...this.snapshot, status: 'unavailable', writable: false })
  }

  private publish(next: SettingsScopeSnapshot<CustomWorkspaceSettings>): void {
    this.snapshot = next
    for (const listener of [...this.listeners]) listener()
  }
}
