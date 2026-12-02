'use client';
import { useEffect, useRef, useState } from 'react';
import type { CityScene } from './cityScene';
import type { Content, ServiceIcon } from '@/lib/types';
import DevCredit from '@/components/DevCredit';
import BookingForm from './BookingForm';
import { ServiceGlyph, WebMark } from './glyphs';

export interface PublicPhoto { url: string; thumb: string; width: number; height: number; caption: string }
export interface PublicData { content: Content; photos: PublicPhoto[] }

const NAV: [string, string][] = [['about', 'Тухай'], ['services', 'Үйлчилгээ'], ['gallery', 'Агшнууд'], ['collabs', 'Хамтрал'], ['booking', 'Захиалга']];
const two = (n: number) => String(n).padStart(2, '0');

function Letters({ text, from = 0 }: { text: string; from?: number }) {
  return <>{[...text].map((ch, i) => <span key={i} className="ch" style={{ ['--i' as string]: from + i }}>{ch === ' ' ? ' ' : ch}</span>)}</>;
}

function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el || !/^\d+$/.test(value)) return;
    const target = Number(value), fmt = (n: number) => n.toLocaleString('en').replace(/,/g, ' ');
    el.textContent = fmt(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => { const k = Math.min(1, (t - t0) / 1600); el.textContent = fmt(Math.round(target * (1 - Math.pow(1 - k, 4)))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [value]);
  return <span ref={ref}>{value}</span>;
}

export default function Experience({ data }: { data: PublicData }) {
  const c = data.content;
  const glRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<CityScene | null>(null);
  const altRef = useRef<HTMLSpanElement>(null);
  const spdRef = useRef<HTMLSpanElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const curRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [noGL, setNoGL] = useState(false);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [lb, setLb] = useState<number | null>(null);
  const photos = data.photos;
  const ig = c.contact.socials.find(s => /instagram/i.test(s.label))?.url;

  /* ---------- 3D city ---------- */
  useEffect(() => {
    let disposed = false, scene: CityScene | null = null;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mobile = window.innerWidth < 760 || window.matchMedia('(pointer: coarse)').matches;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      sceneRef.current?.setProgress(p);
      if (!sceneRef.current && dropRef.current) dropRef.current.style.setProperty('--p', p.toFixed(4));
      setScrolled(window.scrollY > 40);
    };
    (async () => {
      const mod = await import('./cityScene');
      if (disposed || !glRef.current) return;
      if (!mod.CityScene.supported()) { setNoGL(true); setReady(true); return; }
      try { scene = new mod.CityScene(glRef.current, { mobile, calm }); }
      catch { setNoGL(true); setReady(true); return; }
      sceneRef.current = scene;
      let first = true;
      scene.onFrame = f => {
        if (first) { first = false; setTimeout(() => setReady(true), 250); }
        if (altRef.current) altRef.current.textContent = String(Math.round(f.altitude)).padStart(3, '0');
        if (spdRef.current) spdRef.current.textContent = String(Math.min(99, Math.round(f.speed))).padStart(2, '0');
        if (dropRef.current) dropRef.current.style.setProperty('--p', f.progress.toFixed(4));
        hudRef.current?.classList.toggle('off', f.progress > 0.95);
      };
      onScroll();
    })();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
    return () => { disposed = true; window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); scene?.dispose(); sceneRef.current = null; };
  }, []);

  /* ---------- pointer: web ripples, web shots, cursor ---------- */
  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    let cx = -100, cy = -100, tx = -100, ty = -100, raf = 0;
    const loop = () => { cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22; if (curRef.current) curRef.current.style.transform = `translate(${cx}px,${cy}px)`; raf = requestAnimationFrame(loop); };
    if (fine) raf = requestAnimationFrame(loop);
    const interactive = 'a,button,input,textarea,select,label,.card,.lb,figure,.nav,.menu';
    const move = (e: PointerEvent) => {
      sceneRef.current?.pointer(e.clientX, e.clientY);
      tx = e.clientX; ty = e.clientY;
      curRef.current?.classList.toggle('hov', !!(e.target as HTMLElement).closest?.(interactive));
    };
    const click = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest?.(interactive) || (window.getSelection()?.toString() ?? '') !== '') return;
      sceneRef.current?.shoot(e.clientX, e.clientY);
      curRef.current?.classList.remove('fire'); void curRef.current?.offsetWidth; curRef.current?.classList.add('fire');
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('click', click);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', move); window.removeEventListener('click', click); };
  }, []);

  /* ---------- reveal on scroll ---------- */
  useEffect(() => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);

  /* ---------- lightbox keys ---------- */
  useEffect(() => {
    if (lb === null) return;
    const n = photos.length;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLb(null);
      if (e.key === 'ArrowRight') setLb(v => ((v ?? 0) + 1) % n);
      if (e.key === 'ArrowLeft') setLb(v => ((v ?? 0) - 1 + n) % n);
    };
    window.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = ''; };
  }, [lb, photos.length]);

  const year = new Date().getFullYear();
  const go = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); setMenu(false); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); };

  return (
    <div className={`ubs ${ready ? 'ready' : ''} ${noGL ? 'nogl' : ''}`}>
      <div className="gl" ref={glRef} aria-hidden />
      <div className="vignette" aria-hidden />
      <div className="grain" aria-hidden />

      <div className="veil" aria-hidden><WebMark className="spin" /><span>Хотыг ачаалж байна…</span></div>

      <header className={`nav ${scrolled ? 'solid' : ''}`}>
        <a href="#top" className="logo" onClick={go('top')} aria-label="UB Spidey"><WebMark /><b>UB</b><span>SPIDEY</span></a>
        <nav className={`links ${menu ? 'open' : ''}`}>
          {NAV.map(([id, label], i) => <a key={id} href={`#${id}`} onClick={go(id)}><small>{two(i + 1)}</small>{label}</a>)}
        </nav>
        <a href="#booking" className="cta sm" onClick={go('booking')}>Захиалах</a>
        <button className={`menu ${menu ? 'x' : ''}`} onClick={() => setMenu(v => !v)} aria-label="Цэс"><i /><i /></button>
      </header>

      <div className="drop" ref={dropRef} aria-hidden><i /><svg viewBox="0 0 40 40"><g stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round"><path d="M20 15 L11 8 L6 12M20 15 L9 14 L4 19M20 21 L9 23 L5 29M20 23 L11 29 L9 35M20 15 L29 8 L34 12M20 15 L31 14 L36 19M20 21 L31 23 L35 29M20 23 L29 29 L31 35" /></g><ellipse cx="20" cy="15" rx="3.4" ry="3" fill="currentColor" /><ellipse cx="20" cy="23" rx="4.6" ry="5.6" fill="currentColor" /></svg></div>

      <div className="hud" ref={hudRef} aria-hidden>
        <span><b>ӨНДӨР</b> <span ref={altRef}>096</span> м</span>
        <span><b>ХУРД</b> <span ref={spdRef}>00</span> м/с</span>
        <span className="hm"><b>УБ</b> 47.92°N · 106.92°E</span>
      </div>

      <main>
        {/* ---------------- hero ---------------- */}
        <section id="top" className="hero">
          <div className="hero-in">
            <p className="kicker"><span className="pulse" />{c.hero.kicker}</p>
            <h1>
              <span className="l1"><Letters text={c.hero.line1} /></span>
              <span className="l2"><Letters text={c.hero.line2} from={c.hero.line1.length} /></span>
            </h1>
            <p className="tagline">{c.hero.tagline}</p>
            <p className="intro">{c.hero.intro}</p>
            <div className="acts">
              <a href="#booking" className="cta" onClick={go('booking')}>{c.hero.cta}<span>→</span></a>
              {ig && <a href={ig} className="ghost" target="_blank" rel="noopener noreferrer">Instagram ↗</a>}
            </div>
          </div>
          <div className="hint"><span className="mouse"><i /></span>Гүйлгээд хотоор дүүжил · Дарж тор шид</div>
        </section>

        {/* ---------------- marquee ---------------- */}
        <div className="marquee" aria-hidden>
          <div className="track">{[0, 1].map(k => <span key={k}>{c.marquee.map((m, i) => <em key={i}>{m}<WebMark /></em>)}</span>)}</div>
        </div>

        {/* ---------------- about ---------------- */}
        <section id="about" className="sec about">
          <div className="head" data-reveal><small>01</small><h2>{c.about.title}</h2></div>
          <div className="about-grid">
            <div className="glass body" data-reveal>
              {c.about.body.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
              {c.about.quote && <blockquote>“{c.about.quote}”</blockquote>}
              <span className="corner" aria-hidden><WebCorner /></span>
            </div>
            <div className="stats">
              {c.stats.map((s, i) => (
                <div className="stat" key={s.id} data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}>
                  <b><CountUp value={s.value} /></b><span>{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- services ---------------- */}
        <section id="services" className="sec services">
          <div className="head" data-reveal><small>02</small><h2>{c.services.title}</h2><p>{c.services.intro}</p></div>
          <div className="cards">
            {c.services.items.map((s, i) => <ServiceCard key={s.id} i={i} icon={s.icon} title={s.title} text={s.text} price={s.price} />)}
          </div>
        </section>

        {/* ---------------- gallery ---------------- */}
        <section id="gallery" className="sec gallery">
          <div className="head" data-reveal><small>03</small><h2>{c.gallery.title}</h2><p>{c.gallery.intro}</p></div>
          {photos.length > 0 ? (
            <div className="masonry">
              {photos.map((p, i) => (
                <figure key={p.url} data-reveal style={{ ['--d' as string]: `${(i % 3) * 80}ms` }} onClick={() => setLb(i)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.thumb} alt={p.caption || 'UB Spidey'} width={p.width} height={p.height} loading="lazy" decoding="async" />
                  {p.caption && <figcaption>{p.caption}</figcaption>}
                </figure>
              ))}
            </div>
          ) : (
            <a className="igcard" href={ig || '#'} target="_blank" rel="noopener noreferrer" data-reveal>
              <span className="dots" aria-hidden />
              <WebMark />
              <b>Шинэ агшнууд Instagram дээр</b>
              <span>{c.contact.socials.find(s => /instagram/i.test(s.label)) ? '@ubspidey' : ''} ↗</span>
            </a>
          )}
          {photos.length > 0 && ig && <a className="more" href={ig} target="_blank" rel="noopener noreferrer">Instagram дээр илүү ихийг үзэх ↗</a>}
        </section>

        {/* ---------------- collabs ---------------- */}
        {c.collabs.items.length > 0 && (
          <section id="collabs" className="sec collabs">
            <div className="head" data-reveal><small>04</small><h2>{c.collabs.title}</h2></div>
            <ul>
              {c.collabs.items.map((x, i) => (
                <li key={x.id} data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}>
                  <a href={x.url || '#'} target="_blank" rel="noopener noreferrer">
                    <small>{two(i + 1)}</small><b>{x.name}</b><span>{x.handle}</span><em>{x.note}</em><i>↗</i>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ---------------- booking ---------------- */}
        <section id="booking" className="sec booking">
          <div className="book-grid">
            <div className="book-info" data-reveal>
              <small className="idx">05</small>
              <h2>{c.booking.title}</h2>
              <p>{c.booking.intro}</p>
              <dl>
                {c.contact.email && <><dt>И-мэйл</dt><dd><a href={`mailto:${c.contact.email}`}>{c.contact.email}</a></dd></>}
                {c.contact.phone && <><dt>Утас</dt><dd><a href={`tel:${c.contact.phone.replace(/\s+/g, '')}`}>{c.contact.phone}</a></dd></>}
                {c.contact.location && <><dt>Байршил</dt><dd>{c.contact.location}</dd></>}
              </dl>
              <div className="socials">{c.contact.socials.map(s => <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer">{s.label} ↗</a>)}</div>
            </div>
            <div className="glass form-wrap" data-reveal>
              <BookingForm types={c.services.items.map(s => s.title)} success={c.booking.success} />
            </div>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="big" aria-hidden>{c.hero.tagline}</div>
        <div className="row">
          <span>© {year} UB Spidey</span>
          <span className="socials">{c.contact.socials.map(s => <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>)}</span>
          <DevCredit />
        </div>
      </footer>

      {lb !== null && photos[lb] && (
        <div className="lb" role="dialog" aria-label="Зураг" onClick={e => { if (e.target === e.currentTarget) setLb(null); }}>
          <button className="x" onClick={() => setLb(null)} aria-label="Хаах">✕</button>
          {photos.length > 1 && <><button className="ar l" onClick={() => setLb((lb - 1 + photos.length) % photos.length)} aria-label="Өмнөх">‹</button><button className="ar r" onClick={() => setLb((lb + 1) % photos.length)} aria-label="Дараах">›</button></>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photos[lb].url} alt={photos[lb].caption || 'UB Spidey'} />
          <p><b>{photos[lb].caption}</b><span>{two(lb + 1)} / {two(photos.length)}</span></p>
        </div>
      )}

      <div className="cursor" ref={curRef} aria-hidden><i /></div>
    </div>
  );
}

function ServiceCard({ i, icon, title, text, price }: { i: number; icon: ServiceIcon; title: string; text: string; price: string }) {
  const ref = useRef<HTMLElement>(null);
  const onMove = (e: React.PointerEvent) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`); el.style.setProperty('--ry', `${(x * 10).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`); el.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`);
  };
  const reset = () => { ref.current?.style.setProperty('--rx', '0deg'); ref.current?.style.setProperty('--ry', '0deg'); };
  return (
    <article className="card" ref={ref} onPointerMove={onMove} onPointerLeave={reset} data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}>
      <span className="corner" aria-hidden><WebCorner /></span>
      <div className="ico"><ServiceGlyph icon={icon} /></div>
      <small>{two(i + 1)}</small>
      <h3>{title}</h3>
      <p>{text}</p>
      {price && <span className="price">{price}</span>}
    </article>
  );
}

function WebCorner() {
  return (
    <svg viewBox="0 0 80 80" fill="none" stroke="currentColor" strokeWidth="1">
      <path d="M80 0 L0 80M80 0 L40 80M80 0 L0 40M80 0 L80 80M80 0 L0 0" />
      <path d="M62 0 Q66 14 80 18M44 0 Q52 28 80 36M26 0 Q38 42 80 54M8 0 Q24 56 80 72" />
    </svg>
  );
}
