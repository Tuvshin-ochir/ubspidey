'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { deletePhoto, movePhoto, setPhotoCaption } from '@/app/admin/actions';
import type { Photo } from '@/lib/types';

export default function GalleryManager({ photos, maxPhotos, maxMb }: { photos: Photo[]; maxPhotos: number; maxMb: number }) {
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // one file per request keeps each body small and shows real progress
  async function upload(list: FileList | File[]) {
    const files = [...list].filter(f => f.size > 0);
    if (!files.length) return;
    const errs: string[] = [];
    const room = maxPhotos - photos.length;
    if (files.length > room) errs.push(`Цомогт ${room} зураг л нэмэх зай үлдсэн.`);
    const queue = files.slice(0, Math.max(0, room)).filter(f => { if (f.size > maxMb * 1024 * 1024) { errs.push(`${f.name}: ${maxMb} MB-аас том`); return false; } return true; });
    setErrors(errs); setBusy({ done: 0, total: queue.length });
    for (let i = 0; i < queue.length; i++) {
      const fd = new FormData(); fd.append('files', queue[i]);
      try {
        const r = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const j = await r.json().catch(() => ({}));
        if (j.errors?.length) errs.push(...j.errors); else if (!r.ok) errs.push(`${queue[i].name}: ${j.error || 'алдаа'}`);
      } catch { errs.push(`${queue[i].name}: холболт тасарлаа`); }
      setBusy({ done: i + 1, total: queue.length });
    }
    setErrors([...errs]); setBusy(null);
    if (input.current) input.current.value = '';
    router.refresh();
  }

  const act = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div
        className={`drop ${over ? 'over' : ''}`}
        onClick={() => !busy && input.current?.click()}
        onDragOver={e => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); if (!busy) upload(e.dataTransfer.files); }}
      >
        <b>{busy ? `Оруулж байна… ${busy.done}/${busy.total}` : 'Зураг чирж оруулах эсвэл дарж сонгох'}</b>
        <span className="muted">JPG, PNG, WebP, iPhone HEIC · нэг зураг {maxMb} MB хүртэл · {photos.length}/{maxPhotos}</span>
        {busy && <div className="bar" style={{ width: 'min(360px, 80%)' }}><i style={{ width: `${(busy.done / Math.max(1, busy.total)) * 100}%` }} /></div>}
        <input ref={input} type="file" accept="image/*,.heic,.heif" multiple hidden onChange={e => e.target.files && upload(e.target.files)} />
      </div>
      {errors.length > 0 && <div className="panel pad err">{errors.map((e, i) => <div key={i}>{e}</div>)}</div>}

      {photos.length === 0 ? <p className="empty panel">Цомог хоосон. Эхний зургаа оруулаарай — сайтын «Агшнууд» хэсэгт гарна.</p> : (
        <div className="pgrid" style={{ opacity: pending ? 0.7 : 1 }}>
          {photos.map((p, i) => (
            <div className="ph-card" key={p.id}>
              <a className="im" href={p.url} target="_blank" rel="noreferrer" style={{ backgroundImage: `url(${p.thumb})` }} aria-label="Томоор харах" />
              <div className="ctl">
                <input className="in" defaultValue={p.caption} placeholder="Тайлбар (заавал биш)" maxLength={160}
                  onBlur={e => { if (e.target.value !== p.caption) act(() => setPhotoCaption(p.id, e.target.value)); }} />
                <div className="btns">
                  <button className="btn sm" onClick={() => act(() => movePhoto(p.id, -1))} disabled={i === 0} aria-label="Урагш">←</button>
                  <button className="btn sm" onClick={() => act(() => movePhoto(p.id, 1))} disabled={i === photos.length - 1} aria-label="Хойш">→</button>
                  <button className="btn sm danger" onClick={() => { if (confirm('Энэ зургийг устгах уу?')) act(() => deletePhoto(p.id)); }}>Устгах</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
