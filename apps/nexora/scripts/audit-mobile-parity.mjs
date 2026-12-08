import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const viewport = { width: Number(process.env.PARITY_WIDTH ?? 440), height: Number(process.env.PARITY_HEIGHT ?? 956) };

function round(value) { return Math.round(value * 10) / 10; }
async function ensureExpoReady(page) {
  await page.goto('http://localhost:3101', { waitUntil: 'networkidle', timeout: 120000 });
  const onboarding = page.getByText('预测未来，不是投票');
  await page.waitForTimeout(350);
  if (await onboarding.count() && await onboarding.first().isVisible().catch(() => false)) {
    await page.getByText('继续').click();
    await page.getByText('继续').click();
    await page.getByText(/开始预测/).click();
  }
  await page.getByText('精选').waitFor({ timeout: 60000 });
}
async function box(locator) {
  if (!(await locator.count())) return null;
  const target = locator.first();
  if (!(await target.isVisible().catch(() => false))) return null;
  const b = await target.boundingBox();
  if (!b) return null;
  const style = await target.evaluate((node) => {
    const s = getComputedStyle(node);
    return { fontSize: s.fontSize, fontWeight: s.fontWeight, lineHeight: s.lineHeight, color: s.color, background: s.backgroundColor };
  });
  return { x: round(b.x), y: round(b.y), w: round(b.width), h: round(b.height), ...style };
}
async function textBox(page, text, exact = true, last = false) {
  const loc = page.getByText(text, { exact });
  return box(last ? loc.last() : loc.first());
}
async function pageBase(page) {
  return page.evaluate(() => ({ width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight, overflowX: document.documentElement.scrollWidth - innerWidth }));
}

const expoContext = await browser.newContext({ viewport, isMobile: true });
const expo = await expoContext.newPage();
await ensureExpoReady(expo);
const nextContext = await browser.newContext({ viewport, isMobile: true });
const next = await nextContext.newPage();
const report = {};

async function auditHome() {
  await next.goto('http://127.0.0.1:3100', { waitUntil: 'networkidle' });
  await expo.goto('http://localhost:3101', { waitUntil: 'networkidle' });
  report.home = {
    next: { base: await pageBase(next), header: await box(next.locator('.mobile-home-topbar')), brand: await box(next.locator('.mobile-home-brand strong')), mark: await box(next.locator('.mobile-brand-mark')), filter: await box(next.locator('.home-page-head')), card: await box(next.locator('.market-card').first()), title: await box(next.locator('.market-body h2').first()), probability: await box(next.locator('.market-prob strong').first()), yes: await box(next.locator('.market-actions .yes-button').first()), fab: await box(next.locator('.global-fab')), bottom: await box(next.locator('.mobile-bottom-nav')) },
    expo: { base: await pageBase(expo), brand: await textBox(expo, 'NEXORA'), filter: await textBox(expo, '精选'), title: await box(expo.getByText(/OpenAI 会在 2026 年 12 月 31 日前正式发布 GPT-6 吗/).first()), probability: await textBox(expo, '68%'), yes: await box(expo.getByText('YES', { exact: true }).first().locator('xpath=..')), bottomLabel: await textBox(expo, '预测', true, true) },
  };
}

async function auditExplore() {
  await next.goto('http://127.0.0.1:3100/explore', { waitUntil: 'networkidle' });
  await expo.goto('http://localhost:3101/explore', { waitUntil: 'networkidle', timeout: 120000 });
  report.explore = {
    next: { base: await pageBase(next), header: await box(next.locator('.mobile-stack-topbar')), title: await box(next.locator('.mobile-stack-title')), search: await box(next.locator('.explore-search')), hot: await textBox(next, '热门预测'), category: await textBox(next, '板块'), rank: await textBox(next, '本周排行榜') },
    expo: { base: await pageBase(expo), title: await textBox(expo, '探索'), search: await box(expo.getByPlaceholder('搜索预测、板块或用户')), hot: await textBox(expo, '热门预测'), category: await textBox(expo, '板块'), rank: await textBox(expo, '本周排行榜') },
  };
}

