/**
 * WorkspacePresenter: projects the active workspace's appearance onto the
 * document — the same mechanism ui-layout's ThemePresenter uses for theme
 * tokens (pure DOM writes, retracting only what it wrote itself).
 *
 * - background overrides `--dsw-alias-bg-base`, the token the app frame's
 *   main surface consumes (`background: var(--dsw-alias-bg-base)`), so a
 *   color or an image URL (with the current theme color beneath) repaints
 *   the whole workspace surface;
 * - font size/line height override the markdown typography tokens
 *   (`--dsw-font-markdown-base` and its -strong/-italic shorthand and
 *   longhand siblings); block spacing covers paragraphs, lists, headings,
 *   quotes, code blocks, and list items inside conversation Markdown;
 * - the retina toggle flips `data-cw-retina` consumed by static rules.
 */

import type { WorkspaceAppearance } from '../settings.ts'
import { DEFAULT_FONT_SIZE, emptyAppearance } from '../appearance.ts'

/** Body attribute carrying the active workspace id ('' when none). */
export const WORKSPACE_ATTR = 'data-cw-workspace'
/** Body attribute carrying the retina rendering state ('on' | 'off'). */
export const RETINA_ATTR = 'data-cw-retina'
/** Body attribute enabling custom Markdown block spacing. */
export const SPACING_ATTR = 'data-cw-spacing'
/** Inline CSS variable for the paragraph margin-block. */
export const PARAGRAPH_VAR = '--cw-paragraph-spacing'
/** Inline CSS variable matching the active Markdown body line height. */
export const LINE_HEIGHT_VAR = '--cw-line-height'

/** The theme token the app frame's main surface background consumes. */
const BG_VAR = '--dsw-alias-bg-base'

/** Markdown typography tokens overridden per workspace (shorthand + size/line longhands). */
const FONT_VARS = [
  '--dsw-font-markdown-base',
  '--dsw-font-markdown-base-font-size',
  '--dsw-font-markdown-base-line-height',
  '--dsw-font-markdown-base-strong',
  '--dsw-font-markdown-base-strong-font-size',
  '--dsw-font-markdown-base-strong-line-height',
  '--dsw-font-markdown-base-italic',
  '--dsw-font-markdown-base-italic-font-size',
  '--dsw-font-markdown-base-italic-line-height',
  '--dsw-font-markdown-base-strong-italic',
  '--dsw-font-markdown-base-strong-italic-font-size',
  '--dsw-font-markdown-base-strong-italic-line-height',
] as const

/** Static rules injected once per fiber; dynamic values ride inline variables/attributes. */
const STYLE_SHEET = `
body[data-cw-retina='on'] {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}
body[data-cw-retina='off'] {
  -webkit-font-smoothing: subpixel-antialiased;
  -moz-osx-font-smoothing: auto;
  text-rendering: auto;
}
body[${SPACING_ATTR}='on'] [data-slot='conversation.chat.node']
  :where(p, ul, ol, blockquote, pre, h1, h2, h3, h4, h5, h6, hr) {
  margin-block: var(${PARAGRAPH_VAR});
}
body[${SPACING_ATTR}='on'] [data-slot='conversation.chat.node'] li:not(:first-child) {
  margin-top: var(${PARAGRAPH_VAR});
}
body[data-cw-workspace] [data-slot='conversation.chat.node'] li::marker {
  line-height: var(${LINE_HEIGHT_VAR}, 28px);
}
.cw-row-button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 8px 2px;
  border: none;
  background: none;
  cursor: pointer;
  color: var(--dsw-alias-label-primary);
  font: 14px/22px var(--dsw-font-family);
  text-align: start;
}
.cw-row-button:hover {
  color: var(--dsw-alias-state-business-primary);
}
.cw-row-button .cw-row-arrow {
  color: var(--dsw-alias-label-tertiary);
}
.cw-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
}
.cw-dialog {
  width: 440px;
  max-width: calc(100vw - 32px);
  max-height: calc(100vh - 64px);
  overflow: auto;
  border-radius: 12px;
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.35);
  font: 14px/22px var(--dsw-font-family);
}
.cw-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
}
.cw-title {
  font-size: 15px;
  font-weight: 600;
}
.cw-close {
  padding: 4px 8px;
  border: none;
  border-radius: 6px;
  background: none;
  cursor: pointer;
  color: var(--dsw-alias-label-secondary);
  font-size: 18px;
  line-height: 1;
}
.cw-close:hover {
  background: var(--dsw-alias-bg-layer-2);
}
.cw-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px 16px;
}
.cw-ws-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}
.cw-ws-select {
  width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
}
.cw-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.cw-label {
  font-weight: 500;
}
.cw-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cw-input {
  flex: 1;
  min-width: 0;
  padding: 5px 8px;
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
}
.cw-color {
  width: 40px;
  height: 30px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: 8px;
  background: none;
  cursor: pointer;
}
.cw-range {
  flex: 1;
}
.cw-value {
  min-width: 44px;
  text-align: end;
  color: var(--dsw-alias-label-secondary);
}
.cw-check {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cw-hint {
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
}
.cw-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-top: 1px solid var(--dsw-alias-border-l2);
}
.cw-btn {
  padding: 6px 14px;
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
  font: inherit;
}
.cw-btn:hover {
  background: var(--dsw-alias-bg-layer-2);
}
`

/** Derive the line height that keeps the theme's 16/28 ratio for a custom size. */
function lineHeightFor(size: number): number {
  return Math.round(size * (28 / 16))
}

/**
 * One presenter instance per plugin fiber; DOM writes are retractable.
 */
export class WorkspacePresenter {
  private styleTag: HTMLStyleElement | null = null
  private readonly appliedVars = new Set<string>()

