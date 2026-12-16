import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import posts from '../src/data/posts.json' with { type: 'json' };

const only = process.env.FIGURES?.split(',');
const ready = posts.filter((p) => !only || only.includes(p.slug));

for (const { slug } of ready) {
  test(`${slug}: the figure draws, and every control works`, async ({ page }) => {
    expect(fs.existsSync(`src/figures/${slug}.js`), 'has a figure module').toBe(true);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`/blog/${slug}.html`);
    const figure = page.locator(`[data-play="${slug}"]`);
    await expect(figure).toHaveAttribute('data-ready', '');
    const canvas = figure.locator('canvas');
    const status = figure.locator('p[role=status]');
    const state = async () => {
      await page.waitForTimeout(60);
      return canvas.evaluate((c) => (c as HTMLCanvasElement).toDataURL());
    };
    const blank = await canvas.evaluate((c) => {
      const el = c as HTMLCanvasElement;
      return !el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data.some((v) => v > 0);
    });
    expect(blank, 'draws something').toBe(false);

    const controls = figure.locator('[data-control]');
    expect(await controls.count(), 'has a control').toBeGreaterThan(0);
    for (const control of await controls.all()) {
      const before = (await status.textContent()) + (await state());
      const type = await control.getAttribute('type');
      if (type === 'button') await control.click();
      else if (type === 'radio') {
        if (await control.isChecked()) continue;
        await control.check({ force: true });
      } else if (type === 'range') {
        const [min, max] = [await control.getAttribute('min'), await control.getAttribute('max')];
        await control.fill(min!);
        await control.fill(max!);
      } else {
        await control.fill('');
        await control.fill('zebra 42!');
      }
      expect((await status.textContent()) + (await state())).not.toBe(before);
    }

    const box = (await canvas.boundingBox())!;
    for (const [x, y] of [[0.2, 0.3], [0.5, 0.5], [0.8, 0.7]]) {
      await page.mouse.move(box.x + box.width * x, box.y + box.height * y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * (1 - x), box.y + box.height * y, { steps: 4 });
      await page.mouse.up();
    }
    await expect(status).not.toBeEmpty();
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });
}
