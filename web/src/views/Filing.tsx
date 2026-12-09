// /filings/:id, the page the Embassy's bot links each post to: one filing,
// drawn as its parchment in the reader's browser. Cabinet and Solar filing
// text is public; a denied Bulletin Post remains undiscoverable.

import { useEffect, useState } from 'react';

import { destinationLabel, filingName, type FilingView as Filed } from '../../../shared/filing';
import { Consulting, Notice } from '../components/Notice';
import type { Navigate } from '../router';
import { Parchment } from '../scribe/Parchment';

type State = 'loading' | 'sealed' | 'unreachable' | Filed;

function where(filed: Filed): string {
  const { filing, stamp } = filed.parchment;
  const filedOn = new Date(filed.filedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const verdict = stamp ? ` · ${stamp.mark === 'denied' ? 'Denied' : 'Approved'} by High Command` : '';
  return `${destinationLabel(filing)} · Filed ${filedOn}${verdict}`;
}

export function FilingView({ id, navigate }: { id: number; navigate: Navigate }) {
  const [state, setState] = useState<State>('loading');

  useEffect(() => {
    let live = true;
    setState('loading');
    void (async () => {
      try {
        const res = await fetch(`/api/filings/${id}`, { headers: { Accept: 'application/json' } });
        const json = (res.headers.get('content-type') ?? '').includes('application/json');
        const next: State = res.status === 404 ? 'sealed' : res.ok && json ? ((await res.json()) as Filed) : 'unreachable';
        if (live) setState(next);
      } catch {
        if (live) setState('unreachable');
      }
    })();
    return () => {
      live = false;
    };
  }, [id]);

  return (
    <div className="filing-view">
      <button className="volume__back" type="button" onClick={() => navigate('/')}>
        Return to the Embassy
      </button>
      {state === 'loading' && <Consulting />}
      {state === 'sealed' && (
        <Notice
          kind="error"
          title={`No filing answers to Entry No. ${id}`}
          body="The entry may not exist, or a denied Bulletin Post may have been withdrawn."
        />
      )}
      {state === 'unreachable' && <Notice kind="error" title="The archive cannot be reached" body="Try again in a moment." />}
      {typeof state === 'object' && (
        <>
          <header className="filing-view__head">
            <h1>
              {filingName(state.parchment.filing)} · Entry No. {state.id}
            </h1>
            <p>{where(state)}</p>
          </header>
          <div className="filing-view__sheet">
            <Parchment request={state.parchment} />
          </div>
        </>
      )}
    </div>
  );
}
