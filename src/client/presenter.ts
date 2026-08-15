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
.cw-dialog {
  width: min(480px, 100%);
  max-height: calc(100vh - 48px);
}
.cw-dialog-content {
  min-height: 0;
  overflow-y: auto;
}
.cw-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
  color: var(--dsw-alias-label-primary);
  font: 14px/22px var(--dsw-font-family);
}
.cw-ws-label {
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}
.cw-ws-select {
  box-sizing: border-box;
  width: 100%;
  height: 32px;
  padding: 0 32px 0 10px;
  appearance: none;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none'%3E%3Cpath d='M3 4.5L6 7.5L9 4.5' stroke='%2381858C' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  cursor: pointer;
}
.cw-ws-select:focus {
  outline: none;
  border-color: var(--dsw-alias-brand-primary);
}
.cw-ws-select:disabled {
  cursor: default;
  opacity: 0.4;
}
.cw-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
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
}
.cw-color {
  box-sizing: border-box;
  flex: none;
  width: 36px;
  height: 32px;
  padding: 3px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  cursor: pointer;
}
.cw-color::-webkit-color-swatch-wrapper { padding: 0; }
.cw-color::-webkit-color-swatch { border: none; border-radius: 5px; }
.cw-color::-moz-color-swatch { border: none; border-radius: 5px; }
.cw-range {
  flex: 1;
  height: 18px;
  margin: 0;
  accent-color: var(--dsw-alias-brand-primary);
  cursor: pointer;
}
.cw-range:disabled {
  cursor: default;
  opacity: 0.4;
}
.cw-value {
  min-width: 44px;
  text-align: end;
  color: var(--dsw-alias-label-secondary);
}
.cw-check {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  width: fit-content;
  cursor: pointer;
}
.cw-check-input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}
.cw-check-box {
  box-sizing: border-box;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: 4px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary-foreground);
}
.cw-check-input:checked + .cw-check-box {
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-brand-primary);
}
.cw-check-input:checked + .cw-check-box::after {
  content: '';
  width: 7px;
  height: 4px;
  margin-top: -2px;
  border-left: 1.5px solid currentcolor;
  border-bottom: 1.5px solid currentcolor;
  transform: rotate(-45deg);
}
.cw-check-input:focus-visible + .cw-check-box {
  box-shadow: 0 0 0 2px var(--dsw-alias-border-l3);
}
.cw-hint {
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}
@media (max-width: 560px) {
  .cw-dialog {
    max-height: calc(100vh - 24px);
  }
  .cw-controls {
    align-items: stretch;
  }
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
