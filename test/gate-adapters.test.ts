import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('retired Cabinet and Solar gates', () => {
  it('opens both public surfaces without a password prompt', () => {
    const room = readFileSync('web/src/room/Cabinet.tsx', 'utf8');
    const plate = readFileSync('web/src/room/SolarPlate.tsx', 'utf8');
    expect(room).not.toContain('type="password"');
    expect(room).toContain('href="/reports"');
    expect(plate).not.toContain('type="password"');
    expect(plate).toContain("navigate('/solar')");
  });

  it('retires both passphrase endpoints', () => {
    for (const route of ['functions/api/reports/gate.ts', 'functions/api/solar/gate.ts']) {
      const source = readFileSync(route, 'utf8');
      expect(source).toContain("request.method === 'POST'");
      expect(source).toContain('}, 410)');
      expect(source).not.toContain('request.json()');
    }
  });
});
