'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { saveContentAction } from '@/app/admin/actions';
import { SERVICE_ICONS, ServiceGlyph } from '@/components/site/glyphs';
import type { Content } from '@/lib/types';

const newId = () => Math.random().toString(36).slice(2, 10);

function Field({ label, value, onChange, area, rows = 3, hint, placeholder }: { label: string; value: string; onChange: (v: string) => void; area?: boolean; rows?: number; hint?: string; placeholder?: string }) {
  return (
    <div className="fl">
      <label>{label}{hint && <span className="muted" style={{ fontWeight: 500 }}> · {hint}</span>}</label>
      {area
        ? <textarea className="in" rows={rows} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
        : <input className="in" value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}
    </div>
  );
}

/** Editable list with add / remove / reorder. */
function List<T extends { id: string }>({ items, onChange, make, render, addLabel, max = 20 }: { items: T[]; onChange: (v: T[]) => void; make: () => T; render: (it: T, set: (patch: Partial<T>) => void) => React.ReactNode; addLabel: string; max?: number }) {
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= items.length) return; const n = [...items]; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  return (
    <div className="grid" style={{ gap: 10 }}>
      {items.map((it, i) => (
        <div className="item" key={it.id}>
          <div className="item-h">
            <b>{String(i + 1).padStart(2, '0')}</b>
            <button type="button" className="btn sm ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Дээш">↑</button>
            <button type="button" className="btn sm ghost" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Доош">↓</button>
            <button type="button" className="btn sm danger" onClick={() => onChange(items.filter(x => x.id !== it.id))}>Устгах</button>
          </div>
          {render(it, patch => onChange(items.map(x => (x.id === it.id ? { ...x, ...patch } : x))))}
        </div>
      ))}
      {items.length < max && <button type="button" className="btn sm" style={{ justifySelf: 'start' }} onClick={() => onChange([...items, make()])}>+ {addLabel}</button>}
    </div>
  );
}

function Group({ title, sub, open, children }: { title: string; sub?: string; open?: boolean; children: React.ReactNode }) {
  return <details className="panel grp" open={open}><summary>{title}{sub && <small>{sub}</small>}</summary><div>{children}</div></details>;
}

