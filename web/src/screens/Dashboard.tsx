import { Icon, IconTile, CONTACT_ICON } from '../components/Icon';

import { useEffect, useRef, useState } from 'react';
import { AccountMenu, AppHeader } from '../components/AppHeader';
import { TicketShell } from '../components/TicketShell';
import { QueueTable } from '../components/QueueTable';

import { CopyButton, ShareButton } from '../components/CopyButton';

import { StatusLine } from '../components/StatusLine';
import { EmailAlerts } from '../components/EmailAlerts';
import { TicketColors } from '../components/TicketColors';
import { LINK_HOST } from '../lib/slug';
import { withViewTransition, haptic } from '../lib/motion';
import {
  firstName,
  maskContact,
  safeHref,
  useStore,
  waitedText,
  type LineTicket,
} from '../lib/store';

export function Dashboard({
  justCreated,
  onViewPage,
  onSignOut,
}: {
  justCreated: boolean;
  onViewPage: () => void;
  onSignOut: () => void;
}) {
  const { host, line, tickets, dispatch, now } = useStore();
  const [pendingDone, setPendingDone] = useState<{
    ids: string[];
    label: string;
    until: number;
  } | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [shareNote, setShareNote] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  if (!host) return null;
  const url = `${window.location.origin}/${host.slug}`;

  const closing = new Set(pendingDone?.ids);
  const visible = line.filter((t) => !closing.has(t.id));
  const waiting = visible.length;
  const queue = visible.slice(1);
  const picked = new Set(queue.filter((t) => selected.has(t.id)).map((t) => t.id));

  // Closes tickets from anywhere in the line, one or many, behind a single undo.
  const closeTickets = (ts: LineTicket[]) => {
    if (ts.length === 0) return;
    for (const t of ts) {
      const el = document.querySelector<HTMLElement>(`[data-tid="${t.id}"]`);
      if (el) el.style.viewTransitionName = 'tk-leaving';
    }
    haptic(14);
    const ids = ts.map((t) => t.id);
    withViewTransition(
      () => {
        if (pendingDone) dispatch({ type: 'doneMany', ids: pendingDone.ids });
        window.clearTimeout(timer.current);
        setSelected(new Set());
        setPendingDone({
          ids,
          label: ts.length === 1 ? `${firstName(ts[0].name)}'s ticket` : `${ts.length} tickets`,
          until: Date.now() + 5000,
        });
        timer.current = window.setTimeout(() => {
          dispatch({ type: 'doneMany', ids });
          setPendingDone(null);
        }, 5000);
      },
      { kind: 'line' },
    );
  };
  const undo = () => {
    window.clearTimeout(timer.current);
    withViewTransition(() => setPendingDone(null), { kind: 'line' });
  };
  const toggle = (t: LineTicket) =>
    setSelected((s) => {
      const n = new Set(s);
      if (!n.delete(t.id)) n.add(t.id);
      return n;
    });
  const toggleAll = () =>
    setSelected(picked.size === queue.length ? new Set() : new Set(queue.map((t) => t.id)));

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <AppHeader
        scope={host.name}
        right={
          <AccountMenu
            name={host.name}
            email={host.email}
            link={url}
            onViewPage={onViewPage}
            onSignOut={onSignOut}
          />
        }
      />

      <main id="main" className="container-page flex-1 py-10 sm:py-14">
        <div>
          <div className="flex flex-col gap-0 lg:flex-row lg:gap-6 lg:items-baseline lg:justify-between">
            <h1 className="text-poster text-ink" aria-live="polite">
              {waiting === 0
                ? 'No one waiting'
                : `${waiting} ${waiting === 1 ? 'person' : 'people'} waiting`}
            </h1>

            {/* Link */}
            <section
              aria-label="Your link"
              className="card link-bar -mt-1 min-w-0 !p-0 lg:mt-0 lg:!p-2 lg:!pl-5 lg:shrink-0"
            >
              <div className="flex items-center gap-0 py-2">
                <p className="min-w-0 [overflow-wrap:anywhere] text-[19px] font-medium leading-none tracking-[-0.2px]">
                  <span className="text-secondary">{LINK_HOST}</span>
                  {host.slug}
                </p>
                <CopyButton text={url} iconOnly />
              </div>
            </section>
          </div>
          <div className="mt-3 min-h-[20px] text-body-sm">
            {shareNote ? (
              <StatusLine tone="success">
                Link copied. Paste it wherever people usually message you.
              </StatusLine>
            ) : justCreated && tickets.length === 0 ? (
              <StatusLine tone="success">
                Your link is ready. Share it, and new tickets show up here.
              </StatusLine>
            ) : null}
          </div>

          {/* Undo bar sits where the closed ticket was */}
          {pendingDone && (
            <UndoBar label={pendingDone.label} until={pendingDone.until} onUndo={undo} />
          )}

          {/* Line */}
          {waiting === 0 && !pendingDone ? (
            <EmptyLine
              url={url}
              slug={host.slug}
              onShared={() => setShareNote(true)}
              hostFirst={firstName(host.name)}
            />
          ) : (
            <>
              {visible[0] && (
                <div className="mt-6">
                  <NextUp
                    key={visible[0].id}
                    t={visible[0]}
                    now={now}
                    onReach={() => dispatch({ type: 'set', id: visible[0].id, state: 'reached' })}
                    onDone={() => closeTickets([visible[0]])}
                  />
                </div>
              )}
              <QueueTable
                tickets={queue}
                now={now}
                startAt={2}
                onReach={(t) => dispatch({ type: 'set', id: t.id, state: 'reached' })}
                onDone={(t) => closeTickets([t])}
                selected={picked}
                onToggle={toggle}
                onToggleAll={toggleAll}
                onCloseSelected={() => closeTickets(queue.filter((t) => picked.has(t.id)))}
                onClearSelection={() => setSelected(new Set())}
                rowProps={(t) => ({
                  className: fresh(t) ? 'row-in' : '',
                  'data-tid': t.id,
                  style: { viewTransitionName: vt(t.id) },
                })}
              />
            </>
          )}

          <TicketColors />
          <EmailAlerts />
        </div>
      </main>
    </div>
  );
}

