'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { deleteBooking, setBookingStatus } from '@/app/admin/actions';
import { fmtDate, STATUS_LABEL } from '@/lib/format';
import type { Booking, BookingStatus } from '@/lib/types';

const FILTERS: (BookingStatus | 'all')[] = ['all', 'new', 'confirmed', 'done', 'cancelled'];

export default function BookingsView({ bookings }: { bookings: Booking[] }) {
  const [filter, setFilter] = useState<BookingStatus | 'all'>('all');
  const [q, setQ] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();
  const needle = q.trim().toLowerCase();
  const shown = bookings.filter(b => (filter === 'all' || b.status === filter) && (!needle || [b.name, b.phone, b.place, b.note, b.type].join(' ').toLowerCase().includes(needle)));
  const count = (f: BookingStatus | 'all') => (f === 'all' ? bookings.length : bookings.filter(b => b.status === f).length);
  const run = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });

  function csv() {
    const rows = [['Огноо', 'Нэр', 'Утас', 'Арга хэмжээ', 'Байршил', 'Тэмдэглэл', 'Төлөв', 'Илгээсэн'], ...bookings.map(b => [b.date, b.name, b.phone, b.type, b.place, b.note, STATUS_LABEL[b.status], fmtDate(b.createdAt)])];
    const text = '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = `ubspidey-zahialga-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <div className="grid" style={{ gap: 12, opacity: pending ? 0.7 : 1 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="tabs" style={{ margin: 0, flex: 1 }}>
          {FILTERS.map(f => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f === 'all' ? 'Бүгд' : STATUS_LABEL[f]}<small>{count(f)}</small></button>)}
        </div>
        <input className="in" style={{ width: 220, height: 36 }} placeholder="Хайх: нэр, утас…" value={q} onChange={e => setQ(e.target.value)} />
        <button className="btn sm" onClick={csv} disabled={!bookings.length}>CSV татах</button>
      </div>
      <div className="panel">
        {shown.length === 0 ? <p className="empty">{bookings.length ? 'Энэ шүүлтүүрт захиалга алга.' : 'Одоохондоо захиалга ирээгүй байна.'}</p> : shown.map(b => (
          <div key={b.id} className={`bk ${b.status}`}>
            <div>
              <b>{b.name}</b>
              <div className="sub"><a href={`tel:${b.phone.replace(/\s+/g, '')}`}>{b.phone}</a></div>
              <div className="sub">Илгээсэн {fmtDate(b.createdAt)}</div>
            </div>
            <div>
              <div style={{ fontWeight: 700 }}>{b.date || 'Огноо заагаагүй'}</div>
              <div className="sub">{b.type}</div>
              {b.place && <div className="sub">{b.place}</div>}
            </div>
            <div className="note">{b.note || <span className="muted">—</span>}</div>
            <div className="acts">
              <select value={b.status} onChange={e => run(() => setBookingStatus(b.id, e.target.value as BookingStatus))} aria-label="Төлөв">
                {(Object.keys(STATUS_LABEL) as BookingStatus[]).map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
              <button className="btn sm danger" onClick={() => { if (confirm(`${b.name}-ийн захиалгыг устгах уу?`)) run(() => deleteBooking(b.id)); }} aria-label="Устгах">✕</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
