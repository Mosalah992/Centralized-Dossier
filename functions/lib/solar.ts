// Public read response policy and the shared same-site check used by Scribe
// writes. Solar reads are public; Solar mutations are retired.

export interface SolarEnv {}

/** Every Solar response is uncached; it is public and not personalized. */
export function solarJson(body: unknown, status = 200, extra: HeadersInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extra,
    },
  });
}

/**
 * Whether a request came from another site. The browser says so itself in
 * Sec-Fetch-Site, which survives the development proxy (whose rewritten Host
 * would make an Origin comparison fail there); without it, Origin is compared.
 */
export function isForeign(request: Request): boolean {
  const site = request.headers.get('Sec-Fetch-Site');
  if (site) return site !== 'same-origin';
  const origin = request.headers.get('Origin');
  return Boolean(origin) && origin !== new URL(request.url).origin;
}
