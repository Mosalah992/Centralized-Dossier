// GET /api/filings/:id: one filing's fields, for the reader's browser to draw
// as its parchment (web/src/views/Filing.tsx, the page the bot's posts link
// to). Nothing is drawn here: the drawing is the browser's.
//
// Cabinet and Solar filing text is public by link. Discord handles and user
// ids are not part of this view. A denied board post remains undiscoverable.

import { destinationOf, type FilingView } from '../../../shared/filing';
import { parchmentOf } from '../../lib/scribe';
import type { ScribeEnv } from '../../lib/scribe-env';
import { d1FilingStore } from '../../lib/scribe-d1';

type Env = ScribeEnv;

const PUBLIC = { 'cache-control': 'no-store' };

const refuse = (status: number, error: string) =>
  Response.json({ error }, { status, headers: { 'content-type': 'application/json; charset=utf-8', ...PUBLIC } });

export const onRequestGet: PagesFunction<Env> = async ({ env, params }) => {
  if (!env.REPORTS) return refuse(503, 'The Scribe Table is not yet consecrated.');
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) return refuse(404, 'No filing is entered under that number.');

  const found = await d1FilingStore(env.REPORTS).get(id);
  if (!found) return refuse(404, 'No filing is entered under that number.');

  const to = destinationOf(found.filing).kind;
  const shown = to === 'board' && found.stamp?.mark !== 'denied';
  if (to === 'board' && !shown) return refuse(404, 'No filing is entered under that number.');

  const view: FilingView = { id, destination: to, filedAt: found.filedAt, parchment: parchmentOf(found) };
  return Response.json(view, {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...PUBLIC,
    },
  });
};
