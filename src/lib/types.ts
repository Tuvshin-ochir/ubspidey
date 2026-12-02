export type ServiceIcon = 'cake' | 'school' | 'star' | 'camera' | 'heart' | 'mask';

export interface Service { id: string; icon: ServiceIcon; title: string; text: string; price: string }
export interface Stat { id: string; value: string; label: string }
export interface Collab { id: string; name: string; handle: string; url: string; note: string }
export interface Social { id: string; label: string; url: string }

export interface Content {
  hero: { kicker: string; line1: string; line2: string; tagline: string; intro: string; cta: string };
  marquee: string[];
  about: { title: string; body: string; quote: string };
  stats: Stat[];
  services: { title: string; intro: string; items: Service[] };
  gallery: { title: string; intro: string };
  collabs: { title: string; items: Collab[] };
  booking: { title: string; intro: string; success: string };
  contact: { email: string; phone: string; location: string; socials: Social[] };
  seo: { title: string; description: string };
}

export interface Photo { id: string; url: string; thumb: string; width: number; height: number; caption: string; size: number; createdAt: string }

export type BookingStatus = 'new' | 'confirmed' | 'done' | 'cancelled';
export interface Booking {
  id: string; name: string; phone: string; date: string; type: string; place: string; note: string;
  status: BookingStatus; createdAt: string;
}
