/**
 * Auto-web switch for the composer tool row, right of the access-mode and
 * plan chips: when it is on, a request that neither routing nor the decoder
 * could place leaves for the read-only web search instead of a dead-end
 * refusal. The chip owns no truth of its own - it submits the same
 * `autoweb on|off` line a typed command would, and the model persists the
 * setting, so the optimistic local echo only bridges the round trip.
 */
import { useCallback, useState } from 'react'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
// Type-only: pulls the ui-conversation SlotMap merge (the input.left seat and
// its SessionStandardProps share: `inputActions`).
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import css from './AutoWebChip.module.css'

/** Full props of the composer auto-web chip. */
export type AutoWebChipProps = PropsRuntime<'conversation.input.left'>

/** Last known state, so a reload shows the switch it left in place. */
const KEY = 'dsh.rebar.autoweb'

/** @returns the locally remembered switch state (off when unreadable). */
function readLocal(): boolean {
  try {
    return window.localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Toggle the last-resort web search from the composer.
 * @param props - the session's stable input actions.
 * @returns the switch chip.
 */
export function AutoWebChip({ inputActions }: AutoWebChipProps) {
  const [on, setOn] = useState(readLocal)
  const toggle = useCallback(() => {
    const next = !on
    setOn(next)
    try {
      window.localStorage.setItem(KEY, next ? '1' : '0')
    } catch {
      // storage refused: the optimistic echo still shows the intent
    }
    if (inputActions === undefined) return
    inputActions.setDraft(next ? 'autoweb on' : 'autoweb off')
    // the editor commits the draft discretely (synchronously), but a slow
    // publish would still make an immediate submit read the old value -
    // one microtask later the store is settled either way
    queueMicrotask(() => { inputActions.submit() })
  }, [inputActions, on])

  return (
    <button
      type="button"
      className={on ? `${css.chip} ${css.chipOn}` : css.chip}
      aria-pressed={on}
      aria-label={on
        ? 'Web on miss, current: on'
        : 'Web on miss, current: off'}
      title={on
        ? 'Web on miss: on - unmatched questions are looked up on the web as a last resort'
        : 'Web on miss: off - unmatched requests stay refusals'}
      onClick={toggle}
    >
      <span className={on ? `${css.dot} ${css.dotOn}` : css.dot} aria-hidden />
      Web
    </button>
  )
}
