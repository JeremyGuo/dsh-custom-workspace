/**
 * Package-owned invariant companion for `dsh-custom-workspace`.
 * @module dsh-custom-workspace/invariant
 */

/* jscpd:ignore-start */
import type { Context } from '@deepseek-ai/cordis'
import type { InvariantInstaller } from '@deepseek-ai/dsh-invariants'

const PACKAGE_NAME = 'dsh-custom-workspace'

/** Cordis companion plugin name. */
export const name = 'dsh-custom-workspace-invariant'
/** Service required before the companion can reserve package ownership. */
export const inject = ['invariants']

/**
 * No runtime invariant: the plugin owns no service state or event protocol of
 * its own — the host half registers one settings namespace whose section the
 * browser presenter consumes through the settings scope, and the settings
 * service itself validates every stored value against the registered schema
 * at the register/write boundary.
 */
const install: InvariantInstaller = () => {}

/**
 * Register this package's invariant companion.
 * @param ctx - Cordis context carrying the invariant service.
 * @returns the installed registration's disposer after setup succeeds.
 */
export const apply = (ctx: Context): Promise<() => void> =>
  Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install))
/* jscpd:ignore-end */
