/**
 * REBAR decision-trace flowchart: the native replacement for thinking blocks.
 * The organ's reasoning channel carries the full decision pipeline as a
 * structured trace; this body renders it as a vertical flowchart with
 * verdict-colored nodes, and surfaces the organ's own affordances - gate
 * buttons that draft their command into the composer, and cited sources.
 * Non-REBAR reasoning keeps the official Markdown body untouched.
 */
import { memo, useMemo } from 'react'
import type { InputActions } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { PropsRenderFactories, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import { parseLoomTrace, parseTraceText, toneOf, type RebarTrace, type RebarTraceEvent, type RebarUiAffordance } from './trace.ts'
import css from './RebarTrace.module.css'

type ReasoningBodyProps = PropsRuntime<'conversation.chat.reasoning.body'>
  & PropsRenderFactories

export const RebarTraceBody = memo(function RebarTraceBody({
  rawText, text, running, renderFactorySlot, inputActions,
}: ReasoningBodyProps) {
  const trace = useMemo(() => parseLoomTrace(rawText) ?? parseTraceText(rawText), [rawText])
  if (trace === undefined) {
    // Not REBAR reasoning: keep the official thinking Markdown body.
    return renderFactorySlot('conversation.chat.reasoning.content', { text, running })
  }
  return <RebarTraceFlow trace={trace} inputActions={inputActions} />
})

function RebarTraceFlow({ trace, inputActions }: {
  trace: RebarTrace
  inputActions: InputActions | undefined
}) {
  const events = trace.events
  return (
    <div className={css.flow} data-rebar-trace>
      <div className={css.title}>Decision trace</div>
      <ol className={css.nodes}>
        {events.map((event, index) => (
          <FlowNode key={index} event={event} last={index === events.length - 1} />
        ))}
      </ol>
      {trace.ui.length > 0 && <Affordances ui={trace.ui} inputActions={inputActions} />}
    </div>
  )
}

function FlowNode({ event, last }: { event: RebarTraceEvent; last: boolean }) {
  const tone = toneOf(event)
  const step = String(event.step ?? '')
  const verdict = String(event.verdict ?? '')
  const body = String(event.proposal ?? event.text ?? event.detail ?? event.note ?? event.reason ?? '')
  const chips: Array<[string, string]> = []
  if (event.tool !== undefined) chips.push(['tool', String(event.tool)])
  if (event.action !== undefined) chips.push(['action', String(event.action)])
  if (event.reason !== undefined) chips.push(['reason', String(event.reason)])
  if (typeof event.ms === 'number') chips.push(['', `${event.ms}ms`])
  return (
    <li className={`${css.node} ${last ? css.last : ''}`}>
      <div className={css.rail}>
        <span className={`${css.dot} ${css[tone]}`} aria-hidden />
        {last ? undefined : <span className={css.line} aria-hidden />}
      </div>
      <div className={css.body}>
        <div className={css.stepRow}>
          <span className={css.step}>{step}</span>
          {verdict === '' ? undefined : <span className={`${css.verdict} ${css[tone]}`}>{verdict}</span>}
          {chips.map(([label, value], index) => (
            <span key={index} className={css.chip}>{label === '' ? value : `${label}: ${value}`}</span>
          ))}
        </div>
        {body === '' ? undefined : <div className={css.nodeBody}>{body}</div>}
      </div>
    </li>
  )
}

function Affordances({ ui, inputActions }: {
  ui: readonly RebarUiAffordance[]
  inputActions: InputActions | undefined
}) {
  const buttons = ui.filter(entry => entry.kind === 'button' && typeof entry.send === 'string')
  const cites = ui.filter(entry => entry.kind === 'cite')
  if (buttons.length === 0 && cites.length === 0) return undefined
  const press = (send: string): void => {
    inputActions?.setDraft(send)
    inputActions?.submit()
  }
  return (
    <div className={css.affordances}>
      {cites.length > 0 && (
        <div className={css.cites}>
          {cites.map((cite, index) => {
            const label = String(cite.label ?? cite.path ?? '')
            const path = String(cite.path ?? '')
            const external = /^https?:\/\//.test(path)
            return external
              ? <a key={index} className={css.cite} href={path} target="_blank" rel="noreferrer noopener">{label}</a>
              : <span key={index} className={css.cite} title={path}>{label}</span>
          })}
        </div>
      )}
      {buttons.length > 0 && (
        <div className={css.buttons}>
          {buttons.map((button, index) => (
            <button
              key={index}
              type="button"
              className={`${css.button} ${button.style === 'primary' ? css.primary : button.style === 'muted' ? css.muted : ''}`}
              disabled={inputActions === undefined}
              onClick={() => { press(String(button.send)) }}
            >
              {String(button.label ?? button.send ?? '')}
            </button>
          ))}
        </div>
      )}
      {buttons.length > 0 && inputActions === undefined ? <span className={css.hint}>The composer is not ready for button presses yet.</span> : undefined}
    </div>
  )
}
