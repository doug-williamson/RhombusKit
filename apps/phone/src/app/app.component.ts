import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MatChipsModule } from '@angular/material/chips';
import {
  MenuItem,
  RhombusAppShellComponent,
  RhombusAutocompleteComponent,
  RhombusBottomNavComponent,
  RhombusBottomNavItem,
  RhombusButtonComponent,
  RhombusCardComponent,
  RhombusCheckboxComponent,
  RhombusChipDirective,
  RhombusChipGroupDirective,
  RhombusCodeBlockComponent,
  RhombusEmptyStateComponent,
  RhombusIconComponent,
  RhombusInputComponent,
  RhombusNavListComponent,
  RhombusNavSection,
  RhombusNumberInputComponent,
  RhombusOverflowMenuComponent,
  RhombusRadioGroupComponent,
  RhombusSegmentedComponent,
  RhombusSelectComponent,
  RhombusSelectionListComponent,
  RhombusSheetActionsDirective,
  RhombusSheetCloseDirective,
  RhombusSheetComponent,
  RhombusSheetService,
  RhombusShellBottomNavDirective,
  RhombusSliderComponent,
  RhombusSwitchComponent,
  RhombusTagInputComponent,
  RhombusToastService,
} from '@rhombuskit/core';
import { RhombusFabComponent, RhombusIconToggleComponent } from '@rhombuskit/core/labs';

