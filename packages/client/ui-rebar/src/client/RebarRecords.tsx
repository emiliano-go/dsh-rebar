/**
 * What the model keeps, in one place.
 *
 * The model's memory is invisible otherwise: it answers "nothing yet" only
 * when asked, and a person cannot see their calendar, their spending or the
 * shopping list unless they ask question by question. This reads the model's
 * own record archive over loopback and draws it, grouped the same way the
 * tool picker groups the tools, so the two surfaces agree.
 *
 * Read-only on purpose. Every change goes through the model, which validates
 * it; a direct write here would be a second, unchecked way into the archive.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import { TOOL_GROUPS } from './tools'
import css from './RebarRecords.module.css'

/** Only loopback serves this; the socket the model binds is 127.0.0.1. */
const RECORDS_URL = 'http://127.0.0.1:8791/v1/rebar/records'

/** Tools whose money field is money going out, for the headline figure. */
const SPEND_TOOLS = ['expenses', 'invoices', 'subscriptions']

type Row = Record<string, unknown>

interface ToolData {
  fields: string[]
  actions: string[]
  count: number
  money: Record<string, number>
  records: Row[]
}

interface Payload {
  user: string
  total: number
  tools: Record<string, ToolData>
}

export type RebarRecordsProps = PropsRuntime<'conversation.input.left'>

const label = (row: Row): string => {
  for (const key of ['title', 'item', 'value', 'name', 'id']) {
    const v = row[key]
    if (typeof v === 'string' && v.trim() !== '') return v.trim()
    if (typeof v === 'number') return String(v)
  }
  return 'record'
}

const money = (n: number): string =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })

/** Tags a person can read at a glance; identity and markup are dropped. */
const tags = (row: Row, fields: string[]): Array<[string, string]> => {
  const out: Array<[string, string]> = []
  for (const key of fields) {
    if (key === 'title' || key === 'item') continue
    const v = row[key]
    if (v === undefined || v === null || v === '') continue
    if (typeof v === 'boolean') {
      out.push([key, v ? 'done' : 'open'])
      continue
    }
    if (typeof v === 'number') {
      out.push([key, String(v)])
      continue
    }
    if (typeof v === 'string') out.push([key, v])
  }
  return out
}

export function RebarRecords({ inputActions: _inputActions }: RebarRecordsProps) {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<Payload | null>(null)
  const [error, setError] = useState<string>('')
  const [busy, setBusy] = useState(false)
  const box = useRef<HTMLDivElement | null>(null)

  const load = useCallback(async (): Promise<void> => {
    setBusy(true)
    try {
      const res = await fetch(RECORDS_URL, { headers: { Accept: 'application/json' } })
      if (!res.ok) throw new Error(`the model answered ${res.status}`)
      setData((await res.json()) as Payload)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'could not reach the model')
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    if (open) void load()
  }, [open, load])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey) }
  }, [open])

  const spend = (payload: Payload | null): number => {
    if (payload === null) return 0
    let sum = 0
    for (const tool of SPEND_TOOLS) {
      const t = payload.tools[tool]
      if (t === undefined) continue
      for (const v of Object.values(t.money)) sum += v
    }
    return sum
  }

  /** One card per tool, ordered by the picker's groups then anything new. */
  const sections = (payload: Payload): Array<{ title: string; names: string[] }> => {
    const seen = new Set<string>()
    const out: Array<{ title: string; names: string[] }> = []
    for (const group of TOOL_GROUPS) {
      const names = group.tools
        .map((t) => t.name)
        .filter((n) => payload.tools[n] !== undefined)
      for (const n of names) seen.add(n)
      out.push({ title: group.title, names })
    }
    const rest = Object.keys(payload.tools).filter((n) => !seen.has(n)).sort()
    if (rest.length > 0) out.push({ title: 'Other', names: rest })
    return out.filter((s) => s.names.length > 0)
  }

  const sampleFor = (name: string): string => {
    for (const group of TOOL_GROUPS) {
      for (const tool of group.tools) if (tool.name === name) return tool.sample
    }
    return ''
  }

  return (
    <div className={css.wrap} ref={box}>
      <button
        type="button"
        className={open ? `${css.chip} ${css.chipOn}` : css.chip}
        aria-label={data === null ? 'Records' : `Records, ${data.total} saved`}
        aria-expanded={open}
        title="Everything the model keeps"
        onClick={() => { setOpen((v) => !v) }}
      >
        <span className={css.dot} aria-hidden="true" />
        Records
        {data !== null && data.total > 0 ? <span className={css.badge}>{data.total}</span> : null}
      </button>

      {open ? (
        <>
          <button
            type="button"
            className={css.scrim}
            aria-label="Close records"
            onClick={() => { setOpen(false) }}
          />
          <aside className={css.drawer} role="dialog" aria-label="What the model keeps">
            <header className={css.head}>
              <div>
                <p className={css.kicker}>
                  {data === null || data.user === 'default' ? 'kept for you' : `kept for ${data.user}`}
                </p>
                <h2 className={css.title}>What rebar remembers</h2>
              </div>
              <div className={css.headRight}>
                <div className={css.stat}>
                  <span className={css.statValue}>{data?.total ?? 0}</span>
                  <span className={css.statLabel}>records</span>
                </div>
                <div className={css.stat}>
                  <span className={css.statValue}>{money(spend(data))}</span>
                  <span className={css.statLabel}>tracked spend</span>
                </div>
              </div>
            </header>

            {error !== '' ? (
              <p className={css.error}>
                The model is not answering ({error}). Its service may be restarting.
              </p>
            ) : null}

            {busy && data === null ? <p className={css.empty}>Reading the archive…</p> : null}

            <div className={css.body}>
              {data !== null
                ? sections(data).map((section) => (
                  <section key={section.title} className={css.section}>
                    <p className={css.sectionTitle}>{section.title}</p>
                    {section.names.map((name) => {
                      const stat = data.tools[name]
                      if (stat === undefined) return null
                      const rows = [...stat.records].reverse().slice(0, 4)
                      const subtotal = Object.values(stat.money).reduce((a, b) => a + b, 0)
                      return (
                        <article key={name} className={css.card}>
                          <div className={css.cardHead}>
                            <h3 className={css.cardName}>{name}</h3>
                            <span className={css.count}>{stat.count}</span>
                            {subtotal > 0 ? (
                              <span className={css.subtotal}>{money(subtotal)}</span>
                            ) : null}
                          </div>
                          {rows.length === 0 ? (
                            <p className={css.cardEmpty}>
                              nothing yet — try <q>{sampleFor(name)}</q>
                            </p>
                          ) : (
                            <ul className={css.rows}>
                              {rows.map((row, i) => (
                                <li key={i} className={css.row}>
                                  <span className={css.rowLabel}>{label(row)}</span>
                                  <span className={css.rowTags}>
                                    {tags(row, stat.fields).slice(0, 3).map(([k, v]) => (
                                      <span key={k} className={css.tag}>
                                        <span className={css.tagKey}>{k}</span> {v}
                                      </span>
                                    ))}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                          {stat.count > rows.length ? (
                            <p className={css.more}>+{stat.count - rows.length} earlier</p>
                          ) : null}
                        </article>
                      )
                    })}
                  </section>
                ))
                : null}
            </div>

            <footer className={css.foot}>
              <button type="button" className={css.reload} onClick={() => { void load() }}>
                {busy ? 'refreshing…' : 'refresh'}
              </button>
              <span className={css.footNote}>read-only · changes go through the model</span>
            </footer>
          </aside>
        </>
      ) : null}
    </div>
  )
}
