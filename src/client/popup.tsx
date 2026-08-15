/**
 * WorkspaceAppearancePopup: the popup settings dialog ("一个弹出的设置框").
 * Rendered by the plugin's own React root (outside the slot tree), it edits
 * the selected workspace's appearance through the settings scope — every
 * field write persists immediately via `scope.set(workspaceId, ...)`, and
 * 恢复默认 clears the entry via `scope.unset(workspaceId)`.
 */

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { ObservableSnapshot, SessionListState, SettingsScope, WorkspaceListState } from '@deepseek-ai/dsh-client-runtime/client'
import { Button, Input, Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  DEFAULT_FONT_SIZE, DEFAULT_LINE_HEIGHT, DEFAULT_PARAGRAPH_SPACING,
  GLOBAL_WORKSPACE_ID, MAX_FONT_SIZE, MAX_LINE_HEIGHT, MAX_PARAGRAPH_SPACING,
  MIN_FONT_SIZE, MIN_LINE_HEIGHT, emptyAppearance,
} from '../appearance.ts'
import type { CustomWorkspaceSettings, WorkspaceAppearance } from '../settings.ts'

/** Everything the popup needs to read live state; all plain data and callbacks. */
export interface PopupSources {
  /** Live workspace list feed (the runtime's `ctx.workspaces.list`). */
  workspaces: ObservableSnapshot<WorkspaceListState>
  /** Live session list feed (the runtime's `ctx.sessions.list`). */
  sessions: ObservableSnapshot<SessionListState>
  /** Bound settings scope for the `custom-workspace` namespace. */
  scope: SettingsScope<CustomWorkspaceSettings>
  /** Workspace to preselect (the active one when opened). */
  initialWorkspaceId: string | undefined
  /** Close the dialog. */
  close: () => void
}

/** The active workspace: the current session's workspace, else the recent one. */
export function activeWorkspaceId(sessionState: SessionListState, wsList: WorkspaceListState): string | undefined {
  const current = sessionState.current
  if (current !== undefined) {
    const found = wsList.items.find(item => item.sessionIds.includes(current))
    if (found !== undefined) return found.workspaceId
  }
  return wsList.recentWorkspaceId
}

/** A color input only accepts #rrggbb; other CSS colors edit through the text field. */
function isHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value)
}

