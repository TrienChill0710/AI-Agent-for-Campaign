import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

export const formatDate = (value?: string) => (value ? new Date(value).toLocaleDateString() : '-');

/**
 * A calendar date (`YYYY-MM-DD`, no time) in the viewer's locale. `formatDate` would read it
 * as UTC midnight and show the day before west of UTC.
 */
export const formatCalendarDate = (value?: string | null) => {
  const match = value ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!match) return '-';
  const [, year, month, day] = match;
  return new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString();
};

// YYYY-MM-DD using the viewer's local timezone (unlike toISOString which is UTC).
export const formatLocalISODate = (value?: string) => {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
};

export const formatRelativeDate = (value?: string) => {
  if (!value) return '-';
  const d = dayjs(value);
  return d.isValid() ? d.fromNow() : '-';
};
