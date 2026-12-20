import { Injector } from '@angular/core';

import { openImagePreview } from './open-image-preview';

describe('openImagePreview (TODO #19)', () => {
  const data = { title: 'Dependency Injection', imageUrl: 'assets/images/dependency-injection.webp' };

  const makeInjector = (open: jest.Mock): Injector =>
    ({ get: () => ({ open }) }) as unknown as Injector;

  // closes at once, so the module's "already open" guard is released between tests
  const afterClosed = () => ({ subscribe: (fn: () => void) => fn() });

  it('opens the dialog focused on its title (first heading), restoring focus to the originating button, with GSAP as the only animation', async () => {
    const open = jest.fn().mockReturnValue({ afterClosed });
    const trigger = document.createElement('button');
    await openImagePreview(makeInjector(open), data, trigger);
    expect(open).toHaveBeenCalledTimes(1);
    const [, config] = open.mock.calls[0];
    expect(config.data).toBe(data);
    expect(config.autoFocus).toBe('first-heading'); // the CDK focuses the title once, on open
    expect(config.restoreFocus).toBe(trigger); // focus returns to the zoom button
    expect(config.disableClose).toBe(true); // every dismissal plays the GSAP exit first
    expect(config.enterAnimationDuration).toBe(0);
    expect(config.exitAnimationDuration).toBe(0);
    expect(config.maxWidth).toBe('90vw');
    expect(config.maxHeight).toBe('90vh');
    expect(config.backdropClass).toEqual(expect.arrayContaining(['cdk-overlay-dark-backdrop', 'image-preview-backdrop']));
  });

  it('ignores a second call while the first dialog is still open, and allows a new one after it closed', async () => {
    let closed: () => void = () => undefined;
    const open = jest.fn().mockReturnValue({ afterClosed: () => ({ subscribe: (fn: () => void) => (closed = fn) }) });
    const injector = makeInjector(open);
    await openImagePreview(injector, data, null);
    await openImagePreview(injector, data, null);
    expect(open).toHaveBeenCalledTimes(1);
    closed();
    await openImagePreview(injector, data, null);
    expect(open).toHaveBeenCalledTimes(2);
  });
});
