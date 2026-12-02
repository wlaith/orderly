import type { CSSProperties } from 'react'
import { Icon, CONTACT_ICON } from './Icon'
import { safeHref, waitedText, type LineTicket } from '../lib/store'

const GRID =
  "grid grid-cols-[32px_minmax(0,1fr)_auto] gap-x-4 [grid-template-areas:'no_person_waited'_'._about_about'_'._action_action'] " +
  "sm:grid-cols-[40px_minmax(0,1fr)_minmax(0,1.25fr)_96px_132px] sm:items-center sm:[grid-template-areas:'no_person_about_waited_action']"

const pad = (n: number) => String(n).padStart(3, '0')
const bareLink = (l: string) => l.replace(/^https?:\/\//, '').replace(/\/$/, '')


export function QueueTable({ tickets, now, startAt, onReach, rowProps }: {
  tickets: LineTicket[]
  now: number
  startAt: number
  onReach: (t: LineTicket) => void
  rowProps?: (t: LineTicket) => { className?: string; style?: CSSProperties; 'data-tid'?: string }
}) {
  if (tickets.length === 0) return null
  return (
    <section aria-labelledby="queue-title" className="mt-12">
      <div className="mb-3 flex items-center gap-2">
        <h2 id="queue-title" className="text-[15px] font-semibold leading-6 text-ink">Also waiting</h2>
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-xs bg-wash px-1.5 font-mono text-[12px] tabular-nums leading-none text-secondary" aria-label={`${tickets.length} ${tickets.length === 1 ? 'person' : 'people'}`}>
          {tickets.length}
        </span>
      </div>

      <div role="table" aria-labelledby="queue-title" aria-rowcount={tickets.length + 1} className="overflow-hidden rounded-md bg-surface shadow-[inset_0_0_0_1px_rgb(var(--c-line))]">
        <div role="rowgroup" className="max-sm:sr-only">
          <div role="row" className={`${GRID} h-9 border-b border-line bg-canvas/60 px-5 text-[12px] font-medium leading-4 text-secondary`}>
            <span role="columnheader" className="[grid-area:no]">No.</span>
            <span role="columnheader" className="[grid-area:person]">Person</span>
            <span role="columnheader" className="[grid-area:about]">About</span>
            <span role="columnheader" className="text-right [grid-area:waited]">Waited</span>
            <span role="columnheader" className="sr-only [grid-area:action]">Action</span>
          </div>
        </div>

        <div role="rowgroup" className="divide-y divide-line">
          {tickets.map((t, i) => {
            const { className = '', ...rest } = rowProps?.(t) ?? {}
            return (
              <QueueRow key={t.id} t={t} place={startAt + i} now={now} onReach={() => onReach(t)} className={className} {...rest} />
            )
          })}
        </div>
      </div>
    </section>
  )
}

function QueueRow({ t, place, now, onReach, className, ...rest }: {
  t: LineTicket; place: number; now: number; onReach: () => void; className: string; style?: CSSProperties; 'data-tid'?: string
}) {
  const reached = t.state === 'reached'
  const waited = waitedText(t.createdAt, now)
  return (
    <div role="row" aria-label={`${place} in line, ${t.name}`} className={`${GRID} gap-y-1.5 transition-colors duration-150 hover:bg-ink/[0.025] px-5 py-4 sm:min-h-[72px] sm:py-3 ${className}`} {...rest}>
      <span role="cell" className="pt-px font-mono text-[13px] leading-5 tabular-nums text-secondary [grid-area:no] sm:pt-0">
        {pad(t.number)}
      </span>

      <div role="cell" className="min-w-0 [grid-area:person]">
        <p className="truncate text-[14px] font-semibold leading-5 text-ink">{t.name}</p>
        <p className="mt-0.5 flex min-w-0 items-center gap-2 text-[13px] leading-5 text-secondary max-sm:hidden">
          <ContactLabel t={t} />
          {t.link && <TicketLink href={t.link} />}
        </p>
      </div>

      <p role="cell" title={t.topic} className="min-w-0 text-[14px] leading-6 text-ink [grid-area:about] max-sm:leading-5 sm:line-clamp-2 sm:[overflow-wrap:anywhere]">
        {t.topic}
        {/* On mobile the person cell is one line, so the link moves under the topic; the contact app is named on the button */}
        {t.link && (
          <span className="mt-1 flex min-w-0 text-[13px] leading-5 sm:hidden">
            <TicketLink href={t.link} />
          </span>
        )}
      </p>

      <span role="cell" className="whitespace-nowrap text-right font-mono text-[13px] leading-5 tabular-nums text-secondary [grid-area:waited]">
        <span className="sr-only">Waited </span>{waited}
      </span>

      <div role="cell" className="flex [grid-area:action] sm:justify-end">
        <button
          type="button"
          onClick={onReach}
          className={`inline-flex rounded-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent min-h-touch items-center gap-1.5 whitespace-nowrap text-[14px] font-medium leading-6 underline-offset-4 hover:underline max-sm:-mb-2.5 ${reached ? 'text-secondary' : 'text-link'}`}
          aria-label={reached ? `Reach ${t.name} again on ${t.contact.type}` : `Reach ${t.name} on ${t.contact.type}`}
        >
          {reached ? (
            <><Icon name="check" size={16} bare className="text-success" />Reached</>
          ) : (
            <><Icon name={CONTACT_ICON[t.contact.type]} size={16} bare /><span>Reach<span className="sm:hidden"> on {t.contact.type}</span></span></>
          )}
        </button>
      </div>
    </div>
  )
}

function ContactLabel({ t }: { t: LineTicket }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1">
      <Icon name={CONTACT_ICON[t.contact.type]} size={13} bare />
      {t.contact.type}
    </span>
  )
}

function TicketLink({ href }: { href: string }) {
  const safe = safeHref(href)
  if (!safe) return <span className="min-w-0 truncate">{bareLink(href)}</span>
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate text-link underline-offset-2 hover:underline">
      {bareLink(href)}
    </a>
  )
}
