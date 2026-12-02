import { NextResponse } from 'next/server';
import { updateBookings, uid } from '@/lib/content';
import type { Booking } from '@/lib/types';

const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now(), recent = (hits.get(ip) || []).filter(t => now - t < 10 * 60_000);
  recent.push(now); hits.set(ip, recent);
  return recent.length > 5;
}
const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Буруу хүсэлт' }, { status: 400 }); }
  // honeypot: people never fill the hidden "website" field
  if (clean(body.website, 200)) return NextResponse.json({ ok: true });
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  if (limited(ip)) return NextResponse.json({ error: 'Хэт олон хүсэлт илгээлээ. Түр хүлээгээд дахин оролдоно уу.' }, { status: 429 });

  const b: Booking = {
    id: uid(10), name: clean(body.name, 80), phone: clean(body.phone, 20), date: clean(body.date, 10), type: clean(body.type, 120),
    place: clean(body.place, 160), note: clean(body.note, 1500), status: 'new', createdAt: new Date().toISOString(),
  };
  if (b.name.length < 2) return NextResponse.json({ error: 'Нэрээ бичнэ үү.' }, { status: 400 });
  if (b.phone.replace(/\D/g, '').length < 8) return NextResponse.json({ error: 'Утасны дугаараа зөв бичнэ үү.' }, { status: 400 });
  if (b.date && !/^\d{4}-\d{2}-\d{2}$/.test(b.date)) b.date = '';

  await updateBookings(all => [b, ...all].slice(0, 3000));
  return NextResponse.json({ ok: true });
}
