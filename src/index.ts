/** Host half of dsh-custom-workspace: registers the plugin's user-settings namespace. */

import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-connection'
import type { RpcResult } from '@deepseek-ai/dsh-host-apiproxy/api'
import type {} from '@deepseek-ai/dsh-host-webserver'
import { settingsNamespace } from '@deepseek-ai/dsh-settings'
import { RPC_CHANNEL } from './appearance.ts'
import {
  CustomWorkspaceSettingsSchema, SETTINGS_NAMESPACE, WorkspaceAppearanceSchema,
  type CustomWorkspaceSettings,
} from './settings.ts'

export { SETTINGS_NAMESPACE } from './settings.ts'
export type { CustomWorkspaceSettings, WorkspaceAppearance } from './settings.ts'

/** Cordis plugin name (the profile patch row id). */
export const name = 'dsh-custom-workspace'
/** Host services required by the private, loopback-only settings transport. */
export const inject = ['settings', 'connection', 'webServer']

export { RPC_CHANNEL } from './appearance.ts'

const SETTINGS_NAMESPACE_ID = settingsNamespace(SETTINGS_NAMESPACE)

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined
}

function badRequest(message: string): RpcResult<never> {
  return { ok: false, error: { code: 'bad-request', message, details: { issues: [] } } }
}

function internalError(error: unknown): RpcResult<never> {
  return {
    ok: false,
    error: {
      code: 'internal',
      message: error instanceof Error ? error.message : String(error),
      details: {},
    },
  }
}

/**
 * Mount the durable settings section and its loopback-only browser transport.
 * The generic settings API intentionally excludes third-party namespaces, so
 * the plugin owns a narrow channel that exposes only this section.
 * @param ctx - host context.
 */
export function apply(ctx: Context): void {
  const scope = ctx.settings.register(SETTINGS_NAMESPACE_ID, CustomWorkspaceSettingsSchema)
  ctx.connection.rpc.handle(RPC_CHANNEL, async (endpoint, payload) => {
    if (endpoint === 'settings/describe') {
      return { ok: true, value: scope.get() }
    }

    const input = record(payload)
    if (input === undefined || typeof input.workspaceId !== 'string' || input.workspaceId === '') {
      return badRequest('workspaceId must be a non-empty string')
    }
    const workspaceId = input.workspaceId

    try {
      if (endpoint === 'settings/set') {
        const appearance = WorkspaceAppearanceSchema(input.appearance as never)
        await ctx.settings.mutate(SETTINGS_NAMESPACE_ID, [{
          op: 'set', path: [workspaceId], value: appearance,
        }])
      } else if (endpoint === 'settings/unset') {
        await ctx.settings.mutate(SETTINGS_NAMESPACE_ID, [{ op: 'unset', path: [workspaceId] }])
      } else {
        return badRequest(`unknown endpoint ${JSON.stringify(endpoint)}`)
      }
      return { ok: true, value: scope.get() }
    } catch (error) {
      return internalError(error)
    }
  }, { authority: 'loopback' })
}
