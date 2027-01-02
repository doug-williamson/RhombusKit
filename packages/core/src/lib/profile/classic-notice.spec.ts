import { Component, type EnvironmentProviders } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRhombusIcons } from '../icon/rhombus-icon.providers';
import { provideRhombusProfile } from './rhombus-profile.providers';

@Component({ selector: 'rhombus-notice-host', standalone: true, template: '' })
class HostComponent {}

describe('the notice that Classic is going', () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    document.documentElement.removeAttribute('data-profile');
  });

  afterEach(() => {
    warn.mockRestore();
    document.documentElement.removeAttribute('data-profile');
  });

  /** Starts an app for real, because that is what the notice waits for. */
  async function start(...providers: EnvironmentProviders[]) {
    document.body.innerHTML = '<rhombus-notice-host></rhombus-notice-host>';
    const app = await bootstrapApplication(HostComponent, { providers });
    app.destroy();
  }

  it('tells an app that never chose a look, once', async () => {
    await start(provideRhombusIcons({}), provideRhombusIcons({}));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('Classic look, which is deprecated and goes in 2.0');
    expect(warn.mock.calls[0][0]).toContain("provideRhombusProfile('m3')");
  });

  it('says nothing to an app that named either look', async () => {
    await start(provideRhombusIcons({}), provideRhombusProfile('m3'));
    await start(provideRhombusIcons({}), provideRhombusProfile('classic'));
    expect(warn).not.toHaveBeenCalled();
  });

  it('says nothing when the page sets data-profile itself', async () => {
    document.documentElement.setAttribute('data-profile', 'm3');
    await start(provideRhombusIcons({}));
    expect(warn).not.toHaveBeenCalled();
  });

  it("stays out of an app's unit tests", () => {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideRhombusIcons({})],
    });
    TestBed.createComponent(HostComponent).detectChanges();
    expect(warn).not.toHaveBeenCalled();
  });
});