@Component({
  selector: 'app-edit-sheet',
  standalone: true,
  imports: [
    RhombusButtonComponent,
    RhombusInputComponent,
    RhombusSheetActionsDirective,
    RhombusSheetCloseDirective,
    RhombusSheetComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <rhombus-sheet title="Edit item">
      <!-- Long enough for the button to scroll behind the header and the footer. -->
      @for (label of ['Name', 'Brand', 'Color', 'Size', 'Price', 'Store']; track label) {
        <rhombus-input [label]="label" />
      }
      <rhombus-button appearance="outlined">Add a photo</rhombus-button>
      @for (label of ['Season', 'Fabric', 'Weight', 'Barcode', 'Notes', 'Link']; track label) {
        <rhombus-input [label]="label" />
      }
      <div rhombusSheetActions>
        <rhombus-button appearance="text" rhombusSheetClose>Cancel</rhombus-button>
        <rhombus-button rhombusSheetClose>Save</rhombus-button>
      </div>
    </rhombus-sheet>
  `,
})
class EditSheetComponent {}

/**
 * The kit as a phone app sees it: a bottom bar, one of each common control, and
 * no icon font. Tests open it at 390x844 (apps/showcase-e2e/phone).
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    MatChipsModule,
    RhombusAppShellComponent,
    RhombusAutocompleteComponent,
    RhombusBottomNavComponent,
    RhombusButtonComponent,
    RhombusCardComponent,
    RhombusCheckboxComponent,
    RhombusChipDirective,
    RhombusChipGroupDirective,
    RhombusCodeBlockComponent,
    RhombusEmptyStateComponent,
    RhombusFabComponent,
    RhombusIconComponent,
    RhombusIconToggleComponent,
    RhombusInputComponent,
    RhombusNavListComponent,
    RhombusNumberInputComponent,
    RhombusOverflowMenuComponent,
    RhombusRadioGroupComponent,
    RhombusSegmentedComponent,
    RhombusSelectComponent,
    RhombusSelectionListComponent,
    RhombusShellBottomNavDirective,
    RhombusSliderComponent,
    RhombusSwitchComponent,
    RhombusTagInputComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <rhombus-app-shell navMode="bottom">
      <span shellBrand>Phone app</span>
      <rhombus-bottom-nav
        shellBottomNav
        [items]="tabs"
        [activeId]="tab()"
        (activeChange)="tab.set($event)"
      />

      <div class="screen">
        @switch (tab()) {
          @case ('buttons') {
            <rhombus-button>Filled</rhombus-button>
            <rhombus-button appearance="tonal">Tonal</rhombus-button>
            <rhombus-button appearance="elevated">Elevated</rhombus-button>
            <rhombus-button appearance="outlined">Outlined</rhombus-button>
            <rhombus-button appearance="text">Text</rhombus-button>
            <rhombus-button variant="secondary">Secondary</rhombus-button>
            <rhombus-button variant="danger">Danger</rhombus-button>
            <rhombus-button leadingIcon="edit">Leading icon</rhombus-button>
            <rhombus-button trailingIcon="chevron_right">Trailing icon</rhombus-button>
            <rhombus-button href="#link">Link</rhombus-button>
            <rhombus-button variant="ghost" iconButton ariaLabel="Edit">
              <rhombus-icon name="edit" />
            </rhombus-button>
            <rhombus-icon-toggle icon="star" ariaLabel="Favorite" />
            <rhombus-icon-toggle icon="star" variant="outlined" ariaLabel="Pinned" />
            <rhombus-fab icon="add" ariaLabel="Add" />
          }
          @case ('fields') {
            <rhombus-input label="Name" />
            <rhombus-input placeholder="No label" />
            <rhombus-input label="Email" [control]="email" />
            <rhombus-select label="Size" [options]="sizes" />
            <rhombus-autocomplete label="City" [options]="cities" />
            <rhombus-number-input label="Quantity" [value]="2" />
            <rhombus-input label="Search"><rhombus-icon matIconPrefix name="search" /></rhombus-input>
            <rhombus-input label="Code">
              <rhombus-button matIconSuffix variant="ghost" iconButton ariaLabel="Clear code">
                <rhombus-icon name="delete" />
              </rhombus-button>
            </rhombus-input>
            <rhombus-number-input label="Price" [value]="9"><span matTextPrefix>$</span></rhombus-number-input>
            <rhombus-autocomplete label="Discount"><span matTextSuffix>%</span></rhombus-autocomplete>
            <rhombus-tag-input label="Tags" [tags]="tags" />
            <rhombus-segmented ariaLabel="View" [options]="views" value="day" />
            <rhombus-switch label="Notify me" />
            <rhombus-checkbox label="Gift wrap" />
            <rhombus-radio-group label="Delivery" [options]="delivery" value="home" />
            <rhombus-slider ariaLabel="Volume" [value]="40" />
            <mat-chip-listbox rhombusChipGroup selection="single" aria-label="Color">
              <mat-chip-option rhombusChip value="red">Red</mat-chip-option>
              <mat-chip-option rhombusChip value="blue">Blue</mat-chip-option>
              <mat-chip-option rhombusChip value="long" class="narrow">
                A color with a very long name
              </mat-chip-option>
            </mat-chip-listbox>
          }
          @case ('lists') {
            <rhombus-card>
              <div class="row">
                <strong>Running shoes</strong>
                <rhombus-overflow-menu [items]="actions" />
              </div>
              <p>Size 42, blue.</p>
            </rhombus-card>
            <rhombus-selection-list ariaLabel="Stores" [options]="stores" />
            <rhombus-empty-state
              heading="Nothing here yet"
              body="Add something to see it."
              ctaLabel="Add item"
            />
            <rhombus-code-block [code]="code" language="json" />
          }
          @case ('overlays') {
            <rhombus-button (click)="sheets.open(sheet, { side: 'bottom' })">Open sheet</rhombus-button>
            <rhombus-button (click)="toasts.show({ message: 'Item saved', action: 'Undo' })">
              Show toast
            </rhombus-button>
          }
          @case ('more') {
            <rhombus-nav-list class="edge" appearance="list" ariaLabel="More" [sections]="more" />
          }
        }
      </div>
    </rhombus-app-shell>
  `,
  styles: `
    .screen {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 1rem;
      padding: 1rem;
    }

    .screen
      > :is(
        rhombus-input,
        rhombus-select,
        rhombus-autocomplete,
        rhombus-number-input,
        rhombus-tag-input,
        rhombus-card,
        rhombus-selection-list,
        rhombus-empty-state,
        rhombus-code-block
      ) {
      flex: 1 1 100%;
    }

    /* Out to the edges, past the screen's own margin. */
    .screen > .edge {
      flex: 1 1 100%;
      margin-inline: -1rem;
    }

    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .narrow {
      max-width: 140px;
    }
  `,
})
export class AppComponent {
  protected readonly sheets = inject(RhombusSheetService);
  protected readonly toasts = inject(RhombusToastService);
  protected readonly sheet = EditSheetComponent;

  protected readonly tab = signal('buttons');
  protected readonly tabs: RhombusBottomNavItem[] = [
    { id: 'buttons', label: 'Buttons', icon: 'touch' },
    { id: 'fields', label: 'Fields', icon: 'fields' },
    { id: 'lists', label: 'Lists', icon: 'list' },
    { id: 'overlays', label: 'Overlays', icon: 'layers' },
    { id: 'more', label: 'More', icon: 'dots' },
  ];

  protected readonly email = new FormControl('', [Validators.required, Validators.email]);
  protected readonly sizes = ['Small', 'Medium', 'Large'].map((label) => ({ label, value: label }));
  protected readonly cities = ['Lisbon', 'London', 'Lyon'].map((label) => ({ label, value: label }));
  protected readonly views = [
    { label: 'Day', value: 'day' },
    { label: 'Week', value: 'week' },
  ];
  protected readonly delivery = [
    { label: 'Home', value: 'home' },
    { label: 'Store', value: 'store' },
  ];
  protected readonly stores = ['Downtown', 'Airport', 'Harbor'].map((label) => ({
    label,
    value: label,
  }));
  protected readonly tags = ['Sale', 'Gift'];
  protected readonly code = '{ "size": 42 }';
  protected readonly more: RhombusNavSection[] = [
    {
      heading: 'Account',
      items: [
        { label: 'Profile', icon: 'person', href: '#profile', trailingIcon: 'chevron_right' },
        { label: 'Settings', icon: 'fields', href: '#settings', trailingIcon: 'chevron_right' },
      ],
    },
    {
      heading: 'Support',
      items: [
        { label: "What's new", icon: 'star', href: '#new', badge: 'dot', trailingIcon: 'chevron_right' },
        { label: 'Help', icon: 'search', href: '#help', trailingIcon: 'chevron_right' },
      ],
    },
    {
      heading: 'Legal',
      items: [
        {
          label: 'Terms of use, privacy and how we use your health data',
          icon: 'list',
          href: '#terms',
          trailingIcon: 'chevron_right',
        },
      ],
    },
  ];
  protected readonly actions: MenuItem[] = [
    { label: 'Edit', icon: 'edit' },
    { label: 'Open', icon: 'chevron_right', routerLink: '/' },
    { label: 'Help', icon: 'search', href: '#help' },
    { label: 'Delete', icon: 'delete', variant: 'danger', dividerBefore: true },
  ];
}