const vt = (id: string) => `tk-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
const seenAt = new Map<string, number>();
const fresh = (t: LineTicket) => {
  if (!seenAt.has(t.id)) seenAt.set(t.id, Date.now());
  return Date.now() - seenAt.get(t.id)! < 700;
};

function NextUp({
  t,
  now,
  onReach,
  onDone,
}: {
  t: LineTicket;
  now: number;
  onReach: () => void;
  onDone: () => void;
}) {
  const reached = t.state === 'reached';
  const [note, setNote] = useState(false);
  return (
    <div
      className={fresh(t) ? 'row-in' : ''}
      data-tid={t.id}
      style={{ viewTransitionName: vt(t.id) }}
    >
      <TicketShell
        label={`Next up, ticket ${String(t.number).padStart(3, '0')}`}
        top={
          <>
            <div className="t-label flex items-center justify-between opacity-90">
              <span>Next, No. {String(t.number).padStart(3, '0')}</span>
              <span className="tabular-nums">Waited {waitedText(t.createdAt, now)}</span>
            </div>
            <p className="display mt-4 text-[30px] leading-[1] [text-wrap:balance]">{t.topic}</p>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm opacity-85">
              <span className="font-semibold">{t.name}</span>
              {t.link &&
                (safeHref(t.link) ? (
                  <a
                    href={safeHref(t.link)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:no-underline"
                  >
                    {t.link.replace(/^https?:\/\//, '')}
                  </a>
                ) : (
                  <span>{t.link}</span>
                ))}
              <span>
                {t.contact.type} {maskContact(t.contact.type, t.contact.value)}
              </span>
            </p>
          </>
        }
        stub={
          <>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onReach();
                  setNote(true);
                }}
                className="tk-btn tk-btn-solid"
              >
                <Icon name={CONTACT_ICON[t.contact.type]} size={18} bare />
                {reached ? `Reach again on ${t.contact.type}` : `Reach on ${t.contact.type}`}
              </button>
              <button type="button" onClick={onDone} className="tk-btn tk-btn-ghost">
                <Icon name="circleCheck" size={18} bare />
                Done
              </button>
              {reached && (
                <span className="pop ml-1 inline-flex items-center gap-1.5 rounded-full bg-[var(--t-pill)] px-3 py-1 text-[13px] font-medium">
                  <Icon name="check" size={13} bare />
                  Reached{' '}
                  {waitedText(t.reachedAt ?? now, now) === 'just now'
                    ? 'just now'
                    : `${waitedText(t.reachedAt ?? now, now)} ago`}
                </span>
              )}
            </div>
            {note && (
              <p className="fade-in mt-3 text-[13px] opacity-85" role="status">
                {t.contact.type} opens with {firstName(t.name)}'s{' '}
                {t.contact.type === 'Email' ? 'address' : 'number'} and a short hello.{' '}
                {firstName(t.name)}'s ticket now says you're reaching out.
              </p>
            )}
          </>
        }
        stubPadding="px-6 pt-5 pb-5"
      />
    </div>
  );
}

function UndoBar({ label, until, onUndo }: { label: string; until: number; onUndo: () => void }) {
  const [left, setLeft] = useState(Math.ceil((until - Date.now()) / 1000));
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000))), 250);
    return () => clearInterval(t);
  }, [until]);
  return (
    <div
      style={{ viewTransitionName: 'undo-bar' }}
      className="undo-toast row-in mt-6 flex items-center justify-between gap-3 rounded-[var(--r-card)] bg-strong px-5 py-3 text-on-strong"
      role="status"
    >
      <p className="text-[15px]">Closed {label}.</p>
      <button
        type="button"
        onClick={onUndo}
        className="undo-btn inline-flex min-h-touch items-center gap-2 rounded-[var(--r-btn)] bg-accent px-4 text-[15px] font-medium text-on-accent hover:bg-accent-deep"
      >
        <Icon name="undo" size={16} bare />
        Undo
        <span className="tabular-nums opacity-70">{left}</span>
      </button>
    </div>
  );
}

function EmptyLine({
  url,
  slug,
  hostFirst,
  onShared,
}: {
  url: string;
  slug: string;
  hostFirst: string;
  onShared: () => void;
}) {
  return (
    <div className="panel fade-in mt-8 flex flex-col items-center px-6 py-12 text-center">
      <span className="mb-5">
        <IconTile name="people" size={56} />
      </span>
      <p className="display text-[44px] leading-none">No one in line</p>
      <p className="mt-3 max-w-[380px] text-[16px] text-secondary [text-wrap:balance]">
        Share your link where people usually message you. Tickets show up here, oldest first.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <CopyButton text={url} variant="primary" label={`Copy ${LINK_HOST}${slug}`} />
        <ShareButton url={url} title={`Get in ${hostFirst}'s line`} onFallback={onShared} />
      </div>
    </div>
  );
}
