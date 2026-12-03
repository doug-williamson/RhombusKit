import { Component, EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MAT_BUTTON_TOGGLE_DEFAULT_OPTIONS } from '@angular/material/button-toggle';
import { provideRhombusProfile } from './rhombus-profile.providers';

/**
 * THE PROVIDER-WIRING GATE (same rule as the density providers spec).
 *
 * This file must never import or inject the profile service. Root services are
 * built lazily, so a provider that only registered a token would leave the
 * attribute unwritten, and a test that injected the service by hand would
 * construct it and hide that. These tests drive only the public path: register
 * the provider, render a component, assert the DOM.
 */
@Component({ standalone: true, template: '' })
class HostComponent {}

describe('provideRhombusProfile', () => {
  const html = () => document.documentElement;

  beforeEach(() => {
    html().removeAttribute('data-profile');
    TestBed.resetTestingModule();
  });

  afterAll(() => html().removeAttribute('data-profile'));

  /** Bootstrap through the public surface only — never inject the service. */
  function bootstrap(providers: unknown[] = []) {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: providers as never[],
    });
    TestBed.createComponent(HostComponent).detectChanges();
  }

  it('writes data-profile="m3" onto <html> without anything injecting the service', () => {
    bootstrap([provideRhombusProfile('m3')]);
    expect(html().getAttribute('data-profile')).toBe('m3');
  });

  it("writes no attribute for 'classic', so no profile block matches", () => {
    html().setAttribute('data-profile', 'm3'); // e.g. left by a pre-paint script
    bootstrap([provideRhombusProfile('classic')]);
    expect(html().hasAttribute('data-profile')).toBe(false);
  });

  it('writes nothing when the provider is absent', () => {
    bootstrap();
    expect(html().hasAttribute('data-profile')).toBe(false);
  });

  it("leaves a consumer's own button-toggle defaults in place", () => {
    // Ruling R14: the segmented control binds its checkmark from the profile
    // signal, so the provider must not replace a consumer's options object.
    // Registered first, so a later provider of the token would win.
    const own = { hideSingleSelectionIndicator: true };
    bootstrap([{ provide: MAT_BUTTON_TOGGLE_DEFAULT_OPTIONS, useValue: own }, provideRhombusProfile('m3')]);
    expect(TestBed.inject(MAT_BUTTON_TOGGLE_DEFAULT_OPTIONS)).toBe(own);
  });

  describe('dev-mode diagnostics', () => {
    let warn: jest.SpyInstance;

    beforeEach(() => {
      warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => warn.mockRestore());

    it('does not warn for a correct bootstrap registration', () => {
      bootstrap([provideRhombusProfile('m3')]);
      expect(warn).not.toHaveBeenCalled();
    });

    it('warns when the profile cannot reach the root service', () => {
      // A child environment injector resolves RHOMBUS_PROFILE to its own 'm3',
      // while the root service is seeded 'classic' from the root injector: the
      // profile is silently ignored, which is what the mismatch detects.
      bootstrap();
      createEnvironmentInjector([provideRhombusProfile('m3')], TestBed.inject(EnvironmentInjector));
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('registered in a child'));
      expect(html().hasAttribute('data-profile')).toBe(false);
    });
  });
});
