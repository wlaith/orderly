import { useStore } from '../lib/store';

export function EmailAlerts() {
  const { host, setTicketEmails } = useStore();
  if (!host?.email) return null;
  const on = host.ticketEmails !== false;

  return (
    <section aria-labelledby="email-alerts" className="card mt-6 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 id="email-alerts" className="text-title-sm">
            Emails
          </h2>
          <p className="mt-1 text-body-sm text-secondary [overflow-wrap:anywhere]">
            Email {host.email} when someone joins your line.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="Email me when someone joins my line"
          onClick={() => setTicketEmails(!on)}
          className="group grid h-11 w-14 shrink-0 place-items-center"
        >
          <span
            className={`relative h-7 w-12 rounded-full transition-colors duration-200 ${on ? 'bg-strong' : 'bg-wash'}`}
            style={on ? undefined : { boxShadow: 'inset 0 0 0 1px rgb(var(--c-line))' }}
          >
            <span
              className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform duration-200 ${on ? 'translate-x-[22px]' : 'translate-x-0.5'}`}
            />
          </span>
        </button>
      </div>
    </section>
  );
}
