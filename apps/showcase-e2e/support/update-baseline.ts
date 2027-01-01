import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';

const BASELINE = join(__dirname, '..', 'm3-quality.baseline.json');

/**
 * Saves what m3-quality.spec.ts found as the new list of known problems. A
 * reporter, because it sees every page whichever worker ran it. Pages that did
 * not run keep what they had.
 */
export default class UpdateBaseline implements Reporter {
  private readonly list: Record<string, unknown> = JSON.parse(readFileSync(BASELINE, 'utf8'));
  private readonly failed: string[] = [];

  onTestEnd(test: TestCase, result: TestResult): void {
    const found = result.attachments.find((a) => a.name === 'problems')?.body?.toString();
    if (!found) {
      if (result.status !== 'passed') this.failed.push(test.title);
    } else if (found === '{}') {
      delete this.list[test.title];
    } else {
      this.list[test.title] = JSON.parse(found);
    }
  }

  async onEnd(): Promise<{ status: FullResult['status'] }> {
    const sorted = Object.fromEntries(
      Object.entries(this.list).sort(([a], [b]) => a.localeCompare(b)),
    );
    // One line per problem, so the file reads as the list it is.
    const text = JSON.stringify(sorted, null, 2).replace(
      /\{\s+((?:"[\w-]+": [\d.]+,?\s+)+)\}/g,
      (_, themes: string) => `{ ${themes.trim().replace(/\s+/g, ' ')} }`,
    );
    writeFileSync(BASELINE, `${text}\n`);
    console.log(`Saved ${BASELINE}`);
    if (this.failed.length) console.error(`Could not check: ${this.failed.join(', ')}`);
    return { status: this.failed.length ? 'failed' : 'passed' };
  }
}
