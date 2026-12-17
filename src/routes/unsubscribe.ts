import { Router, type Response } from 'express';
import type { Db } from '../db.js';
import { hostById } from '../queue.js';
import { hostIdFromUnsubscribeToken, setTicketEmails } from '../unsubscribe.js';
import { unsubscribePage } from '../views/unsubscribe.js';

// The signed token in the path is the only credential, so these routes never read cookies
// and a cross-site POST has nothing to forge. GET changes nothing: mail scanners and link
// previews fetch links, and must not opt anyone out.
export function unsubscribeRoutes(db: Db): Router {
  const r = Router();

  r.use('/unsubscribe', (_req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
    next();
  });

  const resolve = (token: string, res: Response): number | null => {
    const id = hostIdFromUnsubscribeToken(token);
    if (id && hostById(db, id)) return id;
    res.status(404).type('html').send(unsubscribePage('invalid'));
    return null;
  };
  const action = (token: string) => `/unsubscribe/${token}`;

  r.get('/unsubscribe/:token', (req, res) => {
    if (resolve(req.params.token, res) === null) return;
    res.type('html').send(unsubscribePage('confirm', action(req.params.token)));
  });

  // Also the RFC 8058 one-click target: mail clients POST "List-Unsubscribe=One-Click" here.
  r.post('/unsubscribe/:token', (req, res) => {
    const id = resolve(req.params.token, res);
    if (id === null) return;
    setTicketEmails(db, id, false);
    res.type('html').send(unsubscribePage('off', action(req.params.token)));
  });

  r.post('/unsubscribe/:token/resume', (req, res) => {
    const id = resolve(req.params.token, res);
    if (id === null) return;
    setTicketEmails(db, id, true);
    res.type('html').send(unsubscribePage('on', action(req.params.token)));
  });

  return r;
}
