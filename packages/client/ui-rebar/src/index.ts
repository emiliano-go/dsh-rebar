/** Host half of the REBAR UI plugin: no host-side registration yet. */
import type { Context } from '@deepseek-ai/cordis'

export const inject: string[] = []

export function apply(_ctx: Context): void {
  /* The browser half (src/client) owns all behavior. */
}
