/** Client-runtime helpers and constants for the custom-workspace plugin — no dependencies, safe for the browser bundle. */

import type { WorkspaceAppearance } from './settings.ts'

export type { WorkspaceAppearance } from './settings.ts'

/** Settings namespace owned by this plugin (Host user-settings document section). */
export const SETTINGS_NAMESPACE = 'custom-workspace'
/** Logical RPC channel owned by this plugin. */
export const RPC_CHANNEL = '/custom-workspace'

/**
 * Sentinel workspace id for the "apply to all workspaces" appearance. When an
 * entry exists under this key, the presenter applies it regardless of the
 * active workspace, and the popup edits the global appearance instead of a
 * per-workspace one.
 */
export const GLOBAL_WORKSPACE_ID = '*'

/** Theme-default chat body size (matches the theme's 16px/28px role). */
export const DEFAULT_FONT_SIZE = 16
/** Theme-default chat body line height for the same role. */
export const DEFAULT_LINE_HEIGHT = 28
/** Theme-default paragraph margin-block (matches markdown.css). */
export const DEFAULT_PARAGRAPH_SPACING = 16
/** Smallest selectable chat body size. */
export const MIN_FONT_SIZE = 12
/** Largest selectable chat body size. */
export const MAX_FONT_SIZE = 28
/** Smallest selectable chat body line height. */
export const MIN_LINE_HEIGHT = 16
/** Largest selectable chat body line height. */
export const MAX_LINE_HEIGHT = 56
/** Largest selectable paragraph margin-block. */
export const MAX_PARAGRAPH_SPACING = 48

/** The fully-default appearance (everything inherits the theme). */
export function emptyAppearance(): WorkspaceAppearance {
  return {
    background: '', backgroundImage: '', fontSize: 0, lineHeight: 0,
    paragraphSpacing: 0, retinaRendering: true,
  }
}

/** Whether an appearance equals the default (nothing custom to apply). */
export function isDefaultAppearance(a: WorkspaceAppearance): boolean {
  return a.background === '' && a.backgroundImage === '' && a.fontSize === 0
    && a.lineHeight === 0 && a.paragraphSpacing === 0 && a.retinaRendering
}
