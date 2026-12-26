// India has no daylight saving, so a fixed offset is exact and needs no Intl support.
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const toIst = (date: Date) => new Date(date.getTime() + IST_OFFSET_MS);

export const istDateKey = (date: Date) => toIst(date).toISOString().slice(0, 10);

export function formatIstDate(date: Date): string {
  const ist = toIst(date);
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[ist.getUTCDay()]}, ${ist.getUTCDate()} ${months[ist.getUTCMonth()]}`;
}

export function istGreeting(date: Date): string {
  const hour = toIst(date).getUTCHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function addDays(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
