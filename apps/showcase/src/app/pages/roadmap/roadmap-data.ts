// The public roadmap, rendered at /roadmap. Kept by hand: when a release's first change
// lands, move its items from `next` to `now`, and take out the release before it. Items
// carry a release, never a date.
//
// Two parallel tracks:
//   • Components  — the components themselves.
//   • Foundations — looks, themes, Angular versions and tooling.
// "Considering" is shaped by the community: requests and upvotes move things up.

const REPO = 'https://github.com/doug-williamson/RhombusKit';

/** Prefilled new-component proposal link for a community-requested component. */
function requestComponentUrl(name: string): string {
  const params = new URLSearchParams({
    template: '3-new-component-proposal.yml',
    title: `[Component]: ${name}`,
    labels: 'new-component,needs-triage',
    name,
  });
  return `${REPO}/issues/new?${params.toString()}`;
}

export interface RoadmapItem {
  title: string;
  detail: string;
  /** Optional short chip: a release (e.g. "v1.22") or a category ("Composite"). */
  tag?: string;
  /** Optional outbound link (an issue, a discussion, or a prefilled request). */
  link?: { label: string; url: string };
}

export interface RoadmapTrack {
  now: RoadmapItem[];
  next: RoadmapItem[];
  considering: RoadmapItem[];
}

export interface Roadmap {
  components: RoadmapTrack;
  foundations: RoadmapTrack;
}

export const ROADMAP: Roadmap = {
  components: {
    now: [
      {
        title: 'Nav list for whole pages',
        detail:
          'Coloured section headings, a layout for a full page of links, and groups that open and close.',
        tag: 'v1.21',
      },
      {
        title: 'Number input, redrawn',
        detail:
          'Round minus and plus buttons inside a Material 3 field, each with a 48px touch area.',
        tag: 'v1.21',
      },
      {
        title: 'Sheets and dialogs',
        detail:
          'Space between their buttons, and content that stays clear of a sheet’s header and footer.',
        tag: 'v1.21',
      },
      {
        title: 'Icons without an icon font',
        detail: 'Every built-in icon is a drawing that ships with the kit, so there is no font to load.',
        tag: 'v1.21',
      },
    ],
    next: [
      {
        title: 'App frame for phones',
        detail:
          'Toasts that clear a bottom bar, sheets that close with the phone’s Back button, and a top app bar that leaves the right room for the notch.',
        tag: 'v1.22',
      },
      {
        title: 'Inputs, touch and lists',
        detail:
          'Keyboard hints on inputs, 48px touch areas on every small control, and list rows that run an action.',
        tag: 'v1.23',
      },
      {
        title: 'Newer Material 3 parts',
        detail:
          'Segmented becomes a connected button group, the slider and progress bar take their current shapes, and components leave Labs for the stable package.',
        tag: 'v2.3',
      },
    ],
    considering: [
      {
        title: 'Command palette',
        detail:
          'A ⌘K quick-action and navigation overlay with fuzzy search, like the one on this site.',
        tag: 'Composite',
        link: { label: 'Request / upvote', url: requestComponentUrl('Command palette') },
      },
      {
        title: 'Tree / virtual scroll',
        detail:
          'A nested, keyboard-navigable tree and a virtualised long list for large data sets.',
        tag: 'Composite',
        link: { label: 'Request / upvote', url: requestComponentUrl('Tree / virtual scroll') },
      },
      {
        title: 'Calendar / scheduler',
        detail:
          'A month and week calendar for scheduling and showing events, beyond the date pickers.',
        tag: 'Composite',
        link: { label: 'Request / upvote', url: requestComponentUrl('Calendar / scheduler') },
      },
      {
        title: 'Data-viz primitives',
        detail:
          'Sparklines and small charts that pair with the Stat card, in your theme’s colours.',
        tag: 'Composite',
        link: { label: 'Request / upvote', url: requestComponentUrl('Data-viz primitives') },
      },
      {
        title: 'Your idea here',
        detail: 'Tell us what you need next. What people request and upvote shapes this column.',
        link: { label: 'Suggest a feature', url: `${REPO}/issues/new/choose` },
      },
    ],
  },
  foundations: {
    now: [
      {
        title: 'Material 3 from the start',
        detail:
          'This site and every new app have the Material 3 look. Classic, the look RhombusKit started with, still works and is deprecated.',
        tag: 'v1.21',
      },
      {
        title: 'Clearer Material 3 colours',
        detail:
          'Form fields with outlines you can see, muted text you can read, and no slate left over from Classic.',
        tag: 'v1.21',
      },
      {
        title: 'Keyboard focus you can see',
        detail: 'A ring on every control you can tab to, tested on every page and every pop-up.',
        tag: 'v1.21',
      },
      {
        title: 'Every change photographed',
        detail:
          'Each pull request is compared with the version before it, picture by picture, and scanned for faint text and off-centre icons.',
        tag: 'v1.21',
      },
    ],
    next: [
      {
        title: 'Material 3 only',
        detail:
          'Classic goes, and ng update tidies up after it. Apps get a smaller first download, and the built-in icons become rounded Material Symbols.',
        tag: 'v2.0',
      },
      {
        title: 'Angular 22',
        detail: 'Works with Angular 21 and 22, so you can upgrade when you are ready.',
        tag: 'v2.1',
      },
      {
        title: 'Six themes',
        detail:
          'Rhombus, Teal, Slate, Sandstone, Forest and Rose, each a full Material 3 palette in light and dark.',
        tag: 'v2.2',
      },
    ],
    considering: [
      {
        title: 'High-contrast theme',
        detail: 'A built-in high-contrast theme pack for low-vision and forced-colors users.',
      },
      {
        title: 'RTL & logical properties',
        detail:
          'A full right-to-left pass: logical properties and dir-aware layout across every component.',
      },
      {
        title: 'DX toolkit',
        detail: 'Schematics that generate pages and forms, editor snippets, and a bundle-size check.',
      },
      {
        title: 'Figma UI kit',
        detail: 'A Figma library that mirrors the components and the token contract.',
        link: { label: 'Track #94', url: `${REPO}/issues/94` },
      },
    ],
  },
};
