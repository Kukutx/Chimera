import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const viewport = { width: 440, height: 956 };

function roundBox(box) {
  if (!box) return null;
  return Object.fromEntries(Object.entries(box).map(([k,v]) => [k, Math.round(v*10)/10]));
}

async function styleFor(locator) {
  const count = await locator.count();
  if (!count) return null;
  const el = locator.first();
  const box = await el.boundingBox();
  const style = await el.evaluate((node) => {
    const s = getComputedStyle(node);
    return {
      fontSize: s.fontSize,
      fontWeight: s.fontWeight,
      lineHeight: s.lineHeight,
      color: s.color,
      backgroundColor: s.backgroundColor,
      borderRadius: s.borderRadius,
      padding: s.padding,
      margin: s.margin,
      display: s.display,
    };
  });
  return { box: roundBox(box), ...style };
}

async function inspect(url, kind) {
  const page = await browser.newPage({ viewport, isMobile: true });
  await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
  if (kind === 'expo') {
    const onboarding = page.getByText('预测未来，不是投票');
    if (await onboarding.count()) await page.getByText('跳过介绍').click();
    await page.getByText('NEXORA').first().waitFor();
  } else {
    await page.locator('.market-card').first().waitFor();
  }

  const data = {};
  if (kind === 'next') {
    data.header = await styleFor(page.locator('.topbar'));
    data.brand = await styleFor(page.locator('.mobile-brand'));
    data.search = await styleFor(page.locator('.top-search'));
    data.bell = await styleFor(page.locator('.top-icon-link'));
    data.points = await styleFor(page.locator('.top-points'));
    data.avatar = await styleFor(page.locator('.top-avatar'));
    data.pageHead = await styleFor(page.locator('.page-head'));
    data.filterRow = await styleFor(page.locator('.filter-row'));
    data.filterActive = await styleFor(page.locator('.pill-button.active'));
    data.card = await styleFor(page.locator('.market-card').first());
    data.category = await styleFor(page.locator('.market-meta span').first());
    data.title = await styleFor(page.locator('.market-heading h2').first());
    data.probability = await styleFor(page.locator('.market-prob strong').first());
    data.context = await styleFor(page.locator('.market-context').first());
    data.yes = await styleFor(page.locator('.market-actions .yes-button').first());
    data.no = await styleFor(page.locator('.market-actions .no-button').first());
    data.fab = await styleFor(page.locator('.global-fab'));
    data.bottomNav = await styleFor(page.locator('.mobile-bottom-nav'));
    data.bottomPrediction = await styleFor(page.locator('.mobile-bottom-nav .nav-link').first());
  } else {
    const text = (t) => page.getByText(t, { exact: true }).first();
    data.brand = await styleFor(text('NEXORA'));
    data.points = await styleFor(page.getByText(/10,000 P/).first());
    data.filterActive = await styleFor(text('精选'));
    data.cardTitle = await styleFor(page.getByText(/OpenAI 会在 2026 年 12 月 31 日前正式发布 GPT-6 吗/).first());
    data.probability = await styleFor(text('68%').first());
    data.yesLabel = await styleFor(text('YES').first());
    data.bottomPrediction = await styleFor(text('预测').last());
    // find likely clickable ancestors around labels
    data.yesButton = await styleFor(text('YES').first().locator('xpath=..'));
    data.filterParent = await styleFor(text('精选').locator('xpath=..'));
    data.cardTitleParent = await styleFor(data.cardTitle ? page.getByText(/OpenAI 会在 2026 年 12 月 31 日前正式发布 GPT-6 吗/).first().locator('xpath=..') : page.locator('body'));
  }
  data.viewport = await page.evaluate(() => ({w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight}));
  await page.screenshot({ path: `artifacts/compare-${kind}.png`, fullPage: false });
  await page.close();
  return data;
}

const next = await inspect('http://127.0.0.1:3100', 'next');
const expo = await inspect('http://localhost:3101', 'expo');
console.log(JSON.stringify({ next, expo }, null, 2));
await browser.close();
