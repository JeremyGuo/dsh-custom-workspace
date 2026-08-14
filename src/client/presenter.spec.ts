// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest'
import { WorkspaceAppearanceSchema, type WorkspaceAppearance } from '../settings.ts'
import {
  LINE_HEIGHT_VAR, PARAGRAPH_VAR, SPACING_ATTR, WorkspacePresenter,
} from './presenter.ts'

function appearance(overrides: Partial<WorkspaceAppearance> = {}): WorkspaceAppearance {
  return {
    background: '',
    backgroundImage: '',
    fontSize: 0,
    lineHeight: 0,
    paragraphSpacing: 0,
    retinaRendering: true,
    ...overrides,
  }
}

afterEach(() => {
  document.head.replaceChildren()
  document.body.replaceChildren()
  document.body.removeAttribute('style')
  for (const name of [...document.body.getAttributeNames()]) {
    if (name.startsWith('data-cw-')) document.body.removeAttribute(name)
  }
})

describe('WorkspacePresenter typography', () => {
  it('defaults line height for settings written by earlier versions', () => {
    // The durable input predates the current static type; schema resolution supplies the new field.
    expect(WorkspaceAppearanceSchema({
      background: '', backgroundImage: '', fontSize: 12,
      paragraphSpacing: 2, retinaRendering: true,
    } as WorkspaceAppearance)).toMatchObject({ lineHeight: 0 })
  })

  it('derives line height from a custom font size and applies Markdown block spacing', () => {
    const presenter = new WorkspacePresenter()
    presenter.mount()
    presenter.apply('workspace-1', appearance({ fontSize: 12, paragraphSpacing: 2 }))

    expect(document.body.style.getPropertyValue(LINE_HEIGHT_VAR)).toBe('21px')
    expect(document.body.style.getPropertyValue(PARAGRAPH_VAR)).toBe('2px')
    expect(document.body.getAttribute(SPACING_ATTR)).toBe('on')
    expect(document.body.style.getPropertyValue('--dsw-font-markdown-base')).toContain('12px/21px')
    expect(document.head.textContent).toContain("[data-slot='conversation.chat.node'] li:not(:first-child)")
  })

  it('uses an explicit line height independently of the font size', () => {
    const presenter = new WorkspacePresenter()
    presenter.mount()
    presenter.apply('workspace-1', appearance({ fontSize: 12, lineHeight: 40 }))

    expect(document.body.style.getPropertyValue(LINE_HEIGHT_VAR)).toBe('40px')
    expect(document.body.style.getPropertyValue('--dsw-font-markdown-base')).toContain('12px/40px')
  })

  it('retracts custom typography and spacing', () => {
    const presenter = new WorkspacePresenter()
    presenter.mount()
    presenter.apply('workspace-1', appearance({ lineHeight: 32, paragraphSpacing: 10 }))
    presenter.retract()

    expect(document.body.style.getPropertyValue(LINE_HEIGHT_VAR)).toBe('')
    expect(document.body.style.getPropertyValue(PARAGRAPH_VAR)).toBe('')
    expect(document.body.hasAttribute(SPACING_ATTR)).toBe(false)
  })
})
