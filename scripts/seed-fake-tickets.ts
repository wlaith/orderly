// Dev only: fills a host's line with fake tickets to try the dashboard.
// Usage: npx tsx scripts/seed-fake-tickets.ts <slug> [count]
import { config } from '../src/config.js';
import { openDb } from '../src/db.js';
import { hostBySlug, takeTicket } from '../src/queue.js';
import type { Kind } from '../src/contact.js';

if (config.production) throw new Error('Refusing to seed fake tickets in production.');
const [slug, countArg] = process.argv.slice(2);
if (!slug) throw new Error('Usage: npx tsx scripts/seed-fake-tickets.ts <slug> [count]');

const db = openDb(config.dbPath);
const host = hostBySlug(db, slug);
if (!host) throw new Error(`No host with slug "${slug}".`);

const PEOPLE: { name: string; topic: string; kind: Kind; contact: string; link?: string }[] = [
  {
    name: 'Lina Haddad',
    topic: 'Review my CV before Friday',
    kind: 'whatsapp',
    contact: '+962791234512',
  },
  {
    name: 'Omar Nasser',
    topic: 'Intro to product management',
    kind: 'telegram',
    contact: 'omarnasser',
  },
  {
    name: 'Sara Khalil',
    topic: 'Feedback on my portfolio site',
    kind: 'email',
    contact: 'sara.khalil@example.com',
    link: 'https://sarakhalil.design',
  },
  {
    name: 'Yousef Barakat',
    topic: 'Should I take the startup offer?',
    kind: 'signal',
    contact: '+962777654321',
  },
  {
    name: 'Maya Tanous',
    topic: 'Mock interview for a data role',
    kind: 'phone',
    contact: '+962795550188',
  },
  {
    name: 'Khaled Mansour',
    topic: 'How to price freelance work',
    kind: 'whatsapp',
    contact: '+962788880123',
  },
  {
    name: 'Noor Zayed',
    topic: 'Pitch deck review',
    kind: 'email',
    contact: 'noor@example.com',
    link: 'https://example.com/deck',
  },
  {
    name: 'Tariq Salem',
    topic: 'Moving from design to engineering',
    kind: 'telegram',
    contact: 'tariq_s',
  },
  {
    name: 'Hala Qasem',
    topic: 'Quick question about visas',
    kind: 'whatsapp',
    contact: '+962790001122',
  },
  {
    name: 'Rami Odeh',
    topic: 'Advice on a first hire',
    kind: 'email',
    contact: 'rami.odeh@example.com',
  },
  {
    name: 'Dana Shami',
    topic: 'Introductions in the Gulf market',
    kind: 'signal',
    contact: '+962772223344',
  },
  { name: 'Faris Jaber', topic: 'Career change at 35', kind: 'phone', contact: '+962796667788' },
];

const count = Math.min(Number(countArg) || 10, PEOPLE.length);
for (const [i, p] of PEOPLE.slice(0, count).entries()) {
  takeTicket(db, host.id, {
    name: p.name,
    topic: p.topic,
    link: p.link ?? null,
    kind: p.kind,
    contact: p.contact,
  });
  // Stagger waiting times so the oldest tickets have waited longest.
  db.prepare(
    "update tickets set created_at = datetime('now', ?) where id = last_insert_rowid()",
  ).run(`-${(count - i) * 7} minutes`);
}
console.log(`Added ${count} fake tickets to "${slug}".`);
