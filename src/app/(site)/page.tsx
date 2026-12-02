import type { Metadata } from 'next';
import Experience from '@/components/site/Experience';
import { getContent, getPhotos } from '@/lib/content';
import './site.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent();
  return {
    title: c.seo.title,
    description: c.seo.description,
    openGraph: { title: c.seo.title, description: c.seo.description, type: 'website', locale: 'mn_MN', images: [{ url: '/og.jpg', width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', title: c.seo.title, description: c.seo.description, images: ['/og.jpg'] },
  };
}

export default async function Home() {
  const [content, photos] = await Promise.all([getContent(), getPhotos()]);
  return <Experience data={{ content, photos: photos.map(p => ({ url: p.url, thumb: p.thumb, width: p.width, height: p.height, caption: p.caption })) }} />;
}
