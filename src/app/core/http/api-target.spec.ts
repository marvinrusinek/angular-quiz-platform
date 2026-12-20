import { HttpContext } from '@angular/common/http';

import { API_TARGET, apiContext, matchBackendUrl } from '@core/http/api-target';

describe('API_TARGET and apiContext', () => {
  it('defaults to null: an untagged request carries no target', () => {
    expect(new HttpContext().get(API_TARGET)).toBeNull();
  });

  it('apiContext sets the target for each backend', () => {
    expect(apiContext('node').get(API_TARGET)).toBe('node');
    expect(apiContext('spring').get(API_TARGET)).toBe('spring');
  });
});

describe('matchBackendUrl (parsed origin + path boundary, never a string prefix)', () => {
  const NODE = 'https://api.example.com/api';
  const SPRING = 'https://interview.example.com/api';

  describe('requests that ARE inside the backend', () => {
    it('returns the path below the base for both backends', () => {
      expect(matchBackendUrl(`${NODE}/quizzes/di/check`, NODE)).toBe(
        '/quizzes/di/check'
      );
      expect(
        matchBackendUrl(`${SPRING}/interview-sessions/is_1/submit`, SPRING)
      ).toBe('/interview-sessions/is_1/submit');
    });

    it('drops the query string and the fragment (they can carry sensitive values)', () => {
      expect(
        matchBackendUrl(`${NODE}/quizzes/x/check?token=secret#frag`, NODE)
      ).toBe('/quizzes/x/check');
    });

    it('the base path itself, with or without a trailing slash, is "/"', () => {
      expect(matchBackendUrl(NODE, NODE)).toBe('/');
      expect(matchBackendUrl(`${NODE}/`, NODE)).toBe('/');
      expect(matchBackendUrl(NODE, `${NODE}/`)).toBe('/');
    });

    it('a local development base with a port', () => {
      expect(
        matchBackendUrl(
          'http://localhost:3000/api/quizzes',
          'http://localhost:3000/api'
        )
      ).toBe('/quizzes');
    });

    it('a base at the origin root contains every path of that origin', () => {
      expect(
        matchBackendUrl(
          'https://api.example.com/a/b',
          'https://api.example.com'
        )
      ).toBe('/a/b');
    });

    it('is case-insensitive about the host and normalises default ports', () => {
      expect(
        matchBackendUrl('https://API.Example.com:443/api/quizzes', NODE)
      ).toBe('/quizzes');
    });

    it('a relative base and a relative URL are resolved against the page', () => {
      expect(matchBackendUrl('/api/quizzes', '/api')).toBe('/quizzes');
    });
  });

  describe('deceptive prefixes and other destinations are NOT inside the backend', () => {
    const outside: readonly [string, string][] = [
      [
        'a host that merely starts with the base host',
        'https://api.example.com.evil.test/api/quizzes'
      ],
      [
        'user-info that looks like the host',
        'https://api.example.com@evil.test/api/quizzes'
      ],
      [
        'user-info with the real host after it',
        'https://evil.test@api.example.com.evil.test/api/quizzes'
      ],
      ['a different port', 'https://api.example.com:8443/api/quizzes'],
      [
        'a different scheme (http against an https base)',
        'http://api.example.com/api/quizzes'
      ],
      [
        'a sibling path that shares the prefix',
        'https://api.example.com/api-evil/quizzes'
      ],
      [
        'a longer path segment with the same start',
        'https://api.example.com/apis'
      ],
      ['a parent path', 'https://api.example.com/'],
      [
        'a dot-dot escape out of the base',
        'https://api.example.com/api/../admin'
      ],
      ['an encoded dot-dot escape', 'https://api.example.com/api/%2e%2e/admin'],
      ['a different host entirely', 'https://cdn.example.com/some-asset.json'],
      [
        'the other backend',
        'https://interview.example.com/api/interview-sessions'
      ]
    ];
    for (const [label, url] of outside) {
      it(`rejects ${label}`, () => {
        expect(matchBackendUrl(url, NODE)).toBeNull();
      });
    }

    it('rejects non-http(s) schemes', () => {
      for (const url of [
        'data:text/plain,hello',
        'file:///api/quizzes',
        'javascript:alert(1)',
        'blob:https://api.example.com/1'
      ]) {
        expect(matchBackendUrl(url, NODE)).toBeNull();
      }
    });
  });

  describe('unset or unusable input', () => {
    it('an unset (empty) base matches nothing, never every URL', () => {
      expect(matchBackendUrl(`${NODE}/quizzes`, '')).toBeNull();
      expect(matchBackendUrl('/anything', '')).toBeNull();
      expect(matchBackendUrl('https://anywhere.test/x', '')).toBeNull();
    });

    it('an empty URL matches nothing', () => {
      expect(matchBackendUrl('', NODE)).toBeNull();
    });

    it('an unparsable URL or base matches nothing instead of throwing', () => {
      expect(matchBackendUrl('http://', NODE)).toBeNull();
      expect(matchBackendUrl(`${NODE}/x`, 'http://')).toBeNull();
    });
  });
});
