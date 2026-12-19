import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SummaryIconsComponent } from './summary-icons.component';

describe('SummaryIconsComponent', () => {
  let fixture: ComponentFixture<SummaryIconsComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(SummaryIconsComponent);
    fixture.detectChanges();
  });

  it('keeps the three sharing links focusable and named by aria-label', () => {
    const links = Array.from(
      fixture.nativeElement.querySelectorAll('a')
    ) as HTMLAnchorElement[];
    expect(links.map((a) => a.getAttribute('aria-label'))).toEqual([
      'Print',
      'E-mail',
      'Share on X'
    ]);
    links.forEach((a) => expect(a.hasAttribute('href')).toBe(true));
  });

  it('renders print and e-mail as Material Icons ligatures and the share link as the X logo', () => {
    const glyphs = Array.from(
      fixture.nativeElement.querySelectorAll('a i.material-icons')
    ) as HTMLElement[];
    expect(glyphs.map((g) => g.textContent?.trim())).toEqual([
      'print',
      'email'
    ]); // TODO #79: the share link is the X logo (an inline SVG), not a ligature
    const x = fixture.nativeElement.querySelector('a svg.x-logo') as SVGElement;
    expect(x.getAttribute('aria-hidden')).toBe('true');
    glyphs.forEach((g) => expect(g.getAttribute('aria-hidden')).toBeNull());
  });

  it('tags a link with the keyboard-focus class only when focus follows a keyboard event, not programmatic focus', async () => {
    await fixture.whenStable();
    const [print, email] = Array.from(
      fixture.nativeElement.querySelectorAll('a')
    ) as HTMLAnchorElement[];
    document.body.appendChild(fixture.nativeElement);

    print.focus();
    expect(print.classList.contains('cdk-program-focused')).toBe(true);
    expect(print.classList.contains('cdk-keyboard-focused')).toBe(false);

    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })
    );
    email.focus();
    expect(email.classList.contains('cdk-keyboard-focused')).toBe(true);
    fixture.nativeElement.remove();
  });
});
