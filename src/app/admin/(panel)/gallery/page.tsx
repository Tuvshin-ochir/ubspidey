import GalleryManager from '@/components/admin/GalleryManager';
import { getPhotos } from '@/lib/content';
import { MAX_PHOTOS, MAX_UPLOAD_MB } from '@/lib/limits';

export default async function GalleryPage() {
  return <GalleryManager photos={await getPhotos()} maxPhotos={MAX_PHOTOS} maxMb={MAX_UPLOAD_MB} />;
}
