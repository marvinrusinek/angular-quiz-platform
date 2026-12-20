/**
 * Small runtime guards for response bodies (T11).
 *
 * An HTTP body is `unknown` until a guard has checked it: a TypeScript generic on `http.get<T>()` proves nothing about what the server sent.
 * Each reader takes the value and the PATH it was found at (`result.review[2].options[0].text`) and returns it narrowed, or throws a
 * {@link DtoShapeError}.
 *
 * Rules shared by every DTO validator built on this file:
 *  - Required fields must be present and of the right type, at every level (nested objects and arrays included).
 *  - An optional field may be absent, `undefined` or `null` (the Spring backends omit nulls, Node omits absent fields); when present it
 *    must still be of the right type.
 *  - Unknown extra fields are ignored. They are never rejected and the validators never copy them anywhere.
 *  - The error carries the DTO name and the PATH only. It NEVER carries the received value (a response can hold question text, answer
 *    keys, tokens or personal data), so it is safe to log.
 */

export class DtoShapeError extends Error {
  constructor(
    public readonly dto: string,
    public readonly path: string,
    public readonly expected: string
  ) {
    super(`${dto}: ${path} must be ${expected}`);
    this.name = 'DtoShapeError';
  }
}

/** Binds a DTO name once, so each reader only needs the value and its path. */
export function dtoReaders(dto: string) {
  const fail = (path: string, expected: string): never => {
    throw new DtoShapeError(dto, path, expected);
  };

  const record = (value: unknown, path: string): Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : fail(path, 'an object');

  const string = (value: unknown, path: string): string =>
    typeof value === 'string' ? value : fail(path, 'a string');

  const number = (value: unknown, path: string): number =>
    typeof value === 'number' && Number.isFinite(value) ? value : fail(path, 'a finite number');

  const boolean = (value: unknown, path: string): boolean =>
    typeof value === 'boolean' ? value : fail(path, 'a boolean');

  const literal = <T extends string>(value: unknown, path: string, ...allowed: readonly T[]): T =>
    typeof value === 'string' && (allowed as readonly string[]).includes(value)
      ? (value as T)
      : fail(path, `one of ${allowed.join(', ')}`);

  const array = <T>(value: unknown, path: string, item: (entry: unknown, entryPath: string) => T): readonly T[] => {
    if (!Array.isArray(value)) return fail(path, 'an array');
    return (value as unknown[]).map((entry, index) => item(entry, `${path}[${index}]`));
  };

  /** Absent, `undefined` or `null` is `undefined`; anything else must satisfy `read`. */
  const optional = <T>(value: unknown, path: string, read: (v: unknown, p: string) => T): T | undefined =>
    value === undefined || value === null ? undefined : read(value, path);

  return { fail, record, string, number, boolean, literal, array, optional };
}
