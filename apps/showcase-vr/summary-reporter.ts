import { appendFileSync } from 'node:fs';
import type {
  FullResult,
  Reporter,
  TestCase,
  TestError,
  TestResult,
} from '@playwright/test/reporter';
import { LOOKS } from '../showcase-e2e/support/looks';
import { CHANGED, NEW } from './tests/capture';

/**
 * Says what looks different, by component rather than by test, and decides the
 * result: a difference fails the run unless VR_ACCEPT=true. Anything else that
 * goes wrong always fails it.
 */
export default class SummaryReporter implements Reporter {
  private readonly changed = { classic: new Set<string>(), m3: new Set<string>() };
  private readonly added = new Set<string>();
  /** What went wrong, with the photos it stopped. */
  private readonly broken = new Map<string, string[]>();
  private compared = 0;

  printsToStdio(): boolean {
    return true;
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    if (result.annotations.some((a) => a.type === NEW)) {
      this.added.add(test.title);
      return;
    }
    const looks = result.annotations.filter((a) => a.type === CHANGED);
    for (const { description } of looks) {
      this.changed[description?.startsWith('m3-') ? 'm3' : 'classic'].add(test.title);
    }
    if (result.status === 'passed' || (result.status === 'failed' && looks.length)) {
      this.compared += LOOKS.length;
      return;
    }
    const size = test.parent.project()!.name;
    this.stopped(result.error?.message ?? result.status, `${test.title} (${size})`);
  }

  /** Trouble outside any one photo, such as a server that did not start. */
  onError(error: TestError): void {
    this.stopped(error.message ?? 'Unknown error', 'Everything');
  }

  private stopped(message: string, what: string): void {
    const reason = message.split('\n')[0];
    this.broken.set(reason, [...(this.broken.get(reason) ?? []), what]);
  }

  async onEnd(result: FullResult): Promise<{ status: FullResult['status'] } | undefined> {
    const { classic, m3 } = this.changed;
    const differs = classic.size + m3.size > 0;
    const accepted = process.env['VR_ACCEPT'] === 'true';
    const names = (set: Set<string>) => [...set].sort().map((n) => `\`${n}\``).join(', ');
    const headline = differs
      ? `**Looks different${accepted ? ' (accepted)' : ''}**`
      : this.broken.size || !(this.compared + this.added.size)
        ? '**Incomplete, so this says nothing about how it looks**'
        : '**Nothing looks different.**';
    const lines = [
      '## Visual comparison with main',
      '',
      headline,
      '',
      ...(classic.size
        ? [`- **Classic**, which is frozen until it goes in 2.0: ${names(classic)}`]
        : []),
      ...(m3.size ? [`- **M3**: ${names(m3)}`] : []),
      ...(this.added.size ? [`- **Not on main, so nothing to compare**: ${names(this.added)}`] : []),
      ...(this.broken.size ? ['', '**Could not be compared**', ''] : []),
      ...[...this.broken].map(([reason, photos]) => {
        const more = photos.length > 3 ? ` and ${photos.length - 3} more` : '';
        return `- ${photos.slice(0, 3).join(', ')}${more}: ${reason}`;
      }),
      '',
      `${this.compared} photos compared.`,
      ...(differs && !accepted
        ? [
            '',
            process.env['CI']
              ? 'Download `visual-report` from this run and open `index.html` to see each one before and after. If they are intended, add the `visual-change` label to the pull request.'
              : 'See each one before and after: `corepack pnpm exec playwright show-report tmp/vr/report`',
          ]
        : []),
    ];
    console.log(`\n${lines.join('\n')}\n`);
    const file = process.env['GITHUB_STEP_SUMMARY'];
    if (file) appendFileSync(file, `${lines.join('\n')}\n`);
    if (accepted && differs && result.status === 'failed' && !this.broken.size) {
      return { status: 'passed' };
    }
    return undefined;
  }
}