async function auditMarket() {
  await next.goto('http://127.0.0.1:3100/market/gpt-6-2026', { waitUntil: 'networkidle' });
  await expo.goto('http://localhost:3101/market/gpt-6-2026', { waitUntil: 'networkidle', timeout: 120000 });
  await expo.getByText('YES 概率').waitFor({ timeout: 60000 });
  report.market = {
    next: { base: await pageBase(next), toolbar: await box(next.locator('.detail-toolbar')), meta: await box(next.locator('.detail-meta')), title: await box(next.locator('.detail-title')), prob: await box(next.locator('.detail-prob')), chart: await box(next.locator('.trend-chart')), ranges: await box(next.locator('.detail-range-row')), stats: await box(next.locator('.metric-strip')), info: await box(next.locator('.detail-info-section')), community: await box(next.locator('.community-section')), composer: await box(next.locator('.composer')), discussion: await box(next.locator('.discussion-head')), firstComment: await box(next.locator('.comment').first()), related: await box(next.locator('.mobile-related-section')), sticky: await box(next.locator('.mobile-sticky-trade')) },
    expo: { base: await pageBase(expo), title: await box(expo.getByText(/OpenAI 会在 2026 年 12 月 31 日前正式发布 GPT-6 吗/).first()), prob: await box(expo.getByText('68%', { exact: true }).first()), rules: await textBox(expo, '规则'), discussion: await textBox(expo, '市场讨论'), related: await textBox(expo, '相关预测') },
  };
}

async function auditMe() {
  await next.goto('http://127.0.0.1:3100/me', { waitUntil: 'networkidle' });
  await expo.goto('http://localhost:3101/me', { waitUntil: 'networkidle', timeout: 120000 });
  report.me = {
    next: {
      base: await pageBase(next),
      identity: await box(next.locator('.profile-identity-row')),
      name: await textBox(next, 'Nova'),
      performance: await box(next.locator('.profile-performance')),
      performanceLabel: await textBox(next, '预测表现'),
      accuracy: await textBox(next, '71%'),
      specialtyLabel: await textBox(next, '擅长领域'),
      specialties: await box(next.locator('.profile-specialty-grid-v2')),
      tabs: await box(next.locator('.profile-tabs-v2')),
      tabLabel: await textBox(next, '仓位 4'),
      positionTitle: await textBox(next, 'OpenAI 2026 年发布 GPT-6'),
      footnoteText: await box(next.getByText(/积分仅用于站内预测与排行榜/).first()),
    },
    expo: {
      base: await pageBase(expo),
      name: await textBox(expo, 'Nova'),
      performanceLabel: await textBox(expo, '预测表现'),
      accuracy: await textBox(expo, '71%'),
      specialty: await textBox(expo, '擅长领域'),
      tab: await textBox(expo, '仓位 4'),
      positionTitle: await textBox(expo, 'OpenAI 2026 年发布 GPT-6'),
      footnoteText: await box(expo.getByText(/积分仅用于站内预测与排行榜/).first()),
    },
  };
}

async function auditPublicUser() {
  await next.goto('http://127.0.0.1:3100/user/u-marco', { waitUntil: 'networkidle' });
  await expo.goto('http://localhost:3101/user/u-marco', { waitUntil: 'networkidle', timeout: 120000 });
  await expo.getByText('Marco', { exact: true }).waitFor({ timeout: 60000 });
  report.publicUser = {
    next: { base: await pageBase(next), head: await box(next.locator('.public-profile-head')), avatar: await box(next.locator('.public-avatar')), name: await textBox(next, 'Marco'), bio: await box(next.locator('.public-bio')), stats: await box(next.locator('.stats-grid')), specialtyLabel: await textBox(next, '擅长领域'), specialties: await box(next.locator('.specialty-grid')), recentLabel: await textBox(next, '最近预测'), position: await box(next.locator('.position-row').first()), createdLabel: await textBox(next, '创建的预测'), created: await box(next.locator('.mobile-created-markets .market-card').first()) },
    expo: { base: await pageBase(expo), name: await textBox(expo, 'Marco'), bio: await box(expo.getByText(/AI 产品、模型发布与开发者生态/).first()), accuracy: await textBox(expo, '78%'), specialty: await textBox(expo, '擅长领域'), recent: await textBox(expo, '最近预测'), created: await textBox(expo, '创建的预测') },
  };
}

async function auditNotifications() {
  await next.goto('http://127.0.0.1:3100/notifications', { waitUntil: 'networkidle' });
  await expo.goto('http://localhost:3101/notifications', { waitUntil: 'networkidle', timeout: 120000 });
  report.notifications = { next: { base: await pageBase(next), header: await box(next.locator('.mobile-stack-topbar')), title: await box(next.locator('.mobile-stack-title')), row: await box(next.locator('.notification-row').first()), rowText: await box(next.locator('.notification-row b').first()) }, expo: { base: await pageBase(expo), title: await textBox(expo, '通知'), rowText: await box(expo.getByText(/GPT-6 市场升至/).first()) } };
}

