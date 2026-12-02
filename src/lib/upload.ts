import 'server-only';
import sharp from 'sharp';
import { store } from './store';
import { uid } from './content';
import type { Photo } from './types';
import { MAX_UPLOAD_MB } from './limits';

const MAX_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
const IMAGE_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'heic', 'heif'];

export class UploadError extends Error {}

/** Resizes and converts photos (incl. iPhone HEIC) to WebP plus a thumbnail. */
export async function processUpload(file: File): Promise<Photo> {
  if (file.size > MAX_BYTES) throw new UploadError(`${file.name}: ${MAX_UPLOAD_MB} MB-аас том байна`);
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const isHeic = ext === 'heic' || ext === 'heif' || /heic|heif/.test(file.type);
  if (!IMAGE_EXT.includes(ext) && !file.type.startsWith('image/')) throw new UploadError(`${file.name}: зөвхөн JPG, PNG, WebP, HEIC зураг`);
  let buf: Buffer = Buffer.from(await file.arrayBuffer());
  if (isHeic) {
    const { default: convert } = await import('heic-convert');
    buf = Buffer.from(await convert({ buffer: buf as unknown as ArrayBufferLike, format: 'JPEG', quality: 0.92 }));
  }
  let full, thumb;
  try {
    full = await sharp(buf).rotate().resize({ width: 2200, height: 2200, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    thumb = await sharp(buf).rotate().resize({ width: 720, height: 720, fit: 'inside', withoutEnlargement: true }).webp({ quality: 74 }).toBuffer();
  } catch {
    throw new UploadError(`${file.name}: зургийг уншиж чадсангүй`);
  }
  const id = uid(12), s = store();
  const [url, turl] = await Promise.all([s.putFile(`${id}.webp`, full.data), s.putFile(`${id}-t.webp`, thumb)]);
  return { id, url, thumb: turl, width: full.info.width, height: full.info.height, caption: '', size: full.data.length, createdAt: new Date().toISOString() };
}

export async function removePhotoFiles(p: Photo): Promise<void> {
  const s = store();
  await Promise.all([s.deleteFile(p.url), s.deleteFile(p.thumb)]);
}
