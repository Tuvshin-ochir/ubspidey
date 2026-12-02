import Link from 'next/link';
import { getBookings, getContent, getPhotos } from '@/lib/content';
import { fmtDate, STATUS_LABEL } from '@/lib/format';

export default async function Dashboard() {
  const [bookings, photos, content] = await Promise.all([getBookings(), getPhotos(), getContent()]);
  const fresh = bookings.filter(b => b.status === 'new');
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = bookings.filter(b => b.status === 'confirmed' && b.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="g4">
        <div className="panel kpi hot"><small>Шинэ захиалга</small><b>{fresh.length}</b></div>
        <div className="panel kpi"><small>Удахгүй болох</small><b>{upcoming.length}</b></div>
        <div className="panel kpi"><small>Нийт захиалга</small><b>{bookings.length}</b></div>
        <div className="panel kpi"><small>Зураг</small><b>{photos.length}</b></div>
      </div>

      {photos.length === 0 && (
        <div className="panel pad" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', borderColor: 'var(--red)' }}>
          <div style={{ flex: 1, minWidth: 240 }}><b style={{ font: '800 16px var(--fd)' }}>Зургийн цомог хоосон байна</b><p className="muted">Instagram дээрх шилдэг зургуудаа оруулаарай — сайтын «Агшнууд» хэсэгт шууд гарна.</p></div>
          <Link className="btn pri" href="/admin/gallery">Зураг оруулах →</Link>
        </div>
      )}

      <div className="g2">
        <div className="panel">
          <div className="ph pad" style={{ marginBottom: 0 }}><h3>Сүүлийн захиалгууд</h3><Link href="/admin/bookings" className="muted" style={{ fontWeight: 700 }}>Бүгд →</Link></div>
          {bookings.length === 0 ? <p className="empty">Одоохондоо захиалга алга. Сайтын «Захиалга» маягтаар ирнэ.</p> : bookings.slice(0, 6).map(b => (
            <div key={b.id} className="bk" style={{ gridTemplateColumns: '1fr auto', padding: '12px 22px' }}>
              <div><b>{b.name}</b><div className="sub">{b.type}{b.date ? ` · ${b.date}` : ''} · <a href={`tel:${b.phone}`}>{b.phone}</a></div></div>
              <span className={`pill ${b.status}`}>{STATUS_LABEL[b.status]}</span>
            </div>
          ))}
        </div>
        <div className="panel">
          <div className="ph pad" style={{ marginBottom: 0 }}><h3>Удахгүй болох</h3><small>баталсан, огноотой</small></div>
          {upcoming.length === 0 ? <p className="empty">Баталсан арга хэмжээ алга.</p> : upcoming.slice(0, 6).map(b => (
            <div key={b.id} className="bk" style={{ gridTemplateColumns: '90px 1fr', padding: '12px 22px' }}>
              <b style={{ fontFamily: 'var(--fm)', fontSize: 13 }}>{b.date}</b>
              <div><b>{b.name}</b><div className="sub">{b.type}{b.place ? ` · ${b.place}` : ''}</div></div>
            </div>
          ))}
          <p className="hint" style={{ padding: '10px 22px 16px' }}>Сайтын гарчиг: «{content.hero.line1} {content.hero.line2}» · Сүүлд шинэчилсэн: {bookings[0] ? fmtDate(bookings[0].createdAt) : '—'}</p>
        </div>
      </div>
    </div>
  );
}
