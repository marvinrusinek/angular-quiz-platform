/**
 * "14:10" read as words, so Narrator does not say "fourteen ten": "14 minutes and 10 seconds". Singular/plural is chosen
 * per unit (each form is its own localized message); a zero unit is left out ("5 minutes", "30 seconds"). The visible
 * text stays MM:SS. Anything that is not MM:SS or H:MM:SS is read as given.
 */
export function spokenTimeRemaining(value: string): string {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return value;
  const hours = Number(m[1] ?? 0);
  const minutes = Number(m[2]);
  const seconds = Number(m[3]);
  const parts: string[] = [];
  if (hours > 0)
    parts.push(hours === 1 ? $localize`1 hour` : $localize`${hours} hours`);
  if (minutes > 0)
    parts.push(
      minutes === 1 ? $localize`1 minute` : $localize`${minutes} minutes`
    );
  if (seconds > 0 || parts.length === 0) {
    parts.push(
      seconds === 1 ? $localize`1 second` : $localize`${seconds} seconds`
    );
  }
  return parts.length > 1
    ? $localize`${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
    : parts[0];
}
