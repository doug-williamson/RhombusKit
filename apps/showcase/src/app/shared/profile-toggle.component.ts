import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  RhombusProfileService,
  RhombusSegmentedComponent,
  type RhombusProfile,
  type SegmentOption,
} from '@rhombuskit/core';
import { writeStoredProfile } from './profile-preference';

/**
 * Classic / M3 switch for the whole showcase. Drives `RhombusProfileService`,
 * so the profile changes in place without a reload, and persists the choice.
 */
@Component({
  selector: 'app-profile-toggle',
  standalone: true,
  imports: [RhombusSegmentedComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <rhombus-segmented
      size="sm"
      ariaLabel="Visual profile"
      [options]="options"
      [value]="profile.profile()"
      (valueChange)="select($event)"
    />
  `,
})
export class ProfileToggleComponent {
  protected readonly profile = inject(RhombusProfileService);

  protected readonly options: SegmentOption<RhombusProfile>[] = [
    { value: 'classic', label: 'Classic' },
    { value: 'm3', label: 'M3' },
  ];

  protected select(value: RhombusProfile | RhombusProfile[] | null): void {
    if (value !== 'classic' && value !== 'm3') return;
    this.profile.profile.set(value);
    writeStoredProfile(value);
  }
}
