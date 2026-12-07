/**
 * The organ's shipped toolset, as the composer needs to show it.
 *
 * This mirrors `tool_system/tools_registry.json` - every tool the model can
 * route to, with the fields it keeps - but says it in the shape a person can
 * act on: one example request per tool, ready to be dropped into the editor.
 * A tool the reader cannot see is a capability they never reach for, which is
 * the whole point of putting this in the composer.
 */

/** One routable tool: what it is called and the phrase that reaches it. */
export interface RebarTool {
  /** Registry name, exactly as the organ spells it. */
  readonly name: string
  /** Fields the organ stores, in registry order. */
  readonly fields: readonly string[]
  /** A request that reaches this tool, written the way a person would. */
  readonly sample: string
}

/** A heading over a few related tools. */
export interface RebarToolGroup {
  /** What this handful has in common. */
  readonly title: string
  /** The tools under it. */
  readonly tools: readonly RebarTool[]
}

/** Every shipped tool, grouped the way the work actually clusters. */
export const TOOL_GROUPS: readonly RebarToolGroup[] = [
  {
    title: 'Money and time',
    tools: [
      {
        name: 'expenses',
        fields: ['item', 'amount', 'date'],
        sample: 'i spent 25 on lunch',
      },
      {
        name: 'subscriptions',
        fields: ['title', 'amount', 'renewal'],
        sample: 'netflix is 12 a month, renews the 5th',
      },
      {
        name: 'invoices',
        fields: ['title', 'amount', 'due', 'done'],
        sample: 'invoice Acme 400 due the 20th',
      },
      {
        name: 'travel',
        fields: ['title', 'city', 'date'],
        sample: 'flight to Lisbon on the 12th',
      },
      {
        name: 'meetings',
        fields: ['title', 'who', 'date', 'time', 'location'],
        sample: 'meeting with Ana on friday at 3',
      },
    ],
  },
  {
    title: 'Lists',
    tools: [
      {
        name: 'shopping',
        fields: ['item', 'qty', 'bought'],
        sample: 'add milk',
      },
      {
        name: 'inventory',
        fields: ['item', 'qty', 'location'],
        sample: '2 batteries in the drawer',
      },
      {
        name: 'books',
        fields: ['title', 'due', 'done'],
        sample: 'add Dune, due the 20th',
      },
      {
        name: 'meds',
        fields: ['title', 'time', 'done'],
        sample: 'took my amoxicillin at 8am',
      },
      {
        name: 'facts',
        fields: ['title', 'value', 'source'],
        sample: 'my wifi is net5',
      },
    ],
  },
  {
    title: 'People and work',
    tools: [
      {
        name: 'contacts',
        fields: ['title', 'birthday', 'city'],
        sample: "Ana's birthday is 4 march",
      },
      {
        name: 'crm',
        fields: ['title', 'contact', 'value'],
        sample: 'Ana at Acme, deal worth 5000',
      },
      {
        name: 'issues',
        fields: ['title', 'assignee', 'due', 'done'],
        sample: 'login bug, assign to Sam, due friday',
      },
      {
        name: 'jobs',
        fields: ['title', 'applied', 'done'],
        sample: 'applied to Stripe for backend',
      },
      {
        name: 'messages',
        fields: ['title', 'recipient', 'done'],
        sample: 'message Ana about the invoice',
      },
    ],
  },
]

/** How many tools the panel offers, for the chip's own label. */
export const TOOL_COUNT = TOOL_GROUPS.reduce(
  (n, group) => n + group.tools.length,
  0,
)
