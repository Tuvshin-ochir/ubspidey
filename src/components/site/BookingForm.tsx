'use client';
import { useState } from 'react';
import { WebMark } from './glyphs';

type State = 'idle' | 'sending' | 'sent';

export default function BookingForm({ types, success }: { types: string[]; success: string }) {
  const [state, setState] = useState<State>('idle');
  const [error, setError] = useState('');
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, body = Object.fromEntries(new FormData(form));
    setState('sending'); setError('');
    try {
      const r = await fetch('/api/booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setError(j.error || 'Илгээж чадсангүй. Дахин оролдоно уу.'); setState('idle'); return; }
      form.reset(); setState('sent');
    } catch {
      setError('Интернэт холболтоо шалгаад дахин оролдоно уу.'); setState('idle');
    }
  }

  if (state === 'sent') return (
    <div className="sent">
      <WebMark className="burst" />
      <h3>Хүлээн авлаа!</h3>
      <p>{success}</p>
      <button className="ghost" onClick={() => setState('idle')}>Дахин захиалах</button>
    </div>
  );

  return (
    <form className="form" onSubmit={submit}>
      <div className="row2">
        <label>Нэр<input name="name" required maxLength={80} autoComplete="name" placeholder="Таны нэр" /></label>
        <label>Утас<input name="phone" required inputMode="tel" maxLength={20} autoComplete="tel" placeholder="9911 2233" /></label>
      </div>
      <div className="row2">
        <label>Огноо<input name="date" type="date" min={today} /></label>
        <label>Арга хэмжээ
          <select name="type" defaultValue={types[0] ?? ''}>
            {types.map(t => <option key={t}>{t}</option>)}
            <option>Бусад</option>
          </select>
        </label>
      </div>
      <label>Байршил<input name="place" maxLength={160} placeholder="Дүүрэг, газар" /></label>
      <label>Нэмэлт мэдээлэл<textarea name="note" rows={3} maxLength={1500} placeholder="Хэдэн хүүхэд, хэдэн цагт, юу онцгой байх вэ…" /></label>
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
      {error && <p className="err">{error}</p>}
      <button className="cta wide" disabled={state === 'sending'}>{state === 'sending' ? 'Илгээж байна…' : <>Тор шидэх — илгээх <span>→</span></>}</button>
    </form>
  );
}
