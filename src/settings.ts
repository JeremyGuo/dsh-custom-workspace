/** Shared settings contract for the custom-workspace plugin (host + browser halves). */

import z from '@deepseek-ai/schemastery'

export { SETTINGS_NAMESPACE } from './appearance.ts'

/**
 * One workspace's appearance. `0`/`''` values mean "inherit the theme
 * default"; `retinaRendering` toggles antialiased grayscale font rendering.
 */
export interface WorkspaceAppearance {
  /** Background color value (any CSS color); empty means inherit the theme. */
  background: string
  /** Background image URL; empty means none. */
  backgroundImage: string
  /** Chat body font size in px; 0 means inherit the theme default. */
  fontSize: number
  /** Chat body line height in px; 0 derives it from the active font size. */
  lineHeight: number
  /** Paragraph margin-block in px; 0 means inherit the theme default. */
  paragraphSpacing: number
  /** Retina font rendering (antialiased grayscale) on/off. */
  retinaRendering: boolean
}

/**
 * The namespace section: one appearance per workspace id (the Host directory
 * path). A flat record keeps every workspace's entry its own settings field,
 * so `scope.set(workspaceId, appearance)` and `scope.unset(workspaceId)` map
 * one-to-one onto the settings mutate ops.
 */
export type CustomWorkspaceSettings = Record<string, WorkspaceAppearance>

/** Durable schema for one workspace's appearance; also the wire envelope the browser scope validates against. */
export const WorkspaceAppearanceSchema: z<WorkspaceAppearance> = z.object({
  background: z.string().default(''),
  backgroundImage: z.string().default(''),
  fontSize: z.number().min(0).max(28).default(0),
  lineHeight: z.number().min(0).max(56).default(0),
  paragraphSpacing: z.number().min(0).max(48).default(0),
  retinaRendering: z.boolean().default(true),
})

/** Durable schema for the whole namespace section. */
export const CustomWorkspaceSettingsSchema: z<CustomWorkspaceSettings> = z.dict(WorkspaceAppearanceSchema).default({})
