/**
 * The two looks RhombusKit has until 2.0.
 *
 * `'m3'` is Material 3: button and field shapes, dialog and card text, tooltip and menu
 * colours, motion, and greys and error red in M3's tones. `'classic'` is the look
 * RhombusKit started with, and what an app still gets when it doesn't ask for M3. All of
 * it is CSS in `@rhombuskit/tokens`, switched by `data-profile="m3"` on `<html>`.
 *
 * @deprecated 2.0 removes Classic, which leaves one look. Pass `'m3'` to
 * `provideRhombusProfile()` and drop any switch between the two.
 */
export type RhombusProfile = 'classic' | 'm3';
