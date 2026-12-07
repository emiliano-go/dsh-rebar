/**
 * Browser half of the REBAR UI plugin. Registers the decision-trace
 * flowchart as the reasoning body: REBAR traces render as a flowchart with
 * gate buttons and cited sources; every other model keeps the official
 * Markdown body.
 */
import type { Context as ClientContext } from '@deepseek-ai/cordis'
// Type-only Context merges for the services and slots this plugin uses.
import type {} from '@deepseek-ai/dsh-client-ui-chat/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import { LoomTraceBody } from './LoomTraceBody.tsx'

/** Required browser services: the slot registry. */
export const inject = ['slots']

/** Register the REBAR trace body while the Host serves the browser roster. */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => (ctx.slots as unknown as {
    inject: (name: string, register: () => unknown) => () => void
  }).inject('conversation.chat.reasoning.body', () => ctx.slots.register({
    name: 'conversation.chat.reasoning.body',
    priority: 50,
  } as never, LoomTraceBody as never)), 'ui-rebar: reasoning body override')
}
