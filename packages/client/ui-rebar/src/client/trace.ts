/**
 * REBAR trace payload: the fenced ```rebar-trace JSON block the model rides on
 * reasoning_content. The readable text above the fence stays for plain
 * OpenAI consumers; a native harness parses the structured block.
 */

/** One decision event: routing, abstention, repair proposal, gate verdict, replay outcome. */
export interface RebarTraceEvent {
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

/** One UI affordance the model's gates understand. */
export interface RebarUiAffordance {
  readonly kind?: string
  readonly label?: string
  readonly send?: string
  readonly path?: string
  readonly detail?: string
  readonly [key: string]: unknown
}

/** Parsed REBAR trace: ordered events plus affordances. */
export interface RebarTrace {
  readonly events: readonly RebarTraceEvent[]
  readonly ui: readonly RebarUiAffordance[]
}

const FENCE = /```rebar-trace[^\n]*\n([\s\S]*?)\n```/
const FENCE_BLOCK = /```rebar-trace[^\n]*\n[\s\S]*?\n```/g

/**
 * The model's own reasoning: the readable text around the trace fence.
 *
 * A trace turn writes its summary above the payload, and the flowchart used to
 * replace the whole channel, so that text never reached the screen. It is
 * Markdown the harness renders, which is what typesets the TeX a math turn
 * writes while it works.
 */
export function readableReasoning(raw: string | undefined): string {
  if (raw === undefined) return ''
  return raw.replace(FENCE_BLOCK, '').trim()
}

/** Extract the REBAR trace payload from reasoning text; undefined when absent or unreadable. */
export function parseLoomTrace(raw: string | undefined): RebarTrace | undefined {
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
    events: record.events as readonly RebarTraceEvent[],
    ui: Array.isArray(record.ui) ? (record.ui as readonly RebarUiAffordance[]) : [],
  }
}

/** Verdict tone class for one event. */
export function toneOf(event: RebarTraceEvent): 'ok' | 'stop' | 'wait' | 'info' {
  const verdict = String(event.verdict ?? '')
  if (/^(done|ok|answered|complete)/i.test(verdict)) return 'ok'
  if (/(abstain|rejected|error|conflict|declined)/i.test(verdict)) return 'stop'
  if (/(pending_confirm|proposed|no proposal|disabled|paused)/i.test(verdict)) return 'wait'
  return 'info'
}

/** One-line summary of an event for the flowchart node body. */
export function eventSummary(event: RebarTraceEvent): string {
  const verdict = String(event.verdict ?? '')
  const extra = String(event.proposal ?? event.text ?? event.reason ?? event.detail ?? event.note ?? '')
  if (extra === '') return verdict
  return `${verdict}${verdict === '' ? '' : ' - '}${extra}`.trim()
}

const HEADING = 'How I decided your last message:'
const NUMBERED = /^\s*(\d+)\.\s+([a-z][a-z-]*)(?::\s*(.*))?$/

/**
 * Fallback trace parser for the readable reasoning text the model writes above
 * the fence. Used when the ```rebar-trace block is absent or unreadable, so a
 * REBAR turn always renders the flowchart instead of the plain thinking box.
 * Returns undefined for reasoning that is not a REBAR decision summary.
 */
export function parseTraceText(raw: string | undefined): RebarTrace | undefined {
  if (raw === undefined || !raw.includes(HEADING)) return undefined
  const events: RebarTraceEvent[] = []
  for (const line of raw.split(/\r?\n/)) {
    const m = NUMBERED.exec(line)
    if (m === null) continue
    const step = m[2] ?? '?'
    const rest = (m[3] ?? '').trim()
    if (step === 'you') {
      events.push({ step, text: rest.replace(/^"|"$/g, '') })
      continue
    }
    // format_trace writes: "verdict - tool shopping - reason no_match -
    // - detail line - (note) - 34ms"; the proposal rides a quoted string.
    const bits = rest.split(' - ')
    const record: Record<string, unknown> = { step, verdict: bits[0]?.trim() ?? '' }
    for (const bit of bits.slice(1)) {
      const timing = /^(\d+)ms$/.exec(bit)
      const kv = /^([a-z]+):?\s+(.+)$/.exec(bit)
      const quoted = /^"([^"]*)"$/.exec(bit)
      const detail = /^-\s+(.*)$/.exec(bit)
      const note = /^\((.*)\)$/.exec(bit)
      if (timing !== null) record['ms'] = Number(timing[1])
      else if (quoted !== null && record['proposal'] === undefined) record['proposal'] = quoted[1]
      else if (detail !== null) record['detail'] = detail[1]
      else if (note !== null) record['note'] = note[1]
      else if (kv !== null && ['tool', 'action', 'reason'].includes(kv[1]!)) record[kv[1]!] = kv[2]!
    }
    events.push(record as RebarTraceEvent)
  }
  return events.length === 0 ? undefined : { events, ui: [] }
}
