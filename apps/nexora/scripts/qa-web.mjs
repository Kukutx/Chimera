import { chromium } from 'playwright';
import fs from 'node:fs/promises';

const baseURL = process.env.WEB_BASE_URL || 'http://127.0.0.1:3100';
const outDir = 'artifacts/qa-web';
await fs.mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
const errors = [];

async function check(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log('PASS', name);
  } catch (error) {
    const message = error?.message || String(error);
    results.push({ name, ok: false, error: message });
    console.error('FAIL', name, message);
  }
}

async function noOverflow(page, label) {
  const value = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));
  if (value.sw > value.cw + 2) throw new Error(`${label}: horizontal overflow ${value.sw} > ${value.cw}`);
}

const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
desktop.on('console', (msg) => { if (msg.type() === 'error') { const location = msg.location(); errors.push(`console: ${msg.text()}${location?.url ? ` @ ${location.url}` : ''}`); } });
desktop.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
desktop.on('response', (response) => { if (response.status() >= 400) errors.push(`http ${response.status()}: ${response.url()}`); });

await check('desktop home loads and has market feed', async () => {
  await desktop.goto(baseURL, { waitUntil: 'networkidle' });
  await desktop.locator('.market-card').first().waitFor();
  if (await desktop.locator('.market-card').count() < 5) throw new Error('expected at least 5 market cards');
  await noOverflow(desktop, 'home');
  await desktop.screenshot({ path: `${outDir}/01-home-desktop.png`, fullPage: true });
});

await check('desktop visual proportions stay correct across widths', async () => {
  for (const width of [1920, 1440, 1280, 1024]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 } });
    await page.goto(baseURL, { waitUntil: 'networkidle' });
    await page.locator('.market-card').first().waitFor();
    const geometry = await page.evaluate(() => {
      const card = document.querySelector('.market-card')?.getBoundingClientRect();
      const actions = document.querySelector('.market-actions')?.getBoundingClientRect();
      const buttons = [...document.querySelectorAll('.market-actions button')].slice(0, 2).map((element) => element.getBoundingClientRect());
      const fab = document.querySelector('.global-fab')?.getBoundingClientRect();
      const rail = document.querySelector('.desktop-rail')?.getBoundingClientRect();
      return {
        cardWidth: card?.width ?? 0,
        actionsWidth: actions?.width ?? 0,
        buttonWidths: buttons.map((item) => item.width),
        buttonHeights: buttons.map((item) => item.height),
        fabLeft: fab?.left ?? 0,
        fabRight: fab?.right ?? 0,
        railLeft: rail && rail.width > 0 ? rail.left : null,
        viewport: document.documentElement.clientWidth,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    if (geometry.overflow > 2) throw new Error(`${width}px: horizontal overflow ${geometry.overflow}px`);
    if (!geometry.cardWidth || geometry.actionsWidth / geometry.cardWidth < .98) throw new Error(`${width}px: YES/NO actions are not full width`);
    if (geometry.buttonWidths.length === 2 && Math.abs(geometry.buttonWidths[0] - geometry.buttonWidths[1]) > 2) throw new Error(`${width}px: YES/NO buttons are not equal width`);
    if (geometry.buttonHeights.some((height) => height < 40)) throw new Error(`${width}px: YES/NO buttons are visually too short`);
    if (geometry.railLeft !== null && geometry.fabLeft >= geometry.railLeft) throw new Error(`${width}px: create FAB escaped into right rail/outside content`);
    if (geometry.fabRight > geometry.viewport - 8) throw new Error(`${width}px: create FAB is too close to viewport edge`);
    await page.screenshot({ path: `${outDir}/visual-home-${width}.png`, fullPage: false });
    await page.close();
  }
});

