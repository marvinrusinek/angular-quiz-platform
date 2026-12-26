import { spokenSymbolName } from './spoken-symbols';

describe('spokenSymbolName', () => {
  it('names the TypeScript Q1 options (":", ";", "!", "&")', () => {
    expect(spokenSymbolName(':')).toBe('colon');
    expect(spokenSymbolName(';')).toBe('semicolon');
    expect(spokenSymbolName('!')).toBe('exclamation mark');
    expect(spokenSymbolName('&')).toBe('ampersand');
  });

  it('names common punctuation and operator characters', () => {
    expect(spokenSymbolName(',')).toBe('comma');
    expect(spokenSymbolName('.')).toBe('period');
    expect(spokenSymbolName('?')).toBe('question mark');
    expect(spokenSymbolName('=')).toBe('equals sign');
    expect(spokenSymbolName('{}')).toBe('open brace close brace');
    expect(spokenSymbolName('$')).toBe('dollar sign');
    expect(spokenSymbolName('_')).toBe('underscore');
    expect(spokenSymbolName('\\')).toBe('backslash');
  });

  it('names whole operator tokens as one phrase', () => {
    expect(spokenSymbolName('=>')).toBe('arrow');
    expect(spokenSymbolName('===')).toBe('strict equals');
    expect(spokenSymbolName('!==')).toBe('strict not equals');
    expect(spokenSymbolName('&&')).toBe('double ampersand');
    expect(spokenSymbolName('||')).toBe('double pipe');
    expect(spokenSymbolName('?.')).toBe('optional chaining');
    expect(spokenSymbolName('...')).toBe('three dots');
  });

  it('spells an unknown sequence character by character, and names separate pieces one by one', () => {
    expect(spokenSymbolName(':;')).toBe('colon semicolon');
    expect(spokenSymbolName('( )')).toBe('open parenthesis close parenthesis');
    expect(spokenSymbolName('=> ;')).toBe('arrow semicolon');
  });

  it('is a pure function of the text: the same symbol is named the same way wherever it appears (correct or not)', () => {
    expect(spokenSymbolName(' : ')).toBe(spokenSymbolName(':'));
  });

  it('returns null for anything with a letter or a digit, so ordinary options are untouched', () => {
    expect(spokenSymbolName('string')).toBeNull();
    expect(spokenSymbolName('a: b')).toBeNull();
    expect(spokenSymbolName('x => y')).toBeNull();
    expect(spokenSymbolName('42')).toBeNull();
    expect(spokenSymbolName('Option 1')).toBeNull();
    expect(spokenSymbolName('é')).toBeNull();
    expect(spokenSymbolName('日本')).toBeNull();
  });

  it('returns null for empty text and for symbols it cannot name (the text is then used as it is)', () => {
    expect(spokenSymbolName('')).toBeNull();
    expect(spokenSymbolName('   ')).toBeNull();
    expect(spokenSymbolName(null)).toBeNull();
    expect(spokenSymbolName(undefined)).toBeNull();
    expect(spokenSymbolName('✓')).toBeNull();
  });
});
