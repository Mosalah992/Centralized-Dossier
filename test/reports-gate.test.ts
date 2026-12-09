import { describe, expect, it } from 'vitest';

import { reportsJson } from '../functions/lib/reports';
import { escapeLike, parseReportsQuery, reportsWhere } from '../functions/lib/reports';

describe('public Reports responses', () => {
  it('remain uncached and do not vary by cookie', () => {
    const response = reportsJson({ reports: [] });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('vary')).toBeNull();
  });
});

describe('Reports query cursor', () => {
  it('keeps category and severity, and accepts only a well-formed time-and-id cursor', () => {
    expect(parseReportsQuery(new URL('https://example.test/api/reports?category=Military&severity=high&cursor=2026-09-30T12%3A00%3A00.000Z%7C123')))
      .toMatchObject({ category: 'Military', severity: 'high', cursor: { timestamp: '2026-09-30T12:00:00.000Z', id: '123' } });
    expect(parseReportsQuery(new URL('https://example.test/api/reports?cursor=broken')))
      .toEqual({ category: null, severity: null, cursor: null, q: null, subcategory: null, from: null, to: null });
  });
});

describe('Reports search and filters', () => {
  const at = (query: string) => parseReportsQuery(new URL(`https://example.test/api/reports?${query}`));

  it('accepts search, subcategory and a date range', () => {
    expect(at('q=%20Markarth%20&subcategory=solitude%20desk&from=2026-09-01&to=2026-09-30'))
      .toMatchObject({ q: 'Markarth', subcategory: 'solitude desk', from: '2026-09-01', to: '2026-09-30' });
  });

  it('ignores what it cannot use instead of refusing', () => {
    expect(at(`q=${'x'.repeat(81)}&from=yesterday&to=2026-13-45&severity=dire`))
      .toMatchObject({ q: null, from: null, to: null, severity: null });
  });

  it('binds every value and treats wildcards literally', () => {
    expect(escapeLike('100%_off\\')).toBe('100\\%\\_off\\\\');
    const { sql, values } = reportsWhere(at('q=100%25&category=Military&to=2026-09-30'));
    expect(sql).toContain("lower(title) LIKE ? ESCAPE '\\'");
    expect(sql).not.toContain('100');
    expect(values).toEqual(['Military', '%100\\%%', '%100\\%%', '2026-10-01T00:00:00']);
  });

  it('builds no WHERE at all for an unfiltered register', () => {
    expect(reportsWhere(at(''))).toEqual({ sql: '', values: [] });
  });
});
