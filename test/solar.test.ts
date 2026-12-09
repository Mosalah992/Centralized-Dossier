import { describe, expect, it } from 'vitest';

import { PIN_LIMITS, checkPin, type SolarPin } from '../shared/solar';
import { handlePin, handlePins, type PinStore } from '../functions/lib/solar-pins';

/**
 * The Solar's war table: the pieces High Command sets on the realm map, kept
 * public to read and unavailable to public writes.
 */

const env = {};

function memoryStore(): PinStore & { pins: Map<string, SolarPin> } {
  const pins = new Map<string, SolarPin>();
  return {
    pins,
    async list() { return [...pins.values()]; },
    async count() { return pins.size; },
    async get(id) { return pins.get(id) ?? null; },
    async insert(pin) { pins.set(pin.id, pin); },
    async update(pin) { pins.set(pin.id, pin); },
    async remove(id) { return pins.delete(id); },
  };
}

function request(path: string, init: RequestInit = {}): Request {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('content-type', 'application/json');
  headers.set('Sec-Fetch-Site', headers.get('Sec-Fetch-Site') ?? 'same-origin');
  return new Request(`https://archive.example${path}`, { ...init, headers });
}

const piece = { kind: 'pawn', x: 0.4, y: 0.3, label: 'Whiterun watch', note: 'Two agents.' };

describe('a piece, checked', () => {
  it('takes a whole piece, trimmed', () => {
    const checked = checkPin({ ...piece, label: '  Whiterun watch  ' });
    expect(checked).toEqual({ ok: true, value: { ...piece } });
  });

  it('refuses a place off the map, a name too long, and an unknown piece', () => {
    expect(checkPin({ ...piece, x: 1.01 }).ok).toBe(false);
    expect(checkPin({ ...piece, y: -0.01 }).ok).toBe(false);
    expect(checkPin({ ...piece, x: Number.NaN }).ok).toBe(false);
    expect(checkPin({ ...piece, label: '' }).ok).toBe(false);
    expect(checkPin({ ...piece, label: 'x'.repeat(PIN_LIMITS.label + 1) }).ok).toBe(false);
    expect(checkPin({ ...piece, note: 'x'.repeat(PIN_LIMITS.note + 1) }).ok).toBe(false);
    expect(checkPin({ ...piece, kind: 'rook' }).ok).toBe(false);
    expect(checkPin(null).ok).toBe(false);
  });

  it('moves a piece with only its place, keeping the rest', () => {
    const base = { kind: 'interest' as const, x: 0.1, y: 0.1, label: 'Bruma', note: '' };
    expect(checkPin({ x: 0.5, y: 0.6 }, base)).toEqual({ ok: true, value: { ...base, x: 0.5, y: 0.6 } });
  });
});

describe('the war table', () => {
  it('is public to read without a writ and keeps public responses uncached', async () => {
    const store = memoryStore();
    const response = await handlePins(request('/api/solar/pins'), env, store);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('vary')).toBeNull();
    expect(await response.json()).toEqual({ pins: [] });
  });

  it('refuses public pin creation, movement, edits and removal', async () => {
    const store = memoryStore();
    const created = await handlePins(await request('/api/solar/pins', { method: 'POST', body: JSON.stringify(piece) }), env, store);
    expect(created.status).toBe(403);
    expect((await handlePin(request('/api/solar/pins/abcdefgh', { method: 'PATCH', body: JSON.stringify({ x: 0.7 }) }), env, store, 'abcdefgh')).status).toBe(403);
    expect((await handlePin(request('/api/solar/pins/abcdefgh', { method: 'DELETE' }), env, store, 'abcdefgh')).status).toBe(403);
    expect(store.pins.size).toBe(0);
  });
});
