import { expect, test, type Locator } from '@playwright/test';
import posts from '../src/data/posts.json' with { type: 'json' };
import papers from '../src/data/publications.json' with { type: 'json' };

const pages = ['/', '/publications.html', '/projects.html', '/about.html', '/404.html', '/blog/jamstream.html', '/blog/flow.html'];

const drawn = (canvases: Locator) =>
  canvases.evaluateAll((all) =>
    all.map((c) => {
      const el = c as HTMLCanvasElement;
      return el.width > 0 && el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data.some((v) => v > 0);
    }),
  );

for (const path of pages) {
  test(`${path} fits at every width and runs without errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    for (const width of [320, 375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(extra, `${width}px`).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });
}

test('every post opens at its old address with its title', async ({ request }) => {
  for (const post of posts) {
    const response = await request.get(`/blog/${post.slug}.html`);
    expect(response.status(), post.slug).toBe(200);
    expect(await response.text()).toContain(`<link rel="canonical" href="https://seanre.id/blog/${post.slug}.html">`);
  }
});

test('the feed, sitemap and search index list every post', async ({ request }) => {
  const feed = await (await request.get('/feed.xml')).text();
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const search = await (await request.get('/search.json')).json();
  expect(feed.match(/<entry>/g)).toHaveLength(posts.length);
  expect(search).toHaveLength(posts.length);
  for (const post of posts) expect(sitemap).toContain(`/blog/${post.slug}.html`);
});

test('the homepage leads to papers, then projects', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sean Reid');
  const links = page.getByRole('region', { name: 'Papers' }).getByRole('link');
  await expect(links).toHaveCount(papers.length);
  await page.getByRole('link', { name: 'All projects' }).click();
  await expect(page).toHaveURL(/projects\.html$/);
});

for (const path of ['/', '/projects.html', '/publications.html']) {
  test(`${path} draws every figure`, async ({ page }) => {
    await page.goto(path);
    for (const canvas of await page.locator('canvas').all()) {
      await canvas.scrollIntoViewIfNeeded();
      await expect.poll(async () => (await drawn(canvas))[0], { message: (await canvas.getAttribute('data-figure')) ?? 'canvas' }).toBe(true);
    }
  });
}

test('figures are drawn but stay still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const sky = page.locator('canvas').first();
  await page.waitForTimeout(300);
  const shot = () => sky.evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  const before = await shot();
  await page.waitForTimeout(400);
  expect(await shot()).toBe(before);
  expect((await drawn(sky))[0]).toBe(true);
});

test('search finds a post by a word in its text', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('searchbox').fill('jitter buffer');
  await expect(page.getByRole('dialog').getByRole('link').first()).toContainText('JamStream');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/jamstream\.html$/);
});

test('search opens with a slash, says when nothing matches, and closes', async ({ page }) => {
  await page.goto('/about.html');
  await page.keyboard.press('/');
  await page.getByRole('searchbox').fill('qqqqzzzz');
  await expect(page.getByRole('status')).toContainText('Nothing matches');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('a search link opens the results', async ({ page }) => {
  await page.goto('/?q=sprouts');
  await expect(page.getByRole('dialog').getByRole('link').first()).toContainText('Sprouts');
});

test('random opens a post', async ({ page }) => {
  await page.goto('/projects.html');
  await page.getByRole('button', { name: 'Random' }).click();
  await expect(page).toHaveURL(/\/blog\/[\w-]+\.html$/);
});

test('math is already typeset in the page', async ({ request }) => {
  const withMath = [];
  for (const post of posts) {
    const html = await (await request.get(`/blog/${post.slug}.html`)).text();
    expect(html, post.slug).not.toMatch(/katex-error|\\\(|\\\[/);
    if (html.includes('class="katex"')) withMath.push(post.slug);
  }
  expect(withMath.length).toBeGreaterThan(0);
});

test('controls are at least 44px tall', async ({ page }) => {
  await page.goto('/projects.html');
  for (const control of await page.locator('nav a, nav button, footer a, [data-random]').all()) {
    expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

test('every figure keeps the size the page gives it', async ({ page }) => {
  for (const path of ['/', '/projects.html', '/publications.html']) {
    await page.goto(path);
    const sizes = () => page.locator('canvas').evaluateAll((all) => all.map((c) => [c.clientWidth, c.clientHeight]));
    const before = await sizes();
    await page.waitForTimeout(400);
    expect(await sizes()).toEqual(before);
    for (const [width, height] of before) expect(width * height).toBeLessThan(2_000_000);
  }
});
