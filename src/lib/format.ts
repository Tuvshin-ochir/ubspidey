/** Dates in Ulaanbaatar time, e.g. "2026.12.02 21:45". */
export function fmtDate(iso: string, withTime = true): string {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ulaanbaatar', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(iso)).map(x => [x.type, x.value]));
    return `${p.year}.${p.month}.${p.day}${withTime ? ` ${p.hour}:${p.minute}` : ''}`;
  } catch { return iso; }
}

export const STATUS_LABEL = { new: 'Шинэ', confirmed: 'Баталсан', done: 'Болж өнгөрсөн', cancelled: 'Цуцалсан' } as const;
