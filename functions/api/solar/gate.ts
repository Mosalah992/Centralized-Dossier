// Compatibility route for old clients. The Solar is public to read and no
// longer issues passphrase writs.

import { solarJson } from '../../lib/solar';

export const onRequest: PagesFunction = ({ request }) => {
  if (request.method === 'GET' || request.method === 'DELETE') return solarJson({ open: true });
  if (request.method === 'POST') return solarJson({ error: 'The Solar is public; no word is needed.' }, 410);
  return solarJson({ error: 'Method not permitted.' }, 405);
};
