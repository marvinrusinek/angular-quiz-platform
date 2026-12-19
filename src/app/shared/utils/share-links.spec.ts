import { emailShareHref, xShareHref } from './share-links';

const v = { percentage: 80, milestone: 'Forms', shareUrl: 'https://example.test/app/' };

describe('share links (TODO #79)', () => {
  it('the X link is a clean x.com compose URL carrying the score text, hashtag and app URL (no stray whitespace)', () => {
    const href = xShareHref(v);
    expect(href.startsWith('https://x.com/intent/post?text=')).toBe(true);
    expect(href).not.toMatch(/\s/);
    const q = new URL(href).searchParams;
    expect(q.get('text')).toBe('I scored 80/100 on this awesome quiz about Angular Forms. Try to beat my score at');
    expect(q.get('hashtags')).toBe('quiz');
    expect(q.get('url')).toBe('https://example.test/app/');
  });
  it('the e-mail link keeps the subject and body', () => {
    const q = new URL(emailShareHref(v).replace('mailto:', 'http://x/')).searchParams;
    expect(q.get('subject')).toBe('Try to beat my quiz score!');
    expect(q.get('body')).toBe('I scored 80% on this awesome quiz about Angular Forms. Try to beat my score at https://example.test/app/');
  });
});
