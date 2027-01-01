import { Directive, signal } from '@angular/core';

/**
 * Goes around a Material select, and marks it from a click or a tap until the next key. The
 * preset then shows no focus ring on the list's current option. Private to the kit.
 *
 * `:focus-visible` is not enough here. Press a select near its edge, or a paginator's page
 * size, and Material moves focus by script, which a browser can take for the keyboard.
 */
@Directive({
  selector: '[rhombusTapped]',
  standalone: true,
  host: {
    '[class.rhombus-tapped]': 'tapped()',
    '(pointerdown)': 'tapped.set(true)',
    '(keydown)': 'tapped.set(false)',
  },
})
export class RhombusTappedDirective {
  protected readonly tapped = signal(false);
}