async function auditSettings() {
  await next.goto('http://127.0.0.1:3100/settings', { waitUntil: 'networkidle' });
  await expo.goto('http://localhost:3101/settings', { waitUntil: 'networkidle', timeout: 120000 });
  report.settings = { next: { base: await pageBase(next), header: await box(next.locator('.mobile-stack-topbar')), appearance: await textBox(next, '外观'), theme: await box(next.locator('.theme-selector')), firstRow: await box(next.locator('.setting-row').first()) }, expo: { base: await pageBase(expo), title: await textBox(expo, '设置'), appearance: await textBox(expo, '外观'), system: await textBox(expo, '系统'), result: await textBox(expo, '结果提醒') } };
}

async function auditTrade() {
  await next.goto('http://127.0.0.1:3100', { waitUntil: 'networkidle' });
  await next.locator('.market-actions .yes-button').first().click();
  await next.locator('.trade-backdrop .compact-dialog').waitFor();
  await expo.goto('http://localhost:3101', { waitUntil: 'networkidle' });
  const expoYes = expo.getByText('YES', { exact: true }).first().locator('xpath=..');
  await expoYes.evaluate((element) => element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })));
  await expo.getByText('当前概率').waitFor({ timeout: 60000 });
  await expo.waitForTimeout(500);
  report.trade = {
    next: { sheet: await box(next.locator('.trade-backdrop .compact-dialog')), handle: await box(next.locator('.sheet-handle')), title: await box(next.locator('.trade-backdrop .dialog-head b')), meta: await box(next.locator('.trade-meta')), input: await box(next.locator('.amount-input-wrap')), inputText: await box(next.locator('.amount-input-wrap input')), presets: await box(next.locator('.amount-grid')), quick: await box(next.locator('.quick-amounts')), summary: await box(next.locator('.summary-list')), confirm: await box(next.locator('.trade-confirm')) },
    expo: { sheet: await box(expo.getByText(/OpenAI 会在 2026 年 12 月 31 日前正式发布 GPT-6/).last().locator('xpath=../../..')), current: await textBox(expo, '当前概率'), title: await box(expo.getByText(/OpenAI 会在 2026 年 12 月 31 日前正式发布 GPT-6/).last()), input: await box(expo.locator('input').last().locator('xpath=..')), inputText: await box(expo.locator('input').last()) },
  };
  await next.keyboard.press('Escape').catch(() => undefined);
}

async function auditDarkHome() {
  await next.goto('http://127.0.0.1:3100/settings', { waitUntil: 'networkidle' });
  await next.getByRole('button', { name: '深色' }).click();
  await next.goto('http://127.0.0.1:3100', { waitUntil: 'networkidle' });

  await expo.goto('http://localhost:3101/settings', { waitUntil: 'networkidle', timeout: 120000 });
  await expo.getByText('深色', { exact: true }).click();
  await expo.waitForTimeout(150);
  await expo.goto('http://localhost:3101', { waitUntil: 'networkidle', timeout: 120000 });
  await expo.getByText('NEXORA').first().waitFor({ timeout: 60000 });

  report.darkHome = {
    next: {
      header: await box(next.locator('.mobile-home-topbar')),
      filter: await box(next.locator('.home-page-head')),
      page: await box(next.locator('.main-column')),
      title: await box(next.locator('.market-body h2').first()),
      yes: await box(next.locator('.market-actions .yes-button').first()),
      no: await box(next.locator('.market-actions .no-button').first()),
      bottom: await box(next.locator('.mobile-bottom-nav')),
    },
    expo: {
      header: await box(expo.getByText('NEXORA').first().locator('xpath=../..')),
      filter: await box(expo.getByText('精选', { exact: true }).first().locator('xpath=../../../..')),
      page: await box(expo.getByText('NEXORA').first().locator('xpath=../../..')),
      title: await box(expo.getByText(/OpenAI 会在 2026 年 12 月 31 日前正式发布 GPT-6 吗/).first()),
      yes: await box(expo.getByText('YES', { exact: true }).first().locator('xpath=..')),
      no: await box(expo.getByText('NO', { exact: true }).first().locator('xpath=..')),
    },
  };
}

