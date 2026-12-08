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
import type {} from '@deepseek-ai/dsh-client-ui-tool/client'
import { AutoWebChip } from './AutoWebChip.tsx'
import { GateChip } from './GateChip.tsx'
import { MATH_SERVER_PREFIX, MATH_TOOLS, MathToolView } from './MathToolView.tsx'
import { RebarTools } from './RebarTools.tsx'
import { RebarRecords } from './RebarRecords.tsx'
import { RebarTraceBody } from './RebarTraceBody.tsx'
import { MermaidFence } from './MermaidFence.tsx'

/** Required browser services: the slot registry. */
export const inject = ['slots']

/** Register the REBAR trace body and the diagram fences while the Host serves the browser roster. */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => (ctx.slots as unknown as {
    inject: (name: string, register: () => unknown) => () => void
  }).inject('conversation.chat.reasoning.body', () => ctx.slots.register({
    name: 'conversation.chat.reasoning.body',
    priority: 50,
  } as never, RebarTraceBody as never)), 'ui-rebar: reasoning body override')
  // The math model answers in LaTeX and Lean; its row typesets the result
  // instead of printing it as source. Every other tool keeps the generic row.
  for (const tool of MATH_TOOLS) {
    ctx.effect(() => (ctx.slots as unknown as {
      inject: (name: string, register: () => unknown) => () => void
    }).inject('tool.call.toolview', () => ctx.slots.register({
      name: 'tool.call.toolview', key: `${MATH_SERVER_PREFIX}${tool}`,
    } as never, MathToolView as never)), `ui-rebar: ${tool} row`)
  }
  for (const lang of ['diagram', 'mermaid']) {
    ctx.effect(() => (ctx.slots as unknown as {
      inject: (name: string, register: () => unknown) => () => void
    }).inject('conversation.chat.markdown.fence', () => ctx.slots.register({
      name: 'conversation.chat.markdown.fence', key: lang,
      id: `@deepseek-ai/dsh-client-ui-rebar/${lang}`,
    } as never, MermaidFence as never)), `ui-rebar: ${lang} fence`)
  }
  ctx.effect(() => (ctx.slots as unknown as {
    inject: (name: string, register: () => unknown) => () => void
  }).inject('conversation.input.left', () => ctx.slots.register({
    name: 'conversation.input.left',
    id: '@deepseek-ai/dsh-client-ui-rebar/gate',
    order: 5,
  } as never, GateChip as never)), 'ui-rebar: gate buttons')
  ctx.effect(() => (ctx.slots as unknown as {
    inject: (name: string, register: () => unknown) => () => void
  }).inject('conversation.input.left', () => ctx.slots.register({
    name: 'conversation.input.left',
    id: '@deepseek-ai/dsh-client-ui-rebar/autoweb',
    order: 10,
  } as never, AutoWebChip as never)), 'ui-rebar: auto-web switch')
  ctx.effect(() => (ctx.slots as unknown as {
    inject: (name: string, register: () => unknown) => () => void
  }).inject('conversation.input.left', () => ctx.slots.register({
    name: 'conversation.input.left',
    id: '@deepseek-ai/dsh-client-ui-rebar/tools',
    order: 20,
  } as never, RebarTools as never)), 'ui-rebar: tool picker')
  ctx.effect(() => (ctx.slots as unknown as {
    inject: (name: string, register: () => unknown) => () => void
  }).inject('conversation.input.left', () => ctx.slots.register({
    name: 'conversation.input.left',
    id: '@deepseek-ai/dsh-client-ui-rebar/records',
    order: 30,
  } as never, RebarRecords as never)), 'ui-rebar: records drawer')
}
