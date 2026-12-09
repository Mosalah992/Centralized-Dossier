// Compatibility route for old clients. The Cabinet is public to read and no
// longer issues passphrase writs.

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export const onRequest: PagesFunction = ({ request }) => {
  if (request.method === 'GET' || request.method === 'DELETE') return json({ open: true });
  if (request.method === 'POST') return json({ error: 'The Cabinet is public; no word is needed.' }, 410);
  return json({ error: 'Method not permitted.' }, 405);
};