async function auditCreate() {
  await next.goto('http://127.0.0.1:3100', { waitUntil: 'networkidle' });
  await next.getByRole('button', { name: '创建预测' }).click();
  await next.getByText('你想让大家预测什么？').waitFor();
  await expo.goto('http://localhost:3101', { waitUntil: 'networkidle', timeout: 120000 });
  await expo.getByText('精选').waitFor({ timeout: 60000 });
  await expo.getByLabel('创建预测').evaluate((element) => element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })));
  await expo.getByText('你想让大家预测什么？').waitFor({ timeout: 60000 });

  const idea = {
    next: { card: await box(next.locator('.create-dialog')), head: await box(next.locator('.create-mobile-head')), kicker: await box(next.locator('.create-idea .eyebrow')), title: await box(next.locator('.create-idea h2')), body: await box(next.locator('.create-idea p')), input: await box(next.locator('.create-idea textarea')), button: await box(next.locator('.create-main-button')) },
    expo: { titleBar: await textBox(expo, '创建预测'), kicker: await textBox(expo, 'AI MARKET BUILDER'), title: await textBox(expo, '你想让大家预测什么？'), body: await box(expo.getByText(/先自然地描述一个未来事件/).first()), input: await box(expo.getByPlaceholder('例如：GTA VI 会在 2026 年再次宣布延期吗？')), button: await box(expo.getByText('智能整理').locator('xpath=..')) },
  };

  const prompt = 'OpenAI 会在今年发布新的旗舰模型吗？';
  await next.getByPlaceholder('例如：GTA VI 会在 2026 年再次宣布延期吗？').fill(prompt);
  await next.getByRole('button', { name: '智能整理' }).click();
  await next.getByText('市场结构已整理').waitFor();
  await expo.getByPlaceholder('例如：GTA VI 会在 2026 年再次宣布延期吗？').fill(prompt);
  await expo.getByText('智能整理').locator('xpath=..').evaluate((element) => element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })));
  await expo.getByText('市场结构已整理').waitFor({ timeout: 60000 });

  const draft = {
    next: { validation: await box(next.locator('.ai-validation')), marketInfo: await textBox(next, '市场信息'), titleLabel: await textBox(next, '规范问题'), category: await box(next.locator('.mobile-category-field')), deadline: await textBox(next, '截止日期'), source: await textBox(next, '主要结算来源'), rule: await textBox(next, '结算规则'), notice: await textBox(next, '发布前检查'), preview: await box(next.getByRole('button', { name: '预览市场' })) },
    expo: { validationTitle: await textBox(expo, '市场结构已整理'), marketInfo: await textBox(expo, '市场信息'), titleLabel: await textBox(expo, '规范问题'), categoryLabel: await textBox(expo, '分类'), deadline: await textBox(expo, '截止日期'), source: await textBox(expo, '主要结算来源'), rule: await textBox(expo, '结算规则'), notice: await textBox(expo, '发布前检查'), preview: await box(expo.getByText('预览市场').locator('xpath=..')) },
  };

  await next.getByRole('button', { name: '预览市场' }).click();
  await next.getByText('这是用户在首页看到的样子').waitFor();
  await expo.getByText('预览市场').locator('xpath=..').evaluate((element) => element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })));
  await expo.getByText('这是用户在首页看到的样子').waitFor({ timeout: 60000 });

  const expoQuestion = expo.getByText(/OpenAI 会在今年发布新的旗舰模型吗/).first();
  const preview = {
    next: { heading: await box(next.locator('.create-preview .create-section-head')), card: await box(next.locator('.mobile-preview-card')), rules: await box(next.locator('.mobile-preview-rules')), actions: await box(next.locator('.create-preview .create-actions')), question: await box(next.getByText(/OpenAI 会在今年发布新的旗舰模型吗/).first()) },
    expo: { headingTitle: await textBox(expo, '这是用户在首页看到的样子'), card: await box(expoQuestion.locator('xpath=../../../../..')), rules: await box(expo.getByText('结算规则', { exact: true }).first().locator('xpath=..')), actions: await box(expo.getByText('返回编辑').locator('xpath=../..')), question: await box(expoQuestion) },
  };

  report.create = { idea, draft, preview };
}

await auditHome();
await auditExplore();
await auditMarket();
await auditMe();
await auditPublicUser();
await auditNotifications();
await auditSettings();
await auditTrade();
await auditCreate();
await auditDarkHome();

console.log(JSON.stringify(report, null, 2));
await expoContext.close();
await nextContext.close();
await browser.close();
