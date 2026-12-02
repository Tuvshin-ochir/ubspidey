import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getPhotos, updatePhotos } from '@/lib/content';
import { isAdmin } from '@/lib/session';
import { MAX_PHOTOS } from '@/lib/limits';
import { processUpload, UploadError } from '@/lib/upload';
import type { Photo } from '@/lib/types';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Нэвтрээгүй байна' }, { status: 401 });
  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: 'Файл хэт том байж магадгүй' }, { status: 400 }); }
  const files = form.getAll('files').filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return NextResponse.json({ error: 'Файл ирсэнгүй' }, { status: 400 });
  if ((await getPhotos()).length + files.length > MAX_PHOTOS) return NextResponse.json({ error: `Цомогт ${MAX_PHOTOS}-аас олон зураг оруулах боломжгүй` }, { status: 400 });

  const added: Photo[] = [], errors: string[] = [];
  for (const f of files) {
    try { added.push(await processUpload(f)); }
    catch (e) { errors.push(e instanceof UploadError ? e.message : `${f.name}: алдаа гарлаа`); if (!(e instanceof UploadError)) console.error('[upload]', e); }
  }
  if (added.length) { await updatePhotos(p => [...added, ...p]); revalidatePath('/'); }
  return NextResponse.json({ added, errors }, { status: added.length ? 200 : 400 });
}
