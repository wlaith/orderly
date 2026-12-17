import { html } from '../html.js';
import { icon, page } from './layout.js';

type State = 'confirm' | 'off' | 'on' | 'invalid';

/** `action` is the unsubscribe URL; the pages post back to it. */
export function unsubscribePage(state: State, action = ''): string {
  const copy = {
    confirm: {
      title: 'Stop emails when people join your line?',
      body: 'You will still see everyone in your line on your dashboard. You can turn the emails back on at any time.',
    },
    off: {
      title: 'Emails turned off',
      body: 'You will no longer get an email when someone joins your line.',
    },
    on: {
      title: 'Emails turned back on',
      body: 'You will get an email when someone joins your line.',
    },
    invalid: {
      title: 'This link is not valid',
      body: 'You can turn these emails off from your dashboard.',
    },
  }[state];

  return page(
    { title: `${copy.title}, Orderly`, width: 760, description: copy.body },
    html` <main class="container">
      <div class="page-narrow stack" style="margin-top:32px">
        <div>
          <h1 class="poster">${copy.title}</h1>
          <p class="muted mt-2">${copy.body}</p>
        </div>
        ${
          state === 'confirm' &&
          html`<form method="post" action="${action}">
            <button class="btn btn-lg btn-primary btn-block" type="submit">
              ${icon('email')}Stop these emails
            </button>
          </form>`
        }
        ${
          state === 'off' &&
          html`<form method="post" action="${action}/resume">
            <button class="btn btn-lg btn-quiet btn-block" type="submit">Turn them back on</button>
          </form>`
        }
        ${
          state === 'on' &&
          html`<form method="post" action="${action}">
            <button class="btn btn-lg btn-quiet btn-block" type="submit">Stop these emails</button>
          </form>`
        }
        ${
          (state === 'invalid' || state === 'on' || state === 'off') &&
          html`<p class="small center">
            <a class="btn btn-ghost" href="/dashboard">Open your dashboard</a>
          </p>`
        }
      </div>
    </main>`,
  );
}
