import type { ServiceIcon } from '@/lib/types';

/** The UB Spidey mark: an orb web inside a circle (original drawing). */
export function WebMark({ className }: { className?: string }) {
  const spokes = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2);
  const ring = (r: number) => spokes.map((a, i) => `${i ? 'L' : 'M'}${(12 + Math.cos(a) * r).toFixed(2)} ${(12 + Math.sin(a) * r).toFixed(2)}`).join(' ') + 'Z';
  return (
    <svg className={`webmark ${className ?? ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden>
      {spokes.map((a, i) => <line key={i} x1="12" y1="12" x2={12 + Math.cos(a) * 11} y2={12 + Math.sin(a) * 11} />)}
      <path d={ring(3.6)} /><path d={ring(7)} /><path d={ring(10.4)} />
    </svg>
  );
}

const P: Record<ServiceIcon, React.ReactNode> = {
  cake: <><path d="M5 21h14v-8H5z" /><path d="M5 16c2 1.5 3.5 1.5 5 0s3.5-1.5 5 0 3 1.5 4 0" /><path d="M12 13V9" /><path d="M12 6.5c-.9-.9-.9-2 0-3.5.9 1.5.9 2.6 0 3.5z" /></>,
  school: <><path d="M3 9l9-5 9 5-9 5z" /><path d="M7 11.5V16c3 2 7 2 10 0v-4.5" /><path d="M21 9v6" /></>,
  star: <><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" /></>,
  camera: <><path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z" /><circle cx="12" cy="13.5" r="3.6" /></>,
  heart: <><path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" /></>,
  mask: <><path d="M4 6c5-2.5 11-2.5 16 0 .5 7-3 13-8 14-5-1-8.5-7-8-14z" /><path d="M7 10.5c1.5-.6 3-.4 4 1-1.6 1.4-3.4 1.4-4-1zM17 10.5c-1.5-.6-3-.4-4 1 1.6 1.4 3.4 1.4 4-1z" /></>,
};

export const SERVICE_ICONS = Object.keys(P) as ServiceIcon[];

export function ServiceGlyph({ icon }: { icon: ServiceIcon }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{P[icon] ?? P.star}</svg>;
}
