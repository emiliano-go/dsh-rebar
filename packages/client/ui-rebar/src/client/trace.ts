/**
 * REBAR trace payload: the fenced ```loom-trace JSON block the organ rides on
 * reasoning_content. The readable text above the fence stays for plain
 * OpenAI consumers; a native harness parses the structured block.
 */

/** One decision event: routing, abstention, repair proposal, gate verdict, replay outcome. */
export interface LoomTraceEvent {
  readonly step?: string
  readonly verdict?: string
  readonly text?: string
  readonly proposal?: string
  readonly reason?: string
  readonly detail?: string
  readonly note?: string
  readonly tool?: string
  readonly action?: string
  readonly [key: string]: unknown
}

/** One UI affordance the organ's gates understand. */
export interface LoomUiAffordance {
  readonly kind?: string
  readonly label?: string
  readonly send?: string
  readonly path?: string
  readonly detail?: string
  readonly [key: string]: unknown
}

/** Parsed REBAR trace: ordered events plus affordances. */
export interface LoomTrace {
  readonly events: readonly LoomTraceEvent[]
  readonly ui: readonly LoomUiAffordance[]
}

const FENCE = /```loom-trace[^\n]*\n([\s\S]*?)\n```/

/** Extract the REBAR trace payload from reasoning text; undefined when absent or unreadable. */
export function parseLoomTrace(raw: string | undefined): LoomTrace | undefined {
  if (raw === undefined || raw === '') return undefined
  const fence = raw.match(FENCE)
  if (fence === null || fence[1] === undefined) return undefined
  let value: unknown
  try {
    value = JSON.parse(fence[1])
  } catch {
    return undefined
  }
  if (typeof value !== 'object' || value === null) return undefined
  const record = value as Record<string, unknown>
  if (!Array.isArray(record.events) || record.events.length === 0) return undefined
  return {
    events: record.events as readonly LoomTraceEvent[],
    ui: Array.isArray(record.ui) ? (record.ui as readonly LoomUiAffordance[]) : [],
  }
}

/** Verdict tone class for one event. */
export function toneOf(event: LoomTraceEvent): 'ok' | 'stop' | 'wait' | 'info' {
  const verdict = String(event.verdict ?? '')
  if (/^(done|ok|answered|complete)/i.test(verdict)) return 'ok'
  if (/(abstain|rejected|error|conflict|declined)/i.test(verdict)) return 'stop'
  if (/(pending_confirm|proposed|no proposal|disabled|paused)/i.test(verdict)) return 'wait'
  return 'info'
}

/** One-line summary of an event for the flowchart node body. */
export function eventSummary(event: LoomTraceEvent): string {
  const verdict = String(event.verdict ?? '')
  const extra = String(event.proposal ?? event.text ?? event.reason ?? event.detail ?? event.note ?? '')
  if (extra === '') return verdict
  return `${verdict}${verdict === '' ? '' : ' - '}${extra}`.trim()
}
