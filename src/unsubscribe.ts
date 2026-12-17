// Opting out of new-ticket emails (GDPR Art. 21). The link in each email is the only
// credential: no sign-in, no expiry, and no personal data in the URL beyond the host's row id.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { config } from './config.js';
import type { Db } from './db.js';
import type { Host } from './queue.js';

// The purpose prefix keeps these signatures apart from session cookies signed with the same secret.
const mac = (hostId: number) =>
  createHmac('sha256', config.sessionSecret).update(`unsubscribe:v1:${hostId}`).digest('base64url');

export const unsubscribeToken = (hostId: number) => `${hostId}.${mac(hostId)}`;

export const unsubscribeUrl = (hostId: number) =>
  `${config.baseUrl}/unsubscribe/${unsubscribeToken(hostId)}`;

export function hostIdFromUnsubscribeToken(token: string): number | null {
  const m = /^([1-9]\d{0,15})\.([\w-]{43})$/.exec(token);
  if (!m) return null;
  const id = Number(m[1]);
  const want = Buffer.from(mac(id));
  const got = Buffer.from(m[2]);
  return want.length === got.length && timingSafeEqual(want, got) ? id : null;
}

/** Off records when the host objected; turning back on clears it. Repeats keep the first time. */
export function setTicketEmails(db: Db, hostId: number, on: boolean) {
  db.prepare(
    on
      ? 'update hosts set ticket_emails_off_at = null where id = ?'
      : "update hosts set ticket_emails_off_at = coalesce(ticket_emails_off_at, datetime('now')) where id = ?",
  ).run(hostId);
}

export const wantsTicketEmails = (h: Pick<Host, 'email' | 'ticket_emails_off_at'>) =>
  Boolean(h.email) && !h.ticket_emails_off_at;
