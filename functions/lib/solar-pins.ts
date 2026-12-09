// The public war-table read. Writes
// are refused while the Solar is public read-only.
//
// The handlers take a PinStore rather than D1 itself, so the tests can run
// them against a store in memory; the D1 store, and its SQL, is in
// lib/solar-d1.ts.

import { solarJson, type SolarEnv } from './solar';
import type { SolarPin } from '../../shared/solar';

export interface PinStore {
  list(): Promise<SolarPin[]>;
  count(): Promise<number>;
  get(id: string): Promise<SolarPin | null>;
  insert(pin: SolarPin): Promise<void>;
  update(pin: SolarPin): Promise<void>;
  remove(id: string): Promise<boolean>;
}

/** GET lists the pieces; POST sets one down. */
export async function handlePins(request: Request, _env: SolarEnv, store: PinStore | null): Promise<Response> {
  if (request.method !== 'GET') return solarJson({ error: 'The Solar is open to read only.' }, 403);
  if (!store) return solarJson({ error: 'The war table cannot be reached.' }, 503);

  return solarJson({ pins: await store.list() });
}

/** PATCH moves or renames one piece; DELETE takes it up. */
export async function handlePin(_request: Request, _env: SolarEnv, _store: PinStore | null, _id: string): Promise<Response> {
  return solarJson({ error: 'The Solar is open to read only.' }, 403);
}
