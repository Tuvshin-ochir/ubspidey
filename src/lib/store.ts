import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';

/**
 * JSON documents in DATA_DIR and uploaded photos in DATA_DIR/uploads (served by /uploads/*).
 * On Railway DATA_DIR points at a volume, so deploys never touch content.
 */
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');

const locks = new Map<string, Promise<unknown>>();
function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = locks.get(key) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  locks.set(key, next.catch(() => undefined));
  return next;
}

export const store = () => ({
  async getDoc<T>(key: string): Promise<T | null> {
    try { return JSON.parse(await fs.readFile(path.join(DATA_DIR, `${key}.json`), 'utf8')) as T; }
    catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; }
  },
  async setDoc<T>(key: string, value: T): Promise<void> {
    await withLock(key, async () => {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const file = path.join(DATA_DIR, `${key}.json`), tmp = `${file}.${process.pid}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(value, null, 2));
      await fs.rename(tmp, file);
    });
  },
  /** Read-modify-write under the same lock, so two saves never lose each other's changes. */
  async update<T>(key: string, fallback: T, fn: (v: T) => T): Promise<T> {
    return withLock(`u:${key}`, async () => {
      const next = fn((await this.getDoc<T>(key)) ?? fallback);
      await this.setDoc(key, next);
      return next;
    });
  },
  async putFile(name: string, data: Buffer): Promise<string> {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, path.basename(name)), data);
    return `/uploads/${path.basename(name)}`;
  },
  async deleteFile(url: string): Promise<void> {
    if (!url.startsWith('/uploads/')) return;
    await fs.rm(path.join(UPLOAD_DIR, path.basename(url)), { force: true });
  },
});