await check('desktop market detail keeps readable proportions', async () => {
  for (const width of [1024, 960, 900]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(`${baseURL}/market/gpt-6-2026`, { waitUntil: 'networkidle' });
    await page.locator('.detail-layout').waitFor();
    const geometry = await page.evaluate(() => {
      const main = document.querySelector('.detail-main')?.getBoundingClientRect();
      const side = document.querySelector('.detail-side')?.getBoundingClientRect();
      return {
        mainX: main?.x ?? 0,
        mainWidth: main?.width ?? 0,
        sideX: side?.x ?? 0,
        sideWidth: side?.width ?? 0,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    if (geometry.overflow > 2) throw new Error(`${width}px detail: horizontal overflow`);
    if (width === 1024 && geometry.mainWidth < 600) throw new Error(`${width}px detail: main reading column is too narrow (${geometry.mainWidth}px)`);
    if (width <= 960 && Math.abs(geometry.mainX - geometry.sideX) > 2) throw new Error(`${width}px detail: trade rail should stack below content`);
    if (width <= 960 && geometry.mainWidth < 700) throw new Error(`${width}px detail: stacked content should use available width`);
    await page.close();
  }
});

await check('trade flow reaches success receipt', async () => {
  await desktop.locator('.market-card .yes-button').first().click();
  const dialogOffset = await desktop.locator('.dialog-card').evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return Math.abs((rect.top + rect.height / 2) - window.innerHeight / 2);
  });
  if (dialogOffset > 24) throw new Error(`desktop trade dialog is not vertically centered: ${dialogOffset}px`);
  await desktop.locator('.amount-input-wrap input').fill('250');
  await desktop.getByRole('button', { name: '确认 YES' }).click();
  await desktop.getByText('预测成功').waitFor();
  await desktop.screenshot({ path: `${outDir}/02-trade-success.png`, fullPage: true });
  await desktop.getByRole('button', { name: '完成' }).click();
});

await check('web dialogs trap focus, lock scroll and restore focus', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  const yes = page.locator('.market-card .yes-button').first();
  await yes.focus();
  await yes.click();
  const tradeDialog = page.getByRole('dialog');
  await tradeDialog.waitFor();
  const tradeState = await page.evaluate(() => ({ overflow: document.body.style.overflow, label: document.activeElement?.getAttribute('aria-label') }));
  if (tradeState.overflow !== 'hidden' || tradeState.label !== '投入积分') throw new Error(`trade modal initial focus/scroll lock invalid: ${JSON.stringify(tradeState)}`);
  for (let i = 0; i < 20; i += 1) {
    await page.keyboard.press('Tab');
    if (!(await tradeDialog.evaluate((element) => element.contains(document.activeElement)))) throw new Error('trade dialog focus escaped');
  }
  await page.keyboard.press('Escape');
  if (!(await yes.evaluate((element) => document.activeElement === element))) throw new Error('trade dialog did not restore trigger focus');
  if ((await page.evaluate(() => document.body.style.overflow)) !== '') throw new Error('trade dialog did not restore page scrolling');

  const fab = page.getByRole('button', { name: '创建预测' });
  await fab.focus();
  await fab.click();
  const createDialog = page.getByRole('dialog');
  await createDialog.waitFor();
  const createState = await page.evaluate(() => ({ overflow: document.body.style.overflow, label: document.activeElement?.getAttribute('aria-label') }));
  if (createState.overflow !== 'hidden' || createState.label !== '描述你想预测的未来事件') throw new Error(`create modal initial focus/scroll lock invalid: ${JSON.stringify(createState)}`);
  await page.getByLabel('描述你想预测的未来事件').fill('OpenAI 会在今年发布新的旗舰模型吗？');
  await page.getByRole('button', { name: '智能整理' }).click();
  await page.getByText('市场结构已整理').waitFor();
  if (!(await page.locator('.create-title-input').evaluate((element) => document.activeElement === element))) throw new Error('create draft did not receive logical focus');
  for (let i = 0; i < 24; i += 1) {
    await page.keyboard.press('Tab');
    if (!(await createDialog.evaluate((element) => element.contains(document.activeElement)))) throw new Error('create dialog focus escaped after step change');
  }
  await page.keyboard.press('Escape');
  if (!(await fab.evaluate((element) => document.activeElement === element))) throw new Error('create dialog did not restore trigger focus');
  if ((await page.evaluate(() => document.body.style.overflow)) !== '') throw new Error('create dialog did not restore page scrolling');
  await page.close();
});

await check('market detail, bookmark and community are connected', async () => {
  await desktop.locator('.market-main-link').first().click();
  await desktop.locator('.detail-title').waitFor();
  const bookmarkButton = desktop.getByRole('button', { name: /收藏|取消收藏/ }).first();
  if ((await bookmarkButton.getAttribute('aria-label')) === '收藏') await bookmarkButton.click();
  await desktop.getByRole('button', { name: '取消收藏' }).waitFor();
  await desktop.getByText(/讨论/).first().waitFor();
  await noOverflow(desktop, 'market detail');
  await desktop.screenshot({ path: `${outDir}/03-market-detail.png`, fullPage: true });
  await desktop.getByRole('button', { name: '回复' }).first().click();
  if (!(await desktop.locator('.composer textarea').evaluate((element) => document.activeElement === element))) throw new Error('reply action did not focus composer');
});

