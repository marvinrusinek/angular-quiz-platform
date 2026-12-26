/**
 * Spoken names for answer text that is ONLY punctuation or operators (":", ";", "!", "&", "=>", "&&" ...).
 *
 * A screen reader's punctuation setting decides whether a bare symbol is spoken at all, and Narrator often skips ":" and ";", so an option
 * whose entire text is a symbol was announced as just its number. The accessible name (never the visible text, the stored text or the
 * value sent to the backend) spells such text out instead. It is a pure function of the text, so every option of a question is
 * formatted the same way, correct or not, and nothing about the answer is revealed.
 */

/** Whole operator tokens that are spoken as one word or phrase. */
const TOKEN_NAMES: Readonly<Record<string, string>> = {
  '===': 'strict equals',
  '!==': 'strict not equals',
  '==': 'double equals',
  '!=': 'not equals',
  '<=': 'less than or equal to',
  '>=': 'greater than or equal to',
  '=>': 'arrow',
  '->': 'right arrow',
  '&&': 'double ampersand',
  '||': 'double pipe',
  '??': 'double question mark',
  '?.': 'optional chaining',
  '...': 'three dots',
  '++': 'double plus',
  '--': 'double minus',
  '::': 'double colon',
  '//': 'double slash'
};

/** Single characters. */
const CHAR_NAMES: Readonly<Record<string, string>> = {
  ':': 'colon',
  ';': 'semicolon',
  '!': 'exclamation mark',
  '&': 'ampersand',
  ',': 'comma',
  '.': 'period',
  '?': 'question mark',
  '=': 'equals sign',
  '+': 'plus',
  '-': 'minus',
  '*': 'asterisk',
  '/': 'slash',
  '\\': 'backslash',
  '|': 'pipe',
  '^': 'caret',
  '~': 'tilde',
  '<': 'less than',
  '>': 'greater than',
  '(': 'open parenthesis',
  ')': 'close parenthesis',
  '[': 'open bracket',
  ']': 'close bracket',
  '{': 'open brace',
  '}': 'close brace',
  '#': 'hash',
  $: 'dollar sign',
  '%': 'percent',
  '@': 'at sign',
  _: 'underscore',
  '`': 'backtick',
  "'": 'apostrophe',
  '"': 'quotation mark'
};

/**
 * The spoken form of text that contains no letter or digit, or null when the text is not symbol-only (or nothing in it can be named).
 * Whitespace-separated pieces are named one by one; a piece that is a known operator token is spoken as that token, any other piece
 * character by character. A character with no name is kept as it is.
 */
export function spokenSymbolName(text: string | null | undefined): string | null {
  const value = (text ?? '').trim();
  if (!value || /[\p{L}\p{N}]/u.test(value)) return null;

  let named = false;
  const spoken = value
    .split(/\s+/)
    .map((piece) => {
      const token = TOKEN_NAMES[piece];
      if (token) {
        named = true;
        return token;
      }
      return Array.from(piece)
        .map((ch) => {
          const name = CHAR_NAMES[ch];
          if (name) named = true;
          return name ?? ch;
        })
        .join(' ');
    })
    .join(' ');

  return named ? spoken : null;
}
