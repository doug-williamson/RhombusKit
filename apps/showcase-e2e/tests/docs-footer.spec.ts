import { expect, test, type Page } from '@playwright/test';

/** The docs site's own footer: who makes the kit, its licence and the Sponsor link. */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const openFooter = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto('/components/divider', { waitUntil: 'networkidle' });
  return page.getByRole('contentinfo').evaluate((footer) => {
    const box = (selector: string) => footer.querySelector(selector)!.getBoundingClientRect().toJSON() as DOMRect;
    const maker = footer.querySelector('.showcase-shell__maker')!;
    return {
      mark: box('.showcase-shell__mark'),
      text: box('.showcase-shell__maker'),
      sponsor: box('.showcase-shell__sponsor'),
      lineHeight: parseFloat(getComputedStyle(maker).lineHeight),
      end: footer.getBoundingClientRect().right - parseFloat(getComputedStyle(footer).paddingRight),
      dividers: [footer, ...footer.querySelectorAll('*')].filter((el) => parseFloat(getComputedStyle(el).borderTopWidth)).length,
      overflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
};

const middle = (box: DOMRect) => box.top + box.height / 2;

test('the footer names the company that makes the kit, under one line', async ({ page }) => {
  const { dividers } = await openFooter(page, 1280);
  expect(dividers).toBe(1);
  const company = page.getByRole('contentinfo').getByRole('link', { name: 'Williamson Labs' });
  await expect(company).toHaveAttribute('href', 'https://www.williamsonlabsllc.com');
  await expect(company).toHaveCSS('text-decoration-line', 'underline');
});

test('on a wide page, the text takes two lines and Sponsor ends the row', async ({ page }) => {
  const { sponsor, text, lineHeight, end } = await openFooter(page, 1280);
  expect(text.height).toBeCloseTo(2 * lineHeight, 0);
  expect(Math.abs(sponsor.right - end)).toBeLessThan(1);
  expect(Math.abs(middle(sponsor) - middle(text))).toBeLessThan(1);
});

test('on a narrow phone, Sponsor starts under the text', async ({ page }) => {
  const { sponsor, text, overflow } = await openFooter(page, 320);
  expect(Math.abs(sponsor.left - text.left)).toBeLessThan(1);
  expect(sponsor.top).toBeGreaterThanOrEqual(text.bottom);
  expect(overflow).toBe(0);
});

for (const width of [1280, 320]) {
  test(`the company's mark is centred on the first two lines at ${width}px`, async ({ page }) => {
    const { mark, text, lineHeight } = await openFooter(page, width);
    expect(mark.width).toBe(28);
    expect(Math.abs(middle(mark) - (text.top + lineHeight))).toBeLessThan(1);
    expect(mark.right).toBeLessThan(text.left);
  });
}
