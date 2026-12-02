import 'server-only';
import { randomBytes } from 'node:crypto';
import { store } from './store';
import { DEFAULT_CONTENT } from './defaults';
import type { Booking, Content, Photo } from './types';

export const uid = (n = 8) => randomBytes(n).toString('base64url').replace(/[^a-zA-Z0-9]/g, '').slice(0, n).toLowerCase() || 'x';

/** Stored content merged over the defaults, so fields added later still get a value. */
export async function getContent(): Promise<Content> {
  const saved = await store().getDoc<Partial<Content>>('content');
  if (!saved) return DEFAULT_CONTENT;
  const out = { ...DEFAULT_CONTENT } as Record<string, unknown>;
  for (const [k, v] of Object.entries(saved)) {
    const d = (DEFAULT_CONTENT as unknown as Record<string, unknown>)[k];
    out[k] = d && typeof d === 'object' && !Array.isArray(d) && v && typeof v === 'object' && !Array.isArray(v) ? { ...d, ...v } : v;
  }
  return out as unknown as Content;
}
export const saveContent = (c: Content) => store().setDoc('content', c);

export const getPhotos = async () => (await store().getDoc<Photo[]>('photos')) ?? [];
export const updatePhotos = (fn: (p: Photo[]) => Photo[]) => store().update<Photo[]>('photos', [], fn);

export const getBookings = async () => (await store().getDoc<Booking[]>('bookings')) ?? [];
export const updateBookings = (fn: (b: Booking[]) => Booking[]) => store().update<Booking[]>('bookings', [], fn);
