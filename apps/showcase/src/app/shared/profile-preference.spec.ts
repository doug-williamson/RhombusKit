import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PROFILE_STORAGE_KEY, readStoredProfile, writeStoredProfile } from './profile-preference';

describe('profile preference', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  it('reads a stored m3 profile', () => {
    localStorage.setItem(PROFILE_STORAGE_KEY, 'm3');
    expect(readStoredProfile()).toBe('m3');
  });

  it('reads classic when nothing (or anything else) is stored', () => {
    expect(readStoredProfile()).toBe('classic');
    localStorage.setItem(PROFILE_STORAGE_KEY, 'material');
    expect(readStoredProfile()).toBe('classic');
  });

  it('reads classic when storage throws', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(readStoredProfile()).toBe('classic');
  });

  it('stores m3 and clears the key for classic', () => {
    writeStoredProfile('m3');
    expect(localStorage.getItem(PROFILE_STORAGE_KEY)).toBe('m3');
    writeStoredProfile('classic');
    expect(localStorage.getItem(PROFILE_STORAGE_KEY)).toBeNull();
  });

  it('swallows a storage failure on write', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() => writeStoredProfile('m3')).not.toThrow();
  });

  it("index.html's pre-paint script restores the same key", () => {
    const html = readFileSync(join(__dirname, '../../index.html'), 'utf8');
    const script = html.match(/<script>[^<]*data-profile[^<]*<\/script>/);
    expect(script?.[0]).toContain(`localStorage.getItem('${PROFILE_STORAGE_KEY}')==='m3'`);
  });
});
