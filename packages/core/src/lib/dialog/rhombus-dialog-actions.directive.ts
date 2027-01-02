import { Directive } from '@angular/core';

/**
 * `[rhombusDialogActions]` — marks the footer action row projected into
 * `<rhombus-dialog>`. A semantic slot marker (mirrors the app-shell slot
 * directives); it carries no behaviour of its own.
 *
 * Put it on a `<div>` around the buttons. The footer spaces them, and wraps them
 * when they run out of room. To stack them, give the `<div>`
 * `flex-direction: column; align-items: flex-end`.
 *
 * ```html
 * <rhombus-dialog [title]="'Delete item?'">
 *   <p>This cannot be undone.</p>
 *   <div rhombusDialogActions>
 *     <rhombus-button appearance="text" (click)="ref.close(false)">Cancel</rhombus-button>
 *     <rhombus-button variant="danger" (click)="ref.close(true)">Delete</rhombus-button>
 *   </div>
 * </rhombus-dialog>
 * ```
 */
@Directive({
  selector: '[rhombusDialogActions]',
  standalone: true,
})
export class RhombusDialogActionsDirective {}