await check('watchlist reflects bookmark state', async () => {
  await desktop.goto(`${baseURL}/me`, { waitUntil: 'networkidle' });
  await desktop.getByRole('button', { name: /收藏/ }).click();
  if (await desktop.locator('.profile-watch-row').count() < 1) throw new Error('watchlist did not contain bookmarked market');
});

await check('explore searches users and public profile can follow', async () => {
  await desktop.goto(`${baseURL}/explore`, { waitUntil: 'networkidle' });
  await desktop.getByPlaceholder('搜索预测、板块或用户').fill('Marco');
  await desktop.getByText('@MarcoAI').first().waitFor();
  await desktop.getByText('@MarcoAI').first().click();
  const followButton = desktop.getByRole('button', { name: /关注|已关注/ }).first();
  if ((await followButton.innerText()).trim() === '关注') await followButton.click();
  await desktop.getByRole('button', { name: '已关注' }).waitFor();
  await desktop.screenshot({ path: `${outDir}/04-public-profile.png`, fullPage: true });
});

await check('notification center renders', async () => {
  await desktop.goto(`${baseURL}/notifications`, { waitUntil: 'networkidle' });
  await desktop.locator('.notifications-page h1').waitFor();
  await noOverflow(desktop, 'notifications');
});

await check('desktop share copies market link and confirms feedback', async () => {
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  await page.goto(`${baseURL}/market/gpt-6-2026`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '分享' }).click();
  await page.getByRole('button', { name: '已复制链接' }).waitFor();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  if (clipboard !== `${baseURL}/market/gpt-6-2026`) throw new Error(`share copied unexpected URL: ${clipboard}`);
  await context.close();
});

await check('AI market builder completes preview and publish', async () => {
  await desktop.goto(baseURL, { waitUntil: 'networkidle' });
  await desktop.getByRole('button', { name: '创建预测' }).click();
  const prompt = desktop.getByPlaceholder('例如：GTA VI 会在 2026 年再次宣布延期吗？');
  await prompt.fill('OpenAI 会在今年发布新的旗舰模型吗？');
  await desktop.getByRole('button', { name: '智能整理' }).click();
  await desktop.getByText('市场结构已整理').waitFor();
  await desktop.getByRole('button', { name: '预览市场' }).click();
  await desktop.locator('.create-desktop-head').getByText('发布预览').waitFor();
  await desktop.screenshot({ path: `${outDir}/05-create-preview.png`, fullPage: true });
  await desktop.getByRole('button', { name: '发布预测' }).click();
  await desktop.locator('.detail-title').waitFor();
});

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
mobile.on('console', (msg) => { if (msg.type() === 'error') { const location = msg.location(); errors.push(`mobile console: ${msg.text()}${location?.url ? ` @ ${location.url}` : ''}`); } });
mobile.on('pageerror', (err) => errors.push(`mobile pageerror: ${err.message}`));

await check('web mobile layout has no horizontal overflow', async () => {
  await mobile.goto(baseURL, { waitUntil: 'networkidle' });
  await mobile.locator('.mobile-bottom-nav').waitFor();
  await noOverflow(mobile, 'mobile home');
  await mobile.screenshot({ path: `${outDir}/06-home-mobile-web.png`, fullPage: true });
  await mobile.locator('.market-main-link').first().click();
  await mobile.locator('.detail-title').waitFor();
  await noOverflow(mobile, 'mobile market detail');
  await mobile.screenshot({ path: `${outDir}/07-market-mobile-web.png`, fullPage: true });
});

await check('compact 320/360px widths remain stable', async () => {
  for (const width of [320, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 760 }, isMobile: true });
    for (const path of ['/', '/explore', '/market/gpt-6-2026', '/me', '/settings']) {
      await page.goto(`${baseURL}${path}`, { waitUntil: 'networkidle' });
      await noOverflow(page, `${width}px ${path}`);
    }
    await page.close();
  }
});

