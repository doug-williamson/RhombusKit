import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RHOMBUS_PROFILE } from './rhombus-profile.tokens';
import { PROFILE_ATTRIBUTE, RhombusProfileService } from './rhombus-profile.service';

/**
 * Service-level behaviour: the seed value, the synchronous first write, and the
 * runtime signal → attribute path. (The providers spec must never name this
 * class; this one injects it directly because it tests the service's contract.)
 */
describe('RhombusProfileService', () => {
  const html = () => document.documentElement;

  beforeEach(() => {
    html().removeAttribute(PROFILE_ATTRIBUTE);
    TestBed.resetTestingModule();
  });

  afterAll(() => html().removeAttribute(PROFILE_ATTRIBUTE));

  it("defaults to 'classic' and writes no attribute", () => {
    const service = TestBed.inject(RhombusProfileService);
    expect(service.profile()).toBe('classic');
    expect(html().hasAttribute(PROFILE_ATTRIBUTE)).toBe(false);
  });

  // A component that varies by profile (the segmented checkmark) injects the
  // service, so it is built in apps that never called provideRhombusProfile().
  // There it must adopt the page's own attribute and write nothing until set.
  it('without a provider, adopts a hand-set m3 and leaves the attribute alone', () => {
    html().setAttribute(PROFILE_ATTRIBUTE, 'm3');
    const service = TestBed.inject(RhombusProfileService);
    TestBed.flushEffects();
    expect(service.profile()).toBe('m3');
    expect(html().getAttribute(PROFILE_ATTRIBUTE)).toBe('m3');
  });

  it('without a provider, writes nothing until the signal is set', () => {
    html().setAttribute(PROFILE_ATTRIBUTE, 'custom');
    const service = TestBed.inject(RhombusProfileService);
    TestBed.flushEffects();
    expect(service.profile()).toBe('classic');
    expect(html().getAttribute(PROFILE_ATTRIBUTE)).toBe('custom');

    service.profile.set('m3');
    TestBed.flushEffects();
    expect(html().getAttribute(PROFILE_ATTRIBUTE)).toBe('m3');
  });

  it('writes the attribute synchronously on construction, before any effect flush', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: RHOMBUS_PROFILE, useValue: 'm3' }],
    });
    TestBed.inject(RhombusProfileService);
    // No detectChanges()/flushEffects() between construction and this assertion:
    // a prerendered document must not depend on effect scheduling.
    expect(html().getAttribute(PROFILE_ATTRIBUTE)).toBe('m3');
  });

  it('follows the signal at runtime, removing the attribute for classic', () => {
    const service = TestBed.inject(RhombusProfileService);
    service.profile.set('m3');
    TestBed.flushEffects();
    expect(html().getAttribute(PROFILE_ATTRIBUTE)).toBe('m3');

    service.profile.set('classic');
    TestBed.flushEffects();
    expect(html().hasAttribute(PROFILE_ATTRIBUTE)).toBe(false);
  });

  it('writes through the injected DOCUMENT, not the document global', () => {
    // No isPlatformBrowser guard: the bootstrap profile is known at prerender,
    // so writing it through the injected document bakes it into the HTML.
    const fake = document.implementation.createHTMLDocument('stand-in');
    TestBed.configureTestingModule({
      providers: [
        { provide: RHOMBUS_PROFILE, useValue: 'm3' },
        { provide: DOCUMENT, useValue: fake },
      ],
    });
    TestBed.inject(RhombusProfileService);

    expect(fake.documentElement.getAttribute(PROFILE_ATTRIBUTE)).toBe('m3');
    expect(html().hasAttribute(PROFILE_ATTRIBUTE)).toBe(false);
  });
});
