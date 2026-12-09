import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { reportsJson } from '../functions/lib/reports';
import { isReportId } from '../shared/reports';

const isPublicUncached = (response: Response) => {
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(response.headers.get('vary')).toBeNull();
};

describe('Reports responses', () => {
  it('are public and uncached at every status', () => {
    for (const status of [200, 401, 404, 503]) isPublicUncached(reportsJson({}, status));
  });

  it('accept Discord ids and the Scribe\'s ids, and nothing else', () => {
    for (const id of ['1234567890123456789', '123', 'scribe-1', 'scribe-41', 'scribe-12345678']) {
      expect(isReportId(id), id).toBe(true);
    }
    for (const id of ['', 'abc', 'scribe-', 'scribe-0', 'scribe-041', 'scribe-41x', 'scribe-123456789', 'Scribe-41', '../41', '41/']) {
      expect(isReportId(id), id).toBe(false);
    }
  });

  it('one-filing route and browser route share the id check', () => {
    // Pages handlers are typed against the Workers runtime and checked by
    // tsconfig.functions.json, so they are read as source here, not imported.
    const api = readFileSync('functions/api/reports/[id].ts', 'utf8');
    expect(api).toContain('isReportId(id)');
    expect(api).not.toMatch(/\\d\{1,24\}/);
    expect(readFileSync('web/src/router.ts', 'utf8')).toContain('isReportId(');
  });

  it('use the shared no-store response helper on every read route', () => {
    const dir = 'functions/api/reports';
    for (const file of readdirSync(dir).filter((name) => name !== 'gate.ts')) {
      const source = readFileSync(`${dir}/${file}`, 'utf8');
      expect(source, file).not.toMatch(/new Response\(/);
    }
  });
});
