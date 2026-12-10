const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Whether a business is open, from structured hours in its own timezone.
 * Returns null when there are no hours or the timezone is unusable.
 */
export function isOpenNow(hours, timezone, now = new Date()) {
  if (!hours?.length) return null;
  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now);
  } catch {
    return null;
  }
  const part = (type) => parts.find((p) => p.type === type)?.value;
  const day = WEEKDAYS.indexOf(part('weekday'));
  const minute = Number(part('hour')) * 60 + Number(part('minute'));
  const yesterday = (day + 6) % 7;

  return hours.some(({ dayOfWeek, opensAt, closesAt }) => {
    const overnight = closesAt <= opensAt;
    if (dayOfWeek === day) return minute >= opensAt && (overnight || minute < closesAt);
    // A period that started yesterday and runs past midnight.
    return overnight && dayOfWeek === yesterday && minute < closesAt;
  });
}

export function formatMinutes(total) {
  const hours = Math.floor(total / 60) % 24;
  return `${String(hours).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
