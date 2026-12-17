import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { openDb } from '../src/db.js';
import { sign } from '../src/session.js';
import {
  hostIdFromUnsubscribeToken,
  setTicketEmails,
  unsubscribeToken,
  wantsTicketEmails,
} from '../src/unsubscribe.js';
import { newTicketEmail } from '../src/ticketEmail.js';
import type { Host, Ticket } from '../src/queue.js';

function setup() {
  const db = openDb(':memory:');
  const id = Number(
    db
      .prepare("insert into hosts (email, name, slug) values ('omar@example.com', 'Omar', 'omar')")
      .run().lastInsertRowid,
  );
  const server = createApp(db).listen(0);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const offAt = () =>
    (
      db.prepare('select ticket_emails_off_at as v from hosts where id = ?').get(id) as {
        v: string | null;
      }
    ).v;
  return { db, id, base, server, offAt };
}

test('tokens round-trip and reject tampering', () => {
  const token = unsubscribeToken(7);
  assert.equal(hostIdFromUnsubscribeToken(token), 7);
  const [, sig] = token.split('.');
  assert.equal(hostIdFromUnsubscribeToken(`8.${sig}`), null);
  assert.equal(hostIdFromUnsubscribeToken(`7.${sig.slice(0, -1)}A`), null);
  assert.equal(hostIdFromUnsubscribeToken('7'), null);
  assert.equal(hostIdFromUnsubscribeToken(''), null);
  // A session cookie for the same host is not an unsubscribe token.
  assert.equal(hostIdFromUnsubscribeToken(sign({ h: 7 }, 60)), null);
});

test('GET asks first and changes nothing; POST turns emails off', async () => {
  const { id, base, server, offAt } = setup();
  try {
    const token = unsubscribeToken(id);
    const page = await fetch(`${base}/unsubscribe/${token}`);
    assert.equal(page.status, 200);
    assert.equal(page.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(page.headers.get('cache-control'), 'no-store');
    assert.equal(offAt(), null);

    // RFC 8058 one-click: a bare POST with the fixed body and no cookies.
    const click = await fetch(`${base}/unsubscribe/${token}`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'List-Unsubscribe=One-Click',
    });
    assert.equal(click.status, 200);
    const first = offAt();
    assert.ok(first);

    const again = await fetch(`${base}/unsubscribe/${token}`, { method: 'POST' });
    assert.equal(again.status, 200);
    assert.equal(offAt(), first, 'repeating keeps the original time of objection');
  } finally {
    server.close();
  }
});

test('resume turns emails back on; bad tokens get a 404 and change nothing', async () => {
  const { id, base, server, offAt } = setup();
  try {
    const token = unsubscribeToken(id);
    await fetch(`${base}/unsubscribe/${token}`, { method: 'POST' });
    assert.ok(offAt());
    assert.equal(
      (await fetch(`${base}/unsubscribe/${token}/resume`, { method: 'POST' })).status,
      200,
    );
    assert.equal(offAt(), null);

    for (const bad of ['nope', `${id}.${'A'.repeat(43)}`, unsubscribeToken(id + 1)]) {
      assert.equal((await fetch(`${base}/unsubscribe/${bad}`)).status, 404);
      assert.equal((await fetch(`${base}/unsubscribe/${bad}`, { method: 'POST' })).status, 404);
    }
    assert.equal(offAt(), null);
  } finally {
    server.close();
  }
});

test('hosts without an email, or who opted out, are not mailed', () => {
  const db = openDb(':memory:');
  const id = Number(
    db.prepare("insert into hosts (email, name, slug) values ('a@b.co', 'A', 'a')").run()
      .lastInsertRowid,
  );
  const row = () => db.prepare('select * from hosts where id = ?').get(id) as Host;
  assert.equal(wantsTicketEmails(row()), true);
  setTicketEmails(db, id, false);
  assert.equal(wantsTicketEmails(row()), false);
  setTicketEmails(db, id, true);
  assert.equal(wantsTicketEmails(row()), true);
  assert.equal(wantsTicketEmails({ email: null, ticket_emails_off_at: null }), false);
});

test('the email carries the unsubscribe link in html and text', () => {
  const host = { name: 'Omar', slug: 'omar', ticket_color: null, ticket_ink: null } as Host;
  const ticket = {
    name: 'Sam',
    topic: 'Hello',
    link: null,
    contact_kind: 'email',
    contact: 's@x.co',
  } as Ticket;
  const url = 'https://orderly.test/unsubscribe/abc';
  const mail = newTicketEmail(host, ticket, { number: 1, place: 1, unsubscribe: url });
  assert.ok(mail.html.includes(`href="${url}"`));
  assert.ok(mail.text.includes(url));
});

test('the dashboard toggle needs a session and a boolean', async () => {
  const { id, base, server, offAt } = setup();
  try {
    const post = (body: unknown, cookie = '') =>
      fetch(`${base}/api/me/ticket-emails`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie },
        body: JSON.stringify(body),
      });
    assert.equal((await post({ on: false })).status, 401);
    const cookie = `session=${encodeURIComponent(sign({ h: id }, 60))}`;
    assert.equal((await post({ on: 'no' }, cookie)).status, 400);
    assert.equal((await post({ on: false }, cookie)).status, 200);
    assert.ok(offAt());
    const me = (await (await fetch(`${base}/api/me`, { headers: { cookie } })).json()) as {
      host: { ticketEmails: boolean; email: string };
    };
    assert.equal(me.host.ticketEmails, false);
    assert.equal(me.host.email, 'omar@example.com');
    assert.equal((await post({ on: true }, cookie)).status, 200);
    assert.equal(offAt(), null);

    // The host's address is never served on the public line.
    const pub = await (await fetch(`${base}/api/hosts/omar`)).text();
    assert.ok(!pub.includes('omar@example.com'));
  } finally {
    server.close();
  }
});
