import type { CSSProperties } from 'react';
import { Icon, CONTACT_ICON } from './Icon';
import { Menu } from './Menu';
import { safeHref, waitedText, type LineTicket } from '../lib/store';

const GRID =
  "grid grid-cols-[20px_minmax(0,1fr)_auto] gap-x-3 [grid-template-areas:'pick_person_waited'_'._about_about'_'._action_action'] " +
  "sm:grid-cols-[20px_minmax(0,1fr)_minmax(0,1.25fr)_96px_132px] sm:gap-x-4 sm:items-center sm:[grid-template-areas:'pick_person_about_waited_action']";
const BOX =
  'size-4 cursor-pointer rounded-xs accent-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

const pad = (n: number) => String(n).padStart(3, '0');
const bareLink = (l: string) => l.replace(/^https?:\/\//, '').replace(/\/$/, '');

export function QueueTable({
  tickets,
  now,
  startAt,
  onReach,
  onDone,
  selected,
  onToggle,
  onToggleAll,
  onCloseSelected,
  onClearSelection,
  rowProps,
}: {
  tickets: LineTicket[];
  now: number;
  startAt: number;
  onReach: (t: LineTicket) => void;
  onDone: (t: LineTicket) => void;
  selected: ReadonlySet<string>;
  onToggle: (t: LineTicket) => void;
  onToggleAll: () => void;
  onCloseSelected: () => void;
  onClearSelection: () => void;
  rowProps?: (t: LineTicket) => { className?: string; style?: CSSProperties; 'data-tid'?: string };
}) {
  if (tickets.length === 0) return null;
  const picked = tickets.filter((t) => selected.has(t.id)).length;
  const all = picked === tickets.length;
  return (
    <section aria-labelledby="queue-title" className="mt-12">
      <div className="mb-3 flex items-center gap-2">
        <h2 id="queue-title" className="text-[15px] font-semibold leading-6 text-ink">
          Also waiting
        </h2>
        <span
          className="inline-flex h-5 min-w-5 items-center justify-center rounded-xs bg-wash px-1.5 font-mono text-[12px] tabular-nums leading-none text-secondary"
          aria-label={`${tickets.length} ${tickets.length === 1 ? 'person' : 'people'}`}
        >
          {tickets.length}
        </span>
        {picked > 0 && (
          <div className="fade-in ml-auto flex items-center gap-4" role="status">
            <span className="text-[13px] leading-5 text-secondary">{picked} selected</span>
            <button
              type="button"
              onClick={onClearSelection}
              className="min-h-touch rounded-xs text-[14px] font-medium leading-6 text-secondary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={onCloseSelected}
              className="btn btn-secondary inline-flex min-h-touch items-center gap-2 px-4 text-[14px] font-medium leading-6 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Icon name="circleCheck" size={16} bare />
              Close {picked}
            </button>
          </div>
        )}
      </div>

      <div
        role="table"
        aria-labelledby="queue-title"
        aria-rowcount={tickets.length + 1}
        className="overflow-hidden rounded-md bg-surface shadow-[inset_0_0_0_1px_rgb(var(--c-line))]"
      >
        <div role="rowgroup" className="max-sm:sr-only">
          <div
            role="row"
            className={`${GRID} h-9 border-b border-line bg-canvas/60 px-5 text-[12px] font-medium leading-4 text-secondary`}
          >
            <span role="columnheader" className="[grid-area:pick]">
              <input
                type="checkbox"
                className={BOX}
                checked={all}
                ref={(el) => {
                  if (el) el.indeterminate = picked > 0 && !all;
                }}
                onChange={onToggleAll}
                aria-label="Select everyone in the queue"
              />
            </span>
            <span role="columnheader" className="[grid-area:person]">
              Person
            </span>
            <span role="columnheader" className="[grid-area:about]">
              About
            </span>
            <span role="columnheader" className="text-right [grid-area:waited]">
              Waited
            </span>
            <span role="columnheader" className="sr-only [grid-area:action]">
              Action
            </span>
          </div>
        </div>

        <div role="rowgroup" className="divide-y divide-line">
          {tickets.map((t, i) => {
            const { className = '', ...rest } = rowProps?.(t) ?? {};
            return (
              <QueueRow
                key={t.id}
                t={t}
                place={startAt + i}
                now={now}
                onReach={() => onReach(t)}
                onDone={() => onDone(t)}
                picked={selected.has(t.id)}
                onToggle={() => onToggle(t)}
                className={className}
                {...rest}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

function QueueRow({
  t,
  place,
  now,
  onReach,
  onDone,
  picked,
  onToggle,
  className,
  ...rest
}: {
  t: LineTicket;
  place: number;
  now: number;
  onReach: () => void;
  onDone: () => void;
  picked: boolean;
  onToggle: () => void;
  className: string;
  style?: CSSProperties;
  'data-tid'?: string;
}) {
  const reached = t.state === 'reached';
  const waited = waitedText(t.createdAt, now);
  return (
    <div
      role="row"
      aria-label={`${place} in line, ${t.name}`}
      className={`${GRID} gap-y-1.5 transition-colors duration-150 hover:bg-ink/[0.025] ${picked ? 'bg-ink/[0.03]' : ''} px-5 py-4 sm:min-h-[72px] sm:py-3 ${className}`}
      {...rest}
    >
      <span role="cell" className="pt-0.5 [grid-area:pick] sm:pt-0">
        <input
          type="checkbox"
          className={BOX}
          checked={picked}
          onChange={onToggle}
          aria-label={`Select ${t.name}`}
        />
      </span>

      <div role="cell" className="min-w-0 [grid-area:person]">
        <p className="truncate text-[14px] font-semibold leading-5 text-ink">{t.name}</p>
        <p className="mt-0.5 flex min-w-0 items-center gap-2 text-[13px] leading-5 text-secondary max-sm:hidden">
          <span className="shrink-0 font-mono text-[12px] tabular-nums">
            <span className="sr-only">Ticket number </span>No. {pad(t.number)}
          </span>
          {t.link && <TicketLink href={t.link} />}
        </p>
      </div>

      <p
        role="cell"
        title={t.topic}
        className="min-w-0 text-[14px] leading-6 text-ink [grid-area:about] max-sm:leading-5 sm:line-clamp-2 sm:[overflow-wrap:anywhere]"
      >
        {t.topic}
        <span className="mt-0.5 block font-mono text-[12px] leading-4 tabular-nums text-secondary sm:hidden">
          <span className="sr-only">Ticket number </span>No. {pad(t.number)}
        </span>
        {/* On mobile the person cell is one line, so the link moves under the topic; the contact app is named on the button */}
        {t.link && (
          <span className="mt-1 flex min-w-0 text-[13px] leading-5 sm:hidden">
            <TicketLink href={t.link} />
          </span>
        )}
      </p>

      <span
        role="cell"
        className="whitespace-nowrap text-right font-mono text-[13px] leading-5 tabular-nums text-secondary [grid-area:waited]"
      >
        <span className="sr-only">Waited </span>
        {waited}
      </span>

      <div
        role="cell"
        className="flex items-center justify-end gap-2 [grid-area:action] max-sm:-mb-2.5"
      >
        {reached && (
          <span className="inline-flex items-center gap-1.5 text-[14px] font-medium leading-6 text-secondary">
            <Icon name="check" size={16} bare className="text-success" />
            Reached
          </span>
        )}
        <Menu
          label={`Actions for ${t.name}`}
          items={[
            {
              label: reached ? `Reach again on ${t.contact.type}` : `Reach on ${t.contact.type}`,
              icon: CONTACT_ICON[t.contact.type],
              onSelect: onReach,
            },
            { label: 'Done', icon: 'circleCheck', onSelect: onDone },
          ]}
          trigger={({ ref, open, props }) => (
            <button
              ref={ref}
              type="button"
              {...props}
              className={`inline-grid size-11 place-items-center rounded-full text-secondary hover:bg-ink/[0.05] hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${open ? 'bg-ink/[0.05] text-ink' : ''}`}
            >
              <Icon name="dots" size={20} bare />
            </button>
          )}
        />
      </div>
    </div>
  );
}

function TicketLink({ href }: { href: string }) {
  const safe = safeHref(href);
  if (!safe) return <span className="min-w-0 truncate">{bareLink(href)}</span>;
  return (
    <a
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
      className="min-w-0 truncate text-link underline-offset-2 hover:underline"
    >
      {bareLink(href)}
    </a>
  );
}
