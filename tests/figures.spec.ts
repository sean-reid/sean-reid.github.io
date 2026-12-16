import fs from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import posts from '../src/data/posts.json' with { type: 'json' };

const only = process.env.FIGURES?.split(',');
const ready = posts.filter((p) => !only || only.includes(p.slug));

const figures = ready.flatMap(({ slug }) => {
  const html = fs.readFileSync(`src/posts/${slug}.html`, 'utf8');
  const placed = [...html.matchAll(/<!-- play ([\w-]+) -->/g)].map((m) => m[1]);
  return (placed.length ? placed : [slug]).map((name) => ({ slug, name }));
});

for (const { slug, name } of figures) {
  test(`${slug}: the ${name} figure draws, and every control works`, async ({ page }) => {
    expect(fs.existsSync(`src/figures/${name}.js`), 'has a figure module').toBe(true);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`/blog/${slug}.html`);
    const figure = page.locator(`[data-play="${name}"]`);
    await expect(figure).toHaveAttribute('data-ready', '');
    await figure.locator('canvas').scrollIntoViewIfNeeded();
    await page.waitForTimeout(100);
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

for (const { slug, last } of [
  { slug: 'presburger-powers', last: 'Writing down a run' },
  { slug: 'relay', last: 'A pull request' },
]) {
  test(`${slug}: the scroll figure follows the steps`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/blog/${slug}.html`);
    const story = page.locator('[data-scrolly]');
    await expect(story).toHaveAttribute('data-ready', '');
    const pictures = new Set<string>();
    for (const step of await story.locator('.step').all()) {
      await step.evaluate((e) => {
        const box = e.getBoundingClientRect();
        scrollBy({ top: box.top + box.height / 2 - innerHeight * (innerWidth < 760 ? 0.8 : 0.56), behavior: 'instant' });
      });
      await expect(step).toHaveClass(/\bon\b/);
      await page.waitForTimeout(100);
      const picture = () => story.locator('canvas').evaluate((c) => (c as HTMLCanvasElement).toDataURL());
      const before = await picture();
      pictures.add(before);
      for (const control of await step.locator('[data-control]').all()) {
        if ((await control.getAttribute('type')) === 'range') await control.fill((await control.getAttribute('max'))!);
        else await control.click();
        await expect.poll(picture).not.toBe(before);
      }
    }
    expect(pictures.size).toBe(await story.locator('.step').count());
    await expect(story.locator('.step.on h2')).toHaveText(last);
    expect(errors).toEqual([]);
  });
}

test('a figure that changes its own state moves its controls', async ({ page }) => {
  await page.goto('/blog/latex-preview.html');
  const formula = page.getByRole('textbox', { name: 'Formula' });
  const before = await formula.inputValue();
  await page.getByLabel('Euler').check({ force: true });
  await expect(formula).not.toHaveValue(before);
  await page.goto('/blog/antipodal.html');
  await page.getByRole('button', { name: 'Find the equal pair' }).click();
  await expect(page.getByRole('slider')).not.toHaveValue('25');
});

/* Records each sound's start against the audio clock, and each time a figure is silenced. */
const listen = () => {
  const log = { starts: [] as { when: number; now: number }[], stops: 0 };
  Object.assign(window, { log });
  for (const kind of [OscillatorNode, AudioBufferSourceNode]) {
    const start = kind.prototype.start;
    kind.prototype.start = function (this: AudioScheduledSourceNode, when = 0) {
      log.starts.push({ when, now: this.context.currentTime });
      return start.call(this, when);
    };
  }
  const fade = AudioParam.prototype.setTargetAtTime;
  AudioParam.prototype.setTargetAtTime = function (value, when, constant) {
    if (value === 0) log.stops++;
    return fade.call(this, value, when, constant);
  };
};
const heard = (page: Page) => page.evaluate(() => (window as unknown as { log: { starts: { when: number; now: number }[]; stops: number } }).log);

for (const slug of ['cyclical', 'sounds', 'rhythm']) {
  test(`${slug}: playing again never replays what was missed`, async ({ page }) => {
    await page.addInitScript(listen);
    await page.goto(`/blog/${slug}.html`);
    await expect(page.locator('[data-play]')).toHaveAttribute('data-ready', '');
    const play = page.getByRole('button', { name: 'Play', exact: true });
    await play.click();
    await expect.poll(async () => (await heard(page)).starts.length).toBeGreaterThan(3);
    await play.click();
    await page.waitForTimeout(2500);
    const before = (await heard(page)).starts.length;
    await play.click();
    await expect.poll(async () => (await heard(page)).starts.length).toBeGreaterThan(before + 3);
    const { starts } = await heard(page);
    expect(starts.filter((s) => s.when < s.now - 0.15)).toEqual([]);
    expect(starts[0].when).toBeGreaterThan(0.05);
  });
}

test('miditool: a press after the last sound has ended still sounds', async ({ page }) => {
  await page.addInitScript(listen);
  await page.goto('/blog/miditool.html');
  const canvas = page.locator('[data-play] canvas');
  await expect(page.locator('[data-play]')).toHaveAttribute('data-ready', '');
  await canvas.click();
  await expect.poll(async () => (await heard(page)).stops, { timeout: 10_000 }).toBe(1);
  await page.waitForTimeout(300);
  await canvas.click();
  await page.waitForTimeout(500);
  const { starts, stops } = await heard(page);
  expect(stops).toBe(1);
  expect(starts.length).toBe(8);
});