/** Render the popup dialog. */
export function WorkspaceAppearancePopup(props: PopupSources): JSX.Element {
  // The settings scope's getSnapshot/subscribe are class methods — wrap them
  // (and the feed methods, defensively) so React's bare-function calls keep
  // their `this`.
  const wsList = useSyncExternalStore(
    listener => props.workspaces.subscribe(listener),
    () => props.workspaces.getSnapshot(),
  )
  const sessionState = useSyncExternalStore(
    listener => props.sessions.subscribe(listener),
    () => props.sessions.getSnapshot(),
  )
  const scopeSnap = useSyncExternalStore(
    listener => props.scope.subscribe(listener),
    () => props.scope.getSnapshot(),
  )
  const section = scopeSnap.value ?? {}

  const activeId = useMemo(
    () => activeWorkspaceId(sessionState, wsList),
    [sessionState, wsList],
  )

  const [selectedId, setSelectedId] = useState<string>(props.initialWorkspaceId ?? activeId ?? '')
  // Follow the active workspace while the user has not picked one explicitly.
  useEffect(() => {
    if (selectedId === '') setSelectedId(activeId ?? '')
  }, [activeId, selectedId])

  // Global mode: when an entry under the "*" sentinel exists, edits target the
  // shared appearance and the per-workspace picker is disabled.
  const globalEnabled = section[GLOBAL_WORKSPACE_ID] !== undefined
  const targetId = globalEnabled ? GLOBAL_WORKSPACE_ID : selectedId

  const stored = targetId === '' ? undefined : section[targetId]
  const [draft, setDraft] = useState<WorkspaceAppearance>(() => stored ?? emptyAppearance())
  // Reset the draft when switching to another workspace (or toggling global mode).
  useEffect(() => {
    setDraft(section[targetId] ?? emptyAppearance())
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally keyed on target only
  }, [targetId])

  const persist = (next: WorkspaceAppearance): void => {
    setDraft(next)
    if (targetId !== '') void props.scope.set(targetId, next)
  }

  const resetWorkspace = (): void => {
    if (targetId === '') return
    void props.scope.unset(targetId)
    setDraft(emptyAppearance())
  }

  /** Toggle global mode: seed the sentinel entry from the current draft, or drop it. */
  const toggleGlobal = (enabled: boolean): void => {
    if (enabled) {
      // Persist the current draft under the "*" sentinel so every workspace shares it.
      void props.scope.set(GLOBAL_WORKSPACE_ID, draft)
    } else {
      void props.scope.unset(GLOBAL_WORKSPACE_ID)
      setDraft(section[selectedId] ?? emptyAppearance())
    }
  }

  // Debounced write for the free-text background image field.
  const imageTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(imageTimer.current), [])
  const changeImage = (value: string): void => {
    setDraft(prev => ({ ...prev, backgroundImage: value }))
    window.clearTimeout(imageTimer.current)
    imageTimer.current = window.setTimeout(() => {
      setDraft(prev => {
        const next = { ...prev, backgroundImage: value.trim() }
        if (targetId !== '') void props.scope.set(targetId, next)
        return next
      })
    }, 400)
  }

  const fontEnabled = draft.fontSize > 0
  const lineHeightEnabled = draft.lineHeight > 0
  const spacingEnabled = draft.paragraphSpacing > 0
  const fontValue = fontEnabled ? draft.fontSize : DEFAULT_FONT_SIZE
  const automaticLineHeight = fontEnabled
    ? Math.round(fontValue * (DEFAULT_LINE_HEIGHT / DEFAULT_FONT_SIZE))
    : DEFAULT_LINE_HEIGHT
  const lineHeightValue = lineHeightEnabled ? draft.lineHeight : automaticLineHeight
  const spacingValue = spacingEnabled ? draft.paragraphSpacing : DEFAULT_PARAGRAPH_SPACING

  return (
    <Modal
      open
      title="Workspace 外观"
      closeLabel="关闭"
      onClose={props.close}
      className="cw-dialog"
      contentClassName="cw-dialog-content"
      footer={(
        <>
          <Button variant="outline" onClick={resetWorkspace}>恢复默认</Button>
          <Button variant="primary" onClick={props.close}>完成</Button>
        </>
      )}
    >
      <div className="cw-body">
          <div className="cw-field">
            <span className="cw-ws-label">应用到 Workspace（跟随当前会话所属的 workspace）</span>
            <label className="cw-check">
              <input
                className="cw-check-input"
                type="checkbox"
                checked={globalEnabled}
                onChange={event => toggleGlobal(event.target.checked)}
              />
              <span className="cw-check-box" aria-hidden="true" />
              <span>应用到所有 Workspace</span>
            </label>
            <select
              className="cw-ws-select"
              value={selectedId}
              disabled={globalEnabled}
              onChange={event => setSelectedId(event.target.value)}
            >
              {wsList.items.map(item => (
                <option key={item.workspaceId} value={item.workspaceId}>
                  {item.title}{item.workspaceId === activeId ? '（当前）' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="cw-field">
            <span className="cw-label">背景颜色</span>
            <div className="cw-controls">
              <input
                className="cw-color"
                type="color"
                aria-label="背景颜色"
                value={isHexColor(draft.background) ? draft.background : '#ffffff'}
                onChange={event => persist({ ...draft, background: event.target.value })}
              />
              <Input
                className="cw-input"
                type="text"
                placeholder="任意 CSS 颜色，如 #1e293b / rgb(30,41,59)；留空继承主题"
                value={draft.background}
                onChange={event => persist({ ...draft, background: event.target.value })}
              />
            </div>
          </div>

          <div className="cw-field">
            <span className="cw-label">背景图片 URL</span>
            <Input
              className="cw-input"
              type="text"
              placeholder="https://… 或留空（覆盖整个主内容区）"
              value={draft.backgroundImage}
              onChange={event => changeImage(event.target.value)}
            />
          </div>

          <div className="cw-field">
            <span className="cw-label">字体大小</span>
            <label className="cw-check">
              <input
                className="cw-check-input"
                type="checkbox"
                checked={fontEnabled}
                onChange={event => persist({ ...draft, fontSize: event.target.checked ? DEFAULT_FONT_SIZE : 0 })}
              />
              <span className="cw-check-box" aria-hidden="true" />
              <span>自定义（默认 16px）</span>
            </label>
            <div className="cw-controls">
              <input
                className="cw-range"
                type="range"
                min={MIN_FONT_SIZE}
                max={MAX_FONT_SIZE}
                step={1}
                disabled={!fontEnabled}
                value={fontValue}
                onChange={event => persist({ ...draft, fontSize: Number(event.target.value) })}
              />
              <span className="cw-value">{fontValue}px</span>
            </div>
          </div>

          <div className="cw-field">
            <span className="cw-label">行间距</span>
            <label className="cw-check">
              <input
                className="cw-check-input"
                type="checkbox"
                checked={lineHeightEnabled}
                onChange={event => persist({ ...draft, lineHeight: event.target.checked ? automaticLineHeight : 0 })}
              />
              <span className="cw-check-box" aria-hidden="true" />
              <span>自定义（默认按字号自动计算）</span>
            </label>
            <div className="cw-controls">
              <input
                className="cw-range"
                type="range"
                min={MIN_LINE_HEIGHT}
                max={MAX_LINE_HEIGHT}
                step={1}
                disabled={!lineHeightEnabled}
                value={lineHeightValue}
                onChange={event => persist({ ...draft, lineHeight: Number(event.target.value) })}
              />
              <span className="cw-value">{lineHeightValue}px</span>
            </div>
            <span className="cw-hint">Markdown 正文和列表项每一行的高度</span>
          </div>

          <div className="cw-field">
            <span className="cw-label">段落间距</span>
            <label className="cw-check">
              <input
                className="cw-check-input"
                type="checkbox"
                checked={spacingEnabled}
                onChange={event => persist({ ...draft, paragraphSpacing: event.target.checked ? DEFAULT_PARAGRAPH_SPACING : 0 })}
              />
              <span className="cw-check-box" aria-hidden="true" />
              <span>自定义（默认 16px）</span>
            </label>
            <div className="cw-controls">
              <input
                className="cw-range"
                type="range"
                min={0}
                max={MAX_PARAGRAPH_SPACING}
                step={1}
                disabled={!spacingEnabled}
                value={spacingValue}
                onChange={event => persist({ ...draft, paragraphSpacing: Number(event.target.value) })}
              />
              <span className="cw-value">{spacingValue}px</span>
            </div>
            <span className="cw-hint">Markdown 段落、列表项、标题、引用和代码块之间的间距</span>
          </div>

          <div className="cw-field">
            <label className="cw-check">
              <input
                className="cw-check-input"
                type="checkbox"
                checked={draft.retinaRendering}
                onChange={event => persist({ ...draft, retinaRendering: event.target.checked })}
              />
              <span className="cw-check-box" aria-hidden="true" />
              <span>Retina 字体渲染（抗锯齿灰度，关闭时用亚像素渲染）</span>
            </label>
          </div>
      </div>
    </Modal>
  )
}
