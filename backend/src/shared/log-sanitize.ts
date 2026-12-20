/**
 * Makes free text from an exception safe to put in a log line. Driver and library messages are not a controlled surface: a database error can
 * echo the failing statement with its literal values, `Key (email)=(a@b.c) already exists` carries an address, a mail provider's error can
 * name the recipient, a URL can carry a query string with a token, and a file path can reveal the host. So anything that looks like a value,
 * an identifier or a credential is replaced, the text is flattened to one line and it is cut to a short length.
 *
 * Heuristic by nature (it cannot know every secret), which is why the logger never logs request or response bodies, headers, query strings or
 * raw URLs in the first place; this only covers the message text of an unexpected error.
 */
const UUID = /\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b/g;
const SESSION_ID = /\bis_[A-Za-z0-9_-]{8,}/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const KEY_VALUE = /\)=\([^)]*\)/g; // Postgres detail: Key (column)=(value)
const QUOTED_VALUE = /'[^']*'/g; // a SQL literal or a quoted value
const URL_QUERY = /\?[^\s"')]*/g;
const LONG_TOKEN = /[A-Za-z0-9+/_=-]{24,}/g; // tokens, receipts, hashes, base64, and long file paths

export const MAX_LOG_TEXT = 200;

export function sanitizeLogText(input: unknown, max: number = MAX_LOG_TEXT): string {
  let text = typeof input === 'string' ? input : input instanceof Error ? input.message : String(input);
  text = text
    .replace(UUID, '[uuid]')
    .replace(SESSION_ID, '[id]')
    .replace(EMAIL, '[email]')
    .replace(KEY_VALUE, ')=([value])')
    .replace(QUOTED_VALUE, "'[value]'")
    .replace(URL_QUERY, '?[query]')
    .replace(LONG_TOKEN, '[redacted]')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? text.slice(0, max) + '…' : text;
}
