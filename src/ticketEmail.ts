// The "someone took a ticket" email: the brand ticket, flattened for mail clients.
// Tables and inline styles only, solid hex colours (no rgba or opacity: Outlook drops them).
import { config } from './config.js';
import { KIND_LABEL } from './contact.js';
import { esc } from './html.js';
import type { Host, Ticket } from './queue.js';

const CANVAS = '#FAF8F4';
const INK = '#3F000D';
const INK_2 = '#6B625A';
const LINE = '#E7E1D8';
const SANS = `Aileron,-apple-system,BlinkMacSystemFont,'Helvetica Neue',Helvetica,Arial,sans-serif`;
const MONO = `'SF Mono',ui-monospace,Menlo,Consolas,monospace`;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** `ink` laid over `paper` at `a`, as a solid colour. */
const mix = (paper: string, ink: string, a: number) => {
  const p = hex(paper),
    k = hex(ink);
  return `#${p
    .map((c, i) =>
      Math.round(c + (k[i] - c) * a)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'],
    v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};
const pad3 = (n: number) => String(n).padStart(3, '0');
const first = (name: string) => name.trim().split(/\s+/)[0];

export function newTicketEmail(
  host: Host,
  t: Ticket,
  n: { number: number; place: number; unsubscribe: string },
) {
  const paper = host.ticket_color ?? '#FF4D2E';
  const ink = host.ticket_ink ?? INK;
  const soft = mix(paper, ink, 0.8); // labels, secondary lines
  const band = mix(paper, ink, 0.12);
  const pill = mix(paper, ink, 0.18);
  const perf = mix(paper, ink, 0.6);

  const ahead = n.place - 1;
  const kind = KIND_LABEL[t.contact_kind];
  const contact = t.contact_kind === 'telegram' ? `@${t.contact}` : t.contact;
  const who = first(t.name);
  const dashboard = `${config.baseUrl}/dashboard`;
  const lineUrl = `${config.baseUrl}/${host.slug}`;
  const subject = `New ticket from ${who}`;

  const label = (s: string, align = 'left') =>
    `<div style="font-family:${SANS};font-size:11px;line-height:14px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:${soft};text-align:${align}">${esc(s)}</div>`;
  const display = (s: string, size: number, lh: number, align = 'left') =>
    `<div style="font-family:${SANS};font-size:${size}px;line-height:${lh}px;font-weight:600;letter-spacing:-0.022em;color:${ink};text-align:${align};word-break:break-word">${esc(s)}</div>`;
  const sub = (s: string, align = 'left') =>
    `<div style="font-family:${SANS};font-size:13px;line-height:17px;color:${soft};text-align:${align};padding-top:6px;word-break:break-word">${esc(s)}</div>`;
  const cell = (l: string, v: string) =>
    `<td valign="top" style="padding:0 4px">${label(l)}<div style="padding-top:4px">${display(v, 20, 24)}</div></td>`;
  const dot = (filled: boolean) =>
    `<td width="8" style="width:8px"><div style="width:5px;height:5px;border:1.5px solid ${ink};border-radius:8px;${filled ? `background:${ink};` : ''}font-size:0;line-height:0">&nbsp;</div></td>`;
  const notch = (side: 'left' | 'right') =>
    `<td width="14" style="width:14px;background:${CANVAS};border-radius:${side === 'left' ? '0 14px 14px 0' : '14px 0 0 14px'};font-size:0;line-height:0">&nbsp;</td>`;

  const ticket = `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate">
  <tr><td style="background:${paper};border-radius:20px 20px 0 0;padding:22px 24px 22px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td width="1" style="padding-right:8px;white-space:nowrap">${label('From')}</td>
      ${dot(false)}
      <td style="padding:0 6px"><div style="border-top:1.5px dashed ${ink};font-size:0;line-height:0">&nbsp;</div></td>
      ${dot(true)}
      <td width="1" style="padding-left:8px;white-space:nowrap">${label('To')}</td>
    </tr></table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px"><tr>
      <td width="38%" valign="top">${display(who, 40, 36)}${t.name.trim() !== who ? sub(t.name) : ''}</td>
      <td valign="top" align="center" style="padding:4px 6px 0">
        <div style="font-family:${MONO};font-size:12px;line-height:14px;color:${ink};white-space:nowrap">${ahead === 0 ? 'none ahead' : `${ahead} ahead`}</div>
        <div style="padding-top:8px"><span style="display:inline-block;background:${pill};color:${ink};border-radius:980px;padding:5px 10px;font-family:${SANS};font-size:12px;line-height:12px;font-weight:600;white-space:nowrap">${ahead === 0 ? 'Next up' : 'In line'}</span></div>
      </td>
      <td width="38%" valign="top">${display(first(host.name), 40, 36, 'right')}${host.name.trim() !== first(host.name) ? sub(host.name, 'right') : ''}</td>
    </tr></table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;background:${band};border-radius:12px"><tr><td style="padding:12px 12px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        ${cell('Place', ordinal(n.place))}${cell('Ahead', String(ahead))}${cell('Ticket', pad3(n.number))}
      </tr></table>
    </td></tr></table>

    <div style="padding-top:20px">${label('About')}</div>
    <div style="padding-top:4px;font-family:${SANS};font-size:17px;line-height:23px;font-weight:600;letter-spacing:-0.012em;color:${ink};word-break:break-word">${esc(t.topic)}</div>
    ${
      t.link
        ? `<div style="padding-top:16px">${label('Link')}</div>
    <div style="padding-top:4px;font-family:${MONO};font-size:13px;line-height:18px;word-break:break-all"><a href="${esc(t.link)}" style="color:${ink};text-decoration:underline">${esc(t.link.replace(/^https?:\/\//, ''))}</a></div>`
        : ''
    }
  </td></tr>

  <tr><td style="background:${paper};font-size:0;line-height:0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      ${notch('left')}
      <td height="28" style="height:28px;padding:0 8px" valign="middle"><div style="border-top:2px dotted ${perf};font-size:0;line-height:0">&nbsp;</div></td>
      ${notch('right')}
    </tr></table>
  </td></tr>

  <tr><td style="background:${paper};border-radius:0 0 20px 20px;padding:12px 24px 22px">
    ${label('Place')}
    <div style="padding-top:6px;font-family:${SANS};font-size:88px;line-height:72px;font-weight:600;letter-spacing:-0.04em;color:${ink};white-space:nowrap">${ordinal(n.place)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:18px;background:${band};border-radius:12px"><tr>
      <td valign="bottom" style="padding:12px 16px">
        ${label('Reach them on')}
        <div style="padding-top:4px">${display(kind, 24, 28)}</div>
      </td>
      <td valign="bottom" align="right" style="padding:12px 16px 14px;font-family:${MONO};font-size:13px;line-height:16px;color:${ink};word-break:break-all">${esc(contact)}</td>
    </tr></table>
  </td></tr>
</table>`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${CANVAS};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(t.topic)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${CANVAS}">
  <tr><td align="center" style="padding:40px 16px 48px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:440px">
      <tr><td style="padding:0 4px">
        <a href="${esc(config.baseUrl)}" style="text-decoration:none;color:${INK}"><img src="${esc(config.baseUrl)}/static/email/mark.png" width="22" height="22" alt="" style="display:inline-block;vertical-align:middle;border:0;width:22px;height:auto"><span style="display:inline-block;vertical-align:middle;padding-left:7px;font-family:${SANS};font-size:19px;line-height:22px;font-weight:600;letter-spacing:-0.035em;color:${INK}">Orderly</span></a>
      </td></tr>

      <tr><td style="padding:36px 4px 24px;font-family:${SANS};font-size:32px;line-height:36px;font-weight:600;letter-spacing:-0.026em;color:${INK}">New ticket from ${esc(who)}</td></tr>

      <tr><td>${ticket}</td></tr>

      <tr><td style="padding-top:24px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
          <td align="center" style="background:${INK};border-radius:8px">
            <a href="${esc(dashboard)}" style="display:block;padding:16px 24px;font-family:${SANS};font-size:17px;line-height:20px;color:${CANVAS};text-decoration:none">Open your line</a>
          </td>
        </tr></table>
      </td></tr>

      <tr><td style="padding:32px 4px 0">
        <div style="border-top:1px solid ${LINE};font-size:0;line-height:0">&nbsp;</div>
        <p style="margin:16px 0 0;font-family:${SANS};font-size:13px;line-height:19px;color:${INK_2}">You get this when someone takes a ticket at <a href="${esc(lineUrl)}" style="color:${INK_2};text-decoration:underline">${esc(lineUrl.replace(/^https?:\/\//, ''))}</a>. <a href="${esc(n.unsubscribe)}" style="color:${INK_2};text-decoration:underline">Unsubscribe</a>.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = [
    `New ticket from ${t.name}.`,
    '',
    `Place: ${ordinal(n.place)} (${ahead} ahead)`,
    `Ticket: ${pad3(n.number)}`,
    `About: ${t.topic}`,
    ...(t.link ? [`Link: ${t.link}`] : []),
    `Reach them on ${kind}: ${contact}`,
    '',
    `Open your line: ${dashboard}`,
    '',
    `Unsubscribe: ${n.unsubscribe}`,
  ].join('\n');

  return { subject, text, html };
}
