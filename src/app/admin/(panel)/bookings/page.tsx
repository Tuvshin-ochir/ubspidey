import BookingsView from '@/components/admin/BookingsView';
import { getBookings } from '@/lib/content';

export default async function BookingsPage() {
  return <BookingsView bookings={await getBookings()} />;
}