await check('expanded mobile hit targets are clickable outside visual bounds', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
  await page.goto(`${baseURL}/market/gpt-6-2026`, { waitUntil: 'networkidle' });
  const day = page.getByRole('button', { name: '1D' });
  const dayBox = await day.boundingBox();
  if (!dayBox) throw new Error('missing 1D range button');
  await page.mouse.click(dayBox.x - 5, dayBox.y + dayBox.height / 2);
  if (!(await day.evaluate((element) => element.classList.contains('active')))) throw new Error('range hit target did not expand beyond visual bounds');

  await page.goto(`${baseURL}/settings`, { waitUntil: 'networkidle' });
  const resultSwitch = page.getByRole('button', { name: '结果提醒' });
  const switchBox = await resultSwitch.boundingBox();
  if (!switchBox) throw new Error('missing result-alert switch');
  const before = await resultSwitch.evaluate((element) => element.classList.contains('on'));
  await page.mouse.click(switchBox.x + switchBox.width / 2, switchBox.y - 7);
  const after = await resultSwitch.evaluate((element) => element.classList.contains('on'));
  if (before === after) throw new Error('switch hit target did not expand beyond visual bounds');
  await page.close();
});

const dark = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
dark.on('console', (msg) => { if (msg.type() === 'error') { const location = msg.location(); errors.push(`dark console: ${msg.text()}${location?.url ? ` @ ${location.url}` : ''}`); } });
dark.on('pageerror', (err) => errors.push(`dark pageerror: ${err.message}`));
await check('web dark theme preserves semantic contrast', async () => {
  await dark.goto(`${baseURL}/settings`, { waitUntil: 'networkidle' });
  await dark.getByRole('button', { name: '深色' }).click();
  const theme = await dark.evaluate(() => ({
    mode: document.documentElement.dataset.theme,
    bg: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(),
    surface: getComputedStyle(document.documentElement).getPropertyValue('--surface').trim(),
    text: getComputedStyle(document.documentElement).getPropertyValue('--text').trim(),
    yes: getComputedStyle(document.documentElement).getPropertyValue('--yes-bg').trim(),
    no: getComputedStyle(document.documentElement).getPropertyValue('--no-bg').trim(),
  }));
  if (theme.mode !== 'dark') throw new Error(`expected dark theme, got ${theme.mode}`);
  if (theme.bg.toLowerCase() !== '#0e1116' || theme.surface.toLowerCase() !== '#14181e' || theme.text.toLowerCase() !== '#f5f7fa') throw new Error(`dark semantic tokens are wrong: ${JSON.stringify(theme)}`);
  await dark.goto(baseURL, { waitUntil: 'networkidle' });
  await dark.locator('.market-card').first().waitFor();
  const visual = await dark.evaluate(() => ({
    body: getComputedStyle(document.body).backgroundColor,
    header: getComputedStyle(document.querySelector('.mobile-home-topbar')).backgroundColor,
    yes: getComputedStyle(document.querySelector('.market-actions .yes-button')).backgroundColor,
    no: getComputedStyle(document.querySelector('.market-actions .no-button')).backgroundColor,
    title: getComputedStyle(document.querySelector('.market-body h2')).color,
  }));
  if (visual.body !== 'rgb(14, 17, 22)' || visual.header !== 'rgb(20, 24, 30)' || visual.title !== 'rgb(245, 247, 250)') throw new Error(`dark base contrast mismatch: ${JSON.stringify(visual)}`);
  if (visual.yes !== 'rgb(21, 36, 58)' || visual.no !== 'rgb(49, 29, 35)') throw new Error(`dark YES/NO semantics mismatch: ${JSON.stringify(visual)}`);
  await noOverflow(dark, 'dark mobile home');
  await dark.screenshot({ path: `${outDir}/08-home-mobile-dark.png`, fullPage: false });
});

const reducedMotion = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, reducedMotion: 'reduce' });
await check('reduced-motion disables dialog and sheet animation', async () => {
  await reducedMotion.goto(baseURL, { waitUntil: 'networkidle' });
  await reducedMotion.locator('.market-actions .yes-button').first().click();
  await reducedMotion.locator('.trade-backdrop .compact-dialog').waitFor();
  const animation = await reducedMotion.locator('.trade-backdrop .compact-dialog').evaluate((element) => {
    const style = getComputedStyle(element);
    return { name: style.animationName, duration: style.animationDuration, transition: style.transitionDuration };
  });
  if (animation.name !== 'none') throw new Error(`sheet animation still active under reduced motion: ${JSON.stringify(animation)}`);
});

await desktop.close();
await mobile.close();
await dark.close();
await reducedMotion.close();
await browser.close();

const report = {
  baseURL,
  passed: results.filter((item) => item.ok).length,
  failed: results.filter((item) => !item.ok).length,
  results,
  browserErrors: errors,
};
await fs.writeFile(`${outDir}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (report.failed || errors.length) process.exitCode = 1;