  /** Inject the static stylesheet once. */
  mount(): void {
    if (this.styleTag !== null) return
    const tag = document.createElement('style')
    tag.dataset.plugin = 'dsh-custom-workspace'
    tag.dataset.pluginCss = 'dsh-custom-workspace/styles'
    tag.textContent = STYLE_SHEET
    document.head.appendChild(tag)
    this.styleTag = tag
  }

  /**
   * Project one workspace's appearance onto the document. A workspace without
   * a stored entry applies the schema defaults (retina on, everything else
   * inherited); with no active workspace every previous write is retracted.
   * @param workspaceId - active workspace id, or undefined when none.
   * @param appearance - the workspace's stored appearance, or undefined for schema defaults.
   */
  apply(workspaceId: string | undefined, appearance: WorkspaceAppearance | undefined): void {
    const body = document.body
    if (workspaceId === undefined) {
      this.retract()
      return
    }
    const a = appearance ?? emptyAppearance()
    body.setAttribute(WORKSPACE_ATTR, workspaceId)
    body.setAttribute(RETINA_ATTR, a.retinaRendering ? 'on' : 'off')
    if (a.paragraphSpacing > 0) {
      body.setAttribute(SPACING_ATTR, 'on')
      this.setVar(PARAGRAPH_VAR, `${a.paragraphSpacing}px`)
    } else {
      body.removeAttribute(SPACING_ATTR)
      this.removeVar(PARAGRAPH_VAR)
    }
    const background = this.composeBackground(a)
    if (background !== undefined) this.setVar(BG_VAR, background)
    else this.removeVar(BG_VAR)
    if (a.fontSize > 0 || a.lineHeight > 0) {
      const size = a.fontSize > 0 ? a.fontSize : DEFAULT_FONT_SIZE
      const line = a.lineHeight > 0 ? a.lineHeight : lineHeightFor(size)
      const baseSize = a.fontSize > 0
        ? `${a.fontSize}px`
        : 'var(--dsw-font-markdown-base-font-size)'
      const strongSize = a.fontSize > 0
        ? `${a.fontSize}px`
        : 'var(--dsw-font-markdown-base-strong-font-size)'
      const italicSize = a.fontSize > 0
        ? `${a.fontSize}px`
        : 'var(--dsw-font-markdown-base-italic-font-size)'
      const strongItalicSize = a.fontSize > 0
        ? `${a.fontSize}px`
        : 'var(--dsw-font-markdown-base-strong-italic-font-size)'
      this.setVar(LINE_HEIGHT_VAR, `${line}px`)
      this.setVar('--dsw-font-markdown-base', `400 ${baseSize}/${line}px var(--dsw-font-family)`)
      if (a.fontSize > 0) this.setVar('--dsw-font-markdown-base-font-size', `${a.fontSize}px`)
      else this.removeVar('--dsw-font-markdown-base-font-size')
      this.setVar('--dsw-font-markdown-base-line-height', `${line}px`)
      this.setVar('--dsw-font-markdown-base-strong', `600 ${strongSize}/${line}px var(--dsw-font-family)`)
      if (a.fontSize > 0) this.setVar('--dsw-font-markdown-base-strong-font-size', `${a.fontSize}px`)
      else this.removeVar('--dsw-font-markdown-base-strong-font-size')
      this.setVar('--dsw-font-markdown-base-strong-line-height', `${line}px`)
      this.setVar('--dsw-font-markdown-base-italic', `italic ${italicSize}/${line}px var(--dsw-font-family)`)
      if (a.fontSize > 0) this.setVar('--dsw-font-markdown-base-italic-font-size', `${a.fontSize}px`)
      else this.removeVar('--dsw-font-markdown-base-italic-font-size')
      this.setVar('--dsw-font-markdown-base-italic-line-height', `${line}px`)
      this.setVar('--dsw-font-markdown-base-strong-italic', `italic 600 ${strongItalicSize}/${line}px var(--dsw-font-family)`)
      if (a.fontSize > 0) this.setVar('--dsw-font-markdown-base-strong-italic-font-size', `${a.fontSize}px`)
      else this.removeVar('--dsw-font-markdown-base-strong-italic-font-size')
      this.setVar('--dsw-font-markdown-base-strong-italic-line-height', `${line}px`)
    } else {
      this.removeVar(LINE_HEIGHT_VAR)
      for (const name of FONT_VARS) this.removeVar(name)
    }
  }

  /** Remove every attribute and variable this presenter wrote. */
  retract(): void {
    const body = document.body
    body.removeAttribute(WORKSPACE_ATTR)
    body.removeAttribute(RETINA_ATTR)
    body.removeAttribute(SPACING_ATTR)
    for (const name of [...this.appliedVars]) this.removeVar(name)
  }

  /** Retract everything and remove the injected stylesheet. */
  dispose(): void {
    this.retract()
    this.styleTag?.remove()
    this.styleTag = null
  }

  /** Compose the background token value: image layer over the theme/configured color. */
  private composeBackground(a: WorkspaceAppearance): string | undefined {
    const image = a.backgroundImage.trim()
    const color = a.background.trim()
    if (image === '' && color === '') return undefined
    if (image === '') return color
    const fallback = color === ''
      ? getComputedStyle(document.body).backgroundColor || 'transparent'
      : color
    return `url("${image}") center/cover no-repeat fixed, ${fallback}`
  }

  private setVar(name: string, value: string): void {
    document.body.style.setProperty(name, value)
    this.appliedVars.add(name)
  }

  private removeVar(name: string): void {
    document.body.style.removeProperty(name)
    this.appliedVars.delete(name)
  }
}
