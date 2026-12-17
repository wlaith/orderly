// Writes the new-ticket email to a file and opens it: npx tsx scripts/preview-email.ts
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config } from '../src/config.js';
import type { Host, Ticket } from '../src/queue.js';
import { newTicketEmail } from '../src/ticketEmail.js';

const host = {
  name: 'Laith Alwazani',
  slug: 'laith',
  ticket_color: null,
  ticket_ink: null,
} as Host;
const ticket = {
  name: 'Omar Haddad',
  topic: 'Quick question about the design review',
  link: 'https://example.com/doc',
  contact_kind: 'whatsapp',
  contact: '+44 7700 900123',
} as Ticket;

// The mark is served by the app; point at the file on disk so the preview works offline.
const mark = fileURLToPath(new URL('../public/email/mark.png', import.meta.url));
const html = newTicketEmail(host, ticket, {
  number: 12,
  place: 4,
  unsubscribe: `${config.baseUrl}/unsubscribe/preview`,
}).html.replace(`${config.baseUrl}/static/email/mark.png`, `file://${mark}`);

const file = '/tmp/orderly-email-preview.html';
writeFileSync(file, html);
execFileSync('open', [file]);
