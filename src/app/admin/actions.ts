'use server';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createSession, COOKIE, adminPassword } from '@/lib/auth';
import { passwordInfo, setPassword, verifyLogin } from '@/lib/password';
import { requireAdmin } from '@/lib/session';
import { getPhotos, saveContent, updateBookings, updatePhotos, uid } from '@/lib/content';
import { DEFAULT_CONTENT } from '@/lib/defaults';
import { MIN_PASSWORD } from '@/lib/limits';
import { removePhotoFiles } from '@/lib/upload';
import type { BookingStatus, Content, ServiceIcon } from '@/lib/types';

export type Result = { ok: true } | { ok: false; error: string };

/* ---------------- auth ---------------- */
/** 8 wrong passwords per IP per 10 minutes, shared by sign-in and password change. */
const attempts = new Map<string, number[]>();
async function limiter() {
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  const now = Date.now(), recent = (attempts.get(ip) || []).filter(t => now - t < 10 * 60_000);
  return { blocked: recent.length >= 8, fail: () => { attempts.set(ip, [...recent, now]); }, clear: () => { attempts.delete(ip); } };
}
const TOO_MANY = 'Хэт олон удаа буруу оруулсан. 10 минут хүлээгээд дахин оролдоно уу.';

async function startSession(gen: number) {
  const s = await createSession(gen);
  (await cookies()).set(COOKIE, s.value, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: s.maxAge });
}

export async function login(_prev: { error?: string } | undefined, form: FormData): Promise<{ error?: string }> {
  const lim = await limiter();
  if (lim.blocked) return { error: TOO_MANY };
  const gen = await verifyLogin(String(form.get('password') || ''));
  if (gen === null) {
    if (!adminPassword() && !(await passwordInfo()).custom) return { error: 'Сервер дээр ADMIN_PASSWORD тохируулаагүй байна.' };
    lim.fail();
    return { error: 'Нууц үг буруу байна' };
  }
  lim.clear();
  await startSession(gen);
  redirect('/admin');
}

export async function logout(): Promise<void> {
  (await cookies()).delete(COOKIE);
  redirect('/admin/login');
}

export async function changePassword(current: string, next: string, repeat: string): Promise<Result> {
  await requireAdmin();
  const lim = await limiter();
  if (lim.blocked) return { ok: false, error: TOO_MANY };
  if (typeof current !== 'string' || typeof next !== 'string' || typeof repeat !== 'string') return { ok: false, error: 'Буруу утга' };
  if (next.length < MIN_PASSWORD) return { ok: false, error: `Хамгийн багадаа ${MIN_PASSWORD} тэмдэгт` };
  if (next.length > 200) return { ok: false, error: 'Хэт урт байна' };
  if (next !== repeat) return { ok: false, error: 'Шинэ нууц үгнүүд таарахгүй байна' };
  const gen = await verifyLogin(current);
  if (gen === null) { lim.fail(); return { ok: false, error: 'Одоогийн нууц үг буруу' }; }
  if (next === current) return { ok: false, error: 'Энэ чинь одоогийн нууц үг байна' };
  lim.clear();
  try { await startSession(await setPassword(next, gen)); return { ok: true }; }
  catch (e) { console.error('[admin] password', e); return { ok: false, error: 'Хадгалж чадсангүй' }; }
}

/* ---------------- content ---------------- */
const str = (v: unknown, max = 300) => (typeof v === 'string' ? v.slice(0, max) : '');
const url = (v: unknown) => { const s = str(v, 500).trim(); return !s || /^(https?:|mailto:|tel:|\/)/i.test(s) ? s : `https://${s}`; };
const list = <T,>(v: unknown, max: number, fn: (x: Record<string, unknown>) => T): T[] => (Array.isArray(v) ? v.slice(0, max).map(x => fn((x ?? {}) as Record<string, unknown>)) : []);
const ICONS: ServiceIcon[] = ['cake', 'school', 'star', 'camera', 'heart', 'mask'];
const id = (v: unknown) => str(v, 20).replace(/[^a-z0-9]/gi, '') || uid();

