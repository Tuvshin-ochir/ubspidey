'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from '@/app/admin/actions';
import DevCredit from '@/components/DevCredit';
import { WebMark } from '@/components/site/glyphs';

const ic = (d: React.ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
const NAV = [
  { href: '/admin', label: 'Хянах самбар', icon: ic(<><rect x="3" y="3" width="7" height="9" rx="2" /><rect x="14" y="3" width="7" height="5" rx="2" /><rect x="14" y="12" width="7" height="9" rx="2" /><rect x="3" y="16" width="7" height="5" rx="2" /></>) },
  { href: '/admin/bookings', label: 'Захиалга', icon: ic(<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>), badge: true },
  { href: '/admin/content', label: 'Агуулга', icon: ic(<><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13 7l4 4" /></>) },
  { href: '/admin/gallery', label: 'Зургийн цомог', icon: ic(<><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-9 9" /></>), count: true },
  { href: '/admin/settings', label: 'Тохиргоо', icon: ic(<><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></>) },
];

export default function AdminShell({ fresh, photos, children }: { fresh: number; photos: number; children: React.ReactNode }) {
  const path = usePathname();
  const active = [...NAV].reverse().find(n => (n.href === '/admin' ? path === '/admin' : path.startsWith(n.href)));
  return (
    <div className="adm">
      <aside className="sb">
        <div className="brand"><span className="mk"><WebMark /></span><div><b>UB SPIDEY</b><small>АДМИН</small></div></div>
        {NAV.map(n => (
          <Link key={n.href} className={`it ${active?.href === n.href ? 'on' : ''}`} href={n.href}>
            {n.icon}{n.label}
            {n.badge && fresh > 0 && <span className="bd">{fresh}</span>}
            {n.count && <span className="dt">{photos}</span>}
          </Link>
        ))}
        <a className="view" href="/" target="_blank" rel="noreferrer">Сайтыг харах <span>↗</span></a>
        <div className="out"><span>Админ</span><form action={logout}><button>Гарах</button></form></div>
      </aside>
      <div className="main">
        <nav className="mnav">{NAV.map(n => <Link key={n.href} href={n.href} className={active?.href === n.href ? 'on' : ''}>{n.label}{n.badge && fresh > 0 ? ` · ${fresh}` : ''}</Link>)}</nav>
        <div className="top">
          <h1>{active?.label}</h1>
          <div className="sp" />
          <a className="btn sm" href="/" target="_blank" rel="noreferrer">Сайт ↗</a>
        </div>
        <div className="content">{children}</div>
        <footer className="credit"><span>UB Spidey · Админ</span><DevCredit /></footer>
      </div>
    </div>
  );
}
