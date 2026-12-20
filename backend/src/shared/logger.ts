import { getRequestId } from './request-context';
import { sanitizeLogText } from './log-sanitize';

export type LogLevel = 'info' | 'warn' | 'error';
type LogValue = string | number | boolean | null | undefined;

/**
 * One JSON object per line on stdout (info) or stderr (warn, error), with the SAME field names as the Spring backend's structured logs:
 * `timestamp` (ISO 8601 UTC), `level` (INFO, WARN or ERROR), `message`, `requestId` (when inside a request), and for the access log `method`, `route`, `status`
 * and `durationMs`. No dependency; platforms that collect stdout (Docker, Render) parse it as is.
 *
 * Callers pass only safe, already-reduced fields. This function never logs a request or response body, header, query string or raw URL, and
 * it has no way to be handed a whole request object: the type only accepts primitives.
 */
function emit(level: LogLevel, message: string, fields: Readonly<Record<string, LogValue>> = {}): void {
  const record: Record<string, LogValue> = {
    timestamp: new Date().toISOString(),
    level: level.toUpperCase(), // INFO, WARN, ERROR: the same spelling as the Spring backend (logback)
    message,
    requestId: getRequestId()
  };
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) record[key] = value;
  }
  const line = JSON.stringify(record); // undefined values (no requestId outside a request) are dropped
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export const logger = {
  info: (message: string, fields?: Readonly<Record<string, LogValue>>): void => emit('info', message, fields),
  warn: (message: string, fields?: Readonly<Record<string, LogValue>>): void => emit('warn', message, fields),
  error: (message: string, fields?: Readonly<Record<string, LogValue>>): void => emit('error', message, fields)
};

/**
 * The loggable shape of a caught exception: its class name, a short driver/system `code` when it has a simple one, and its message text
 * sanitized (see sanitizeLogText). The stack is included only when `includeStack` is set (development): it can hold absolute paths and values.
 */
export function errorFields(err: unknown, includeStack = false): Record<string, LogValue> {
  const errorType = err instanceof Error ? err.constructor.name || err.name : typeof err;
  const rawCode = typeof err === 'object' && err !== null ? (err as { code?: unknown }).code : undefined;
  const code = typeof rawCode === 'string' && /^[A-Za-z0-9_.-]{1,40}$/.test(rawCode) ? rawCode : undefined;
  return {
    errorType,
    code,
    detail: sanitizeLogText(err),
    stack: includeStack && err instanceof Error ? err.stack : undefined
  };
}