/** Rebuilds the content from scratch so nothing unexpected from the browser is stored. */
function sanitize(input: Content): Content {
  const d = DEFAULT_CONTENT, c = (input ?? {}) as unknown as Record<string, Record<string, unknown>>;
  const sec = (k: keyof Content) => (c[k] && typeof c[k] === 'object' ? c[k] : {}) as Record<string, unknown>;
  const hero = sec('hero'), about = sec('about'), services = sec('services'), gallery = sec('gallery'), collabs = sec('collabs'), booking = sec('booking'), contact = sec('contact'), seo = sec('seo');
  return {
    hero: { kicker: str(hero.kicker, 80), line1: str(hero.line1, 40), line2: str(hero.line2, 30), tagline: str(hero.tagline, 80), intro: str(hero.intro, 400), cta: str(hero.cta, 40) || d.hero.cta },
    marquee: (Array.isArray(c.marquee) ? (c.marquee as unknown[]) : []).map(m => str(m, 60).trim()).filter(Boolean).slice(0, 12),
    about: { title: str(about.title, 60), body: str(about.body, 4000), quote: str(about.quote, 200) },
    stats: list(c.stats, 6, x => ({ id: id(x.id), value: str(x.value, 12).trim(), label: str(x.label, 40) })).filter(s => s.value),
    services: {
      title: str(services.title, 60), intro: str(services.intro, 400),
      items: list(services.items, 12, x => ({ id: id(x.id), icon: ICONS.includes(x.icon as ServiceIcon) ? (x.icon as ServiceIcon) : 'star', title: str(x.title, 80), text: str(x.text, 400), price: str(x.price, 60) })).filter(s => s.title),
    },
    gallery: { title: str(gallery.title, 60), intro: str(gallery.intro, 300) },
    collabs: { title: str(collabs.title, 60), items: list(collabs.items, 20, x => ({ id: id(x.id), name: str(x.name, 60), handle: str(x.handle, 60), url: url(x.url), note: str(x.note, 40) })).filter(x => x.name) },
    booking: { title: str(booking.title, 60), intro: str(booking.intro, 400), success: str(booking.success, 200) || d.booking.success },
    contact: {
      email: str(contact.email, 120).trim(), phone: str(contact.phone, 30).trim(), location: str(contact.location, 120),
      socials: list(contact.socials, 10, x => ({ id: id(x.id), label: str(x.label, 30), url: url(x.url) })).filter(s => s.label && s.url),
    },
    seo: { title: str(seo.title, 90) || d.seo.title, description: str(seo.description, 300) },
  };
}

export async function saveContentAction(input: Content): Promise<Result> {
  await requireAdmin();
  try { await saveContent(sanitize(input)); }
  catch (e) { console.error('[admin] content', e); return { ok: false, error: 'Хадгалж чадсангүй' }; }
  revalidatePath('/'); revalidatePath('/admin', 'layout');
  return { ok: true };
}

export async function resetContentAction(): Promise<Result> {
  await requireAdmin();
  await saveContent(DEFAULT_CONTENT);
  revalidatePath('/'); revalidatePath('/admin', 'layout');
  return { ok: true };
}

/* ---------------- bookings ---------------- */
const STATUSES: BookingStatus[] = ['new', 'confirmed', 'done', 'cancelled'];

export async function setBookingStatus(bookingId: string, status: BookingStatus): Promise<Result> {
  await requireAdmin();
  if (!STATUSES.includes(status)) return { ok: false, error: 'Буруу төлөв' };
  await updateBookings(all => all.map(b => (b.id === bookingId ? { ...b, status } : b)));
  revalidatePath('/admin', 'layout');
  return { ok: true };
}

export async function deleteBooking(bookingId: string): Promise<Result> {
  await requireAdmin();
  await updateBookings(all => all.filter(b => b.id !== bookingId));
  revalidatePath('/admin', 'layout');
  return { ok: true };
}

/* ---------------- photos ---------------- */
export async function setPhotoCaption(photoId: string, caption: string): Promise<Result> {
  await requireAdmin();
  await updatePhotos(all => all.map(p => (p.id === photoId ? { ...p, caption: str(caption, 160) } : p)));
  revalidatePath('/');
  return { ok: true };
}

export async function movePhoto(photoId: string, dir: -1 | 1): Promise<Result> {
  await requireAdmin();
  await updatePhotos(all => {
    const i = all.findIndex(p => p.id === photoId), j = i + dir;
    if (i < 0 || j < 0 || j >= all.length) return all;
    const next = [...all]; [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
  revalidatePath('/'); revalidatePath('/admin/gallery');
  return { ok: true };
}

export async function deletePhoto(photoId: string): Promise<Result> {
  await requireAdmin();
  const p = (await getPhotos()).find(x => x.id === photoId);
  if (!p) return { ok: true };
  await updatePhotos(all => all.filter(x => x.id !== photoId));
  await removePhotoFiles(p).catch(e => console.error('[admin] delete files', e));
  revalidatePath('/'); revalidatePath('/admin', 'layout');
  return { ok: true };
}
