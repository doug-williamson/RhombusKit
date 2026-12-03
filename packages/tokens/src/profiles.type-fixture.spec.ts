import { tokens } from './generated/tokens';

/**
 * Type-only fixture: pins `tokens.profiles.m3` to the token names the profile
 * actually sets. The @ts-expect-error lines are validated by
 * `tsc --noEmit -p packages/tokens/tsconfig.spec.json`; Jest transpiles in
 * isolation and does not type-check, so the it() is a no-op.
 */
describe('tokens.profiles.m3 (type fixture)', () => {
  it('keys root and each theme by the names the profile sets', () => {
    const root = tokens.profiles.m3.root;
    const light = tokens.profiles.m3.themes['rhombus-light'];
    const dark = tokens.profiles.m3.themes['rhombus-dark'];

    const ease: string = root['--motion-ease-standard'];
    const buttonShape: string = root['--rhombus-button-shape'];
    const bg: string = light['--bg'];
    const primary: string = dark['--rhombus-sys-primary'];
    void [ease, buttonShape, bg, primary];

    // @ts-expect-error not a token name
    void root['--not-a-token'];
    // @ts-expect-error --bg is retinted per theme, not set at the root
    void root['--bg'];
    // @ts-expect-error slots are set at the root, not per theme
    void light['--rhombus-button-shape'];
    // @ts-expect-error an arbitrary string no longer indexes the profile
    void root[String('--motion-ease-standard')];

    expect(true).toBe(true);
  });
});
