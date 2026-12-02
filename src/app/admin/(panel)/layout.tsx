import AdminShell from '@/components/admin/AdminShell';
import { getBookings, getPhotos } from '@/lib/content';
import { requireAdmin } from '@/lib/session';
import '../admin.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Админ — UB Spidey', robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const [bookings, photos] = await Promise.all([getBookings(), getPhotos()]);
  return <AdminShell fresh={bookings.filter(b => b.status === 'new').length} photos={photos.length}>{children}</AdminShell>;
}