export default function ContentForm({ initial }: { initial: Content }) {
  const [c, setC] = useState<Content>(initial);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  const up = <K extends keyof Content>(k: K, v: Content[K]) => { setC(prev => ({ ...prev, [k]: v })); setDirty(true); setMsg(null); };
  const sub = <K extends keyof Content>(k: K) => (patch: Partial<Content[K]>) => up(k, { ...(c[k] as object), ...patch } as Content[K]);
  const hero = sub('hero'), about = sub('about'), services = sub('services'), gallery = sub('gallery'), collabs = sub('collabs'), booking = sub('booking'), contact = sub('contact'), seo = sub('seo');

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function save() {
    start(async () => {
      const r = await saveContentAction(c);
      if (r.ok) { setDirty(false); setMsg({ ok: true, text: 'Хадгалагдлаа ✓ Сайт дээр шууд гарсан.' }); router.refresh(); }
      else setMsg({ ok: false, text: r.error });
    });
  }

  return (
    <div className="grid" style={{ gap: 12 }}>
      <div className="sticky-save">
        <button className="btn pri" onClick={save} disabled={pending || !dirty}>{pending ? 'Хадгалж байна…' : 'Хадгалах'}</button>
        {dirty && !pending && <span className="muted">Хадгалаагүй өөрчлөлт байна</span>}
        {msg && <span className={msg.ok ? 'okmsg' : 'err'}>{msg.text}</span>}
        <a className="btn sm ghost" style={{ marginLeft: 'auto' }} href="/" target="_blank" rel="noreferrer">Сайтыг харах ↗</a>
      </div>

      <Group title="Нүүр хэсэг" sub="хамгийн эхэнд харагдах том гарчиг" open>
        <Field label="Жижиг шошго" value={c.hero.kicker} onChange={v => hero({ kicker: v })} />
        <div className="g2">
          <Field label="Гарчиг — 1-р мөр" value={c.hero.line1} onChange={v => hero({ line1: v })} />
          <Field label="Гарчиг — 2-р мөр (улаан, том)" value={c.hero.line2} onChange={v => hero({ line2: v })} />
        </div>
        <Field label="Уриа" value={c.hero.tagline} onChange={v => hero({ tagline: v })} />
        <Field label="Танилцуулга" area value={c.hero.intro} onChange={v => hero({ intro: v })} />
        <Field label="Товчны бичиг" value={c.hero.cta} onChange={v => hero({ cta: v })} />
      </Group>

      <Group title="Гүйдэг мөр" sub="улаан туузан дээрх үгс">
        <Field label="Үгс" hint="мөр бүрт нэг" area rows={5} value={c.marquee.join('\n')} onChange={v => up('marquee', v.split('\n'))} />
      </Group>

      <Group title="Тухай" sub="01">
        <Field label="Гарчиг" value={c.about.title} onChange={v => about({ title: v })} />
        <Field label="Текст" hint="догол мөрийг хоосон мөрөөр тусгаарлана" area rows={7} value={c.about.body} onChange={v => about({ body: v })} />
        <Field label="Ишлэл" value={c.about.quote} onChange={v => about({ quote: v })} />
        <div className="fl"><label>Тоон үзүүлэлтүүд <span className="muted" style={{ fontWeight: 500 }}>· зөвхөн тоо бичвэл гүйж тоологдоно</span></label>
          <List items={c.stats} onChange={v => up('stats', v)} max={6} addLabel="Үзүүлэлт нэмэх" make={() => ({ id: newId(), value: '', label: '' })}
            render={(s, set) => <div className="g2"><Field label="Утга" value={s.value} onChange={v => set({ value: v })} placeholder="7987" /><Field label="Тайлбар" value={s.label} onChange={v => set({ label: v })} placeholder="Instagram дагагч" /></div>} />
        </div>
      </Group>

      <Group title="Үйлчилгээ" sub="02">
        <Field label="Гарчиг" value={c.services.title} onChange={v => services({ title: v })} />
        <Field label="Тайлбар" area value={c.services.intro} onChange={v => services({ intro: v })} />
        <List items={c.services.items} onChange={v => services({ items: v })} max={12} addLabel="Үйлчилгээ нэмэх" make={() => ({ id: newId(), icon: 'star' as const, title: '', text: '', price: 'Үнэ тохиролцоно' })}
          render={(s, set) => (<>
            <div className="icons">{SERVICE_ICONS.map(ic => <button type="button" key={ic} className={s.icon === ic ? 'on' : ''} onClick={() => set({ icon: ic })} aria-label={ic}><ServiceGlyph icon={ic} /></button>)}</div>
            <div className="g2"><Field label="Нэр" value={s.title} onChange={v => set({ title: v })} /><Field label="Үнэ" value={s.price} onChange={v => set({ price: v })} /></div>
            <Field label="Тайлбар" area rows={2} value={s.text} onChange={v => set({ text: v })} />
          </>)} />
      </Group>

      <Group title="Зургийн цомог" sub="03 · зургаа «Зургийн цомог» цэснээс оруулна">
        <div className="g2"><Field label="Гарчиг" value={c.gallery.title} onChange={v => gallery({ title: v })} /><Field label="Тайлбар" value={c.gallery.intro} onChange={v => gallery({ intro: v })} /></div>
      </Group>

      <Group title="Хамтран ажилласан" sub="04">
        <Field label="Гарчиг" value={c.collabs.title} onChange={v => collabs({ title: v })} />
        <List items={c.collabs.items} onChange={v => collabs({ items: v })} max={20} addLabel="Хамтрагч нэмэх" make={() => ({ id: newId(), name: '', handle: '', url: '', note: '' })}
          render={(x, set) => (<>
            <div className="g2"><Field label="Нэр" value={x.name} onChange={v => set({ name: v })} /><Field label="Instagram хаяг" value={x.handle} onChange={v => set({ handle: v })} placeholder="@brand" /></div>
            <div className="g2"><Field label="Холбоос" value={x.url} onChange={v => set({ url: v })} placeholder="https://instagram.com/…" /><Field label="Тэмдэглэл" value={x.note} onChange={v => set({ note: v })} placeholder="2026.11" /></div>
          </>)} />
      </Group>

      <Group title="Захиалга ба холбоо барих" sub="05">
        <Field label="Гарчиг" value={c.booking.title} onChange={v => booking({ title: v })} />
        <Field label="Тайлбар" area value={c.booking.intro} onChange={v => booking({ intro: v })} />
        <Field label="Илгээсний дараах мессеж" value={c.booking.success} onChange={v => booking({ success: v })} />
        <div className="g2"><Field label="И-мэйл" value={c.contact.email} onChange={v => contact({ email: v })} /><Field label="Утас" value={c.contact.phone} onChange={v => contact({ phone: v })} placeholder="Хоосон бол харагдахгүй" /></div>
        <Field label="Байршил" value={c.contact.location} onChange={v => contact({ location: v })} />
        <div className="fl"><label>Сошиал холбоосууд</label>
          <List items={c.contact.socials} onChange={v => contact({ socials: v })} max={10} addLabel="Холбоос нэмэх" make={() => ({ id: newId(), label: '', url: '' })}
            render={(s, set) => <div className="g2"><Field label="Нэр" value={s.label} onChange={v => set({ label: v })} placeholder="Instagram" /><Field label="Холбоос" value={s.url} onChange={v => set({ url: v })} placeholder="https://…" /></div>} />
        </div>
      </Group>

      <Group title="Хайлт ба хуваалцах (SEO)" sub="Google, Facebook дээр харагдах">
        <Field label="Хуудасны гарчиг" value={c.seo.title} onChange={v => seo({ title: v })} />
        <Field label="Тайлбар" area value={c.seo.description} onChange={v => seo({ description: v })} />
      </Group>
    </div>
  );
}
