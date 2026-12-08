import { chromium } from 'playwright';
import fs from 'node:fs/promises';

const baseURL = process.env.MOBILE_WEB_BASE_URL || 'http://localhost:3101';
const outDir = 'artifacts/qa-mobile-web';
await fs.mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
const page = await context.newPage();
const results = [];
const errors = [];

page.on('console', (msg) => {
  if (msg.type() === 'error') {
    const location = msg.location();
    errors.push(`console: ${msg.text()}${location?.url ? ` @ ${location.url}` : ''}`);
  }
});
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
page.on('response', (response) => { if (response.status() >= 400) errors.push(`http ${response.status()}: ${response.url()}`); });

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

async function noOverflow(label) {
  const value = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  if (value.sw > value.cw + 2) throw new Error(`${label}: horizontal overflow ${value.sw} > ${value.cw}`);
}

await check('onboarding explains product and exits cleanly', async () => {
  await page.goto(baseURL, { waitUntil: 'networkidle', timeout: 120000 });
  await page.getByText('预测未来，不是投票').waitFor({ timeout: 60000 });
  await page.screenshot({ path: `${outDir}/01-onboarding.png`, fullPage: true });
  await page.getByText('继续').click();
  await page.getByText('用积分表达置信度').waitFor();
  await page.getByText('继续').click();
  await page.getByText('建立长期预测身份').waitFor();
  await page.getByText(/开始预测/).click();
  await page.getByText('精选').waitFor();
  await noOverflow('mobile home after onboarding');
});

await check('mobile home renders feed and navigation', async () => {
  await page.getByText('NEXORA').first().waitFor();
  await page.getByText(/OpenAI 会在 2026 年 12 月 31 日前正式发布 GPT-6 吗/).waitFor();
  await page.screenshot({ path: `${outDir}/02-home.png`, fullPage: true });
});

await check('mobile explore finds user and profile follow updates immediately', async () => {
  await page.getByLabel('搜索').click();
  await page.getByPlaceholder('搜索预测、板块或用户').fill('Marco');
  await page.getByText('@MarcoAI').first().waitFor();
  await page.getByText('@MarcoAI').first().click();
  const follow = page.getByText(/^(关注|已关注)$/).first();
  if ((await follow.innerText()).trim() === '关注') await follow.click();
  await page.getByText('已关注').waitFor();
  await page.screenshot({ path: `${outDir}/03-public-profile.png`, fullPage: true });
  await noOverflow('public profile');
});

await check('mobile market detail bookmark updates immediately', async () => {
  await page.goto(`${baseURL}/market/gpt-6-2026`, { waitUntil: 'networkidle', timeout: 120000 });
  await page.getByText('YES 概率').waitFor();
  const bookmark = page.getByLabel(/收藏|取消收藏/).first();
  if ((await bookmark.getAttribute('aria-label')) === '收藏') await bookmark.click();
  await page.getByLabel('取消收藏').waitFor();
  await page.getByText(/讨论/).first().waitFor();
  await page.screenshot({ path: `${outDir}/04-market-detail.png`, fullPage: true });
  await noOverflow('market detail');
  await page.getByText('回复', { exact: true }).first().locator('..').click();
  if (!(await page.locator('textarea').first().evaluate((element) => document.activeElement === element))) throw new Error('reply action did not focus composer');
});

await check('mobile create flow reaches preview', async () => {
  await page.goto(baseURL, { waitUntil: 'networkidle', timeout: 120000 });
  await page.getByLabel('创建预测').click();
  await page.getByPlaceholder('例如：GTA VI 会在 2026 年再次宣布延期吗？').fill('OpenAI 会在今年发布新的旗舰模型吗？');
  await page.getByText('智能整理').click();
  await page.getByText('市场结构已整理').waitFor();
  await page.getByText('预览市场').click();
  await page.getByText('这是用户在首页看到的样子').waitFor();
  await page.screenshot({ path: `${outDir}/05-create-preview.png`, fullPage: true });
  await noOverflow('create preview');
});

await check('mobile me presents predictor identity instead of a stats table', async () => {
  await page.goto(`${baseURL}/me`, { waitUntil: 'networkidle', timeout: 120000 });
  await page.getByText('预测表现', { exact: true }).waitFor();
  await page.getByText('擅长领域', { exact: true }).waitFor();
  await page.getByText('仓位 4', { exact: true }).waitFor();
  await page.getByText('OpenAI 2026 年发布 GPT-6', { exact: true }).waitFor();
  await page.screenshot({ path: `${outDir}/06-me-redesign.png`, fullPage: true });
  await noOverflow('me redesign');
});

await check('mobile dark theme preserves visual contrast', async () => {
  await page.goto(`${baseURL}/settings`, { waitUntil: 'networkidle', timeout: 120000 });
  await page.getByText('深色').click();
  await page.waitForTimeout(150);
  const topbarBackground = await page.getByText('设置').first().locator('..').evaluate((element) => getComputedStyle(element).backgroundColor);
  if (topbarBackground === 'rgb(255, 255, 255)' || topbarBackground === 'rgba(255, 255, 255, 1)') throw new Error(`dark theme did not apply: ${topbarBackground}`);
  await page.screenshot({ path: `${outDir}/06-settings-dark.png`, fullPage: true });
  await noOverflow('dark settings');
  await page.getByText('系统').click();
});

await context.close();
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
