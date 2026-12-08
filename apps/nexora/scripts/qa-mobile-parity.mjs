import { spawnSync } from 'node:child_process';

const cases = [
  { width: 440, height: 956, name: 'iPhone 16 Pro Max' },
  { width: 390, height: 844, name: 'compact phone' },
];

const failures = [];
const passes = [];

function fail(message) { failures.push(message); console.error('FAIL', message); }
function pass(message) { passes.push(message); console.log('PASS', message); }
function runAudit(width, height) {
  const result = spawnSync(process.execPath, ['scripts/audit-mobile-parity.mjs'], {
    cwd: process.cwd(),
    env: { ...process.env, PARITY_WIDTH: String(width), PARITY_HEIGHT: String(height) },
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    timeout: 180000,
  });
  if (result.status !== 0) throw new Error(`parity audit ${width}x${height} failed:\n${result.stderr || result.stdout}`);
  return JSON.parse(result.stdout);
}
function near(a, b, tolerance = 1) { return Math.abs(a - b) <= tolerance; }
function assertValue(label, actual, expected, tolerance = 1) {
  if (!near(actual, expected, tolerance)) fail(`${label}: ${actual} vs ${expected} (tol ${tolerance})`);
}
function assertBox(label, actual, expected, tolerance = 1, keys = ['x', 'y', 'w', 'h']) {
  if (!actual || !expected) return fail(`${label}: missing box`);
  for (const key of keys) assertValue(`${label}.${key}`, actual[key], expected[key], tolerance);
}
function assertSame(label, actual, expected) {
  if (actual !== expected) fail(`${label}: ${actual} vs ${expected}`);
}
function right(box) { return box.x + box.w; }
function assertNoOverflow(label, base) {
  if (!base) return fail(`${label}: missing base metrics`);
  if (base.overflowX !== 0) fail(`${label}: horizontal overflow ${base.overflowX}px`);
}

for (const testCase of cases) {
  const { width, height, name } = testCase;
  const failuresAtStart = failures.length;
  console.log(`\n=== ${name} ${width}x${height} ===`);
  const r = runAudit(width, height);

  for (const [pageName, page] of Object.entries(r)) {
    const nextBase = page?.next?.base ?? page?.idea?.next?.base;
    if (nextBase) assertNoOverflow(`${name} ${pageName}`, nextBase);
  }

  // Semantic theme foundation: catches missing :root variables / BOM regressions.
  assertSame(`${name} brand text color`, r.home.next.brand.color, r.home.expo.brand.color);
  assertSame(`${name} home surface`, r.home.next.header.background, 'rgb(255, 255, 255)');
  assertSame(`${name} YES background`, r.home.next.yes.background, 'rgb(238, 244, 255)');
  assertSame(`${name} create input text color`, r.create.idea.next.input.color, r.create.idea.expo.input.color);
  assertSame(`${name} trade sheet surface`, r.trade.next.sheet.background, r.trade.expo.sheet.background);
  assertSame(`${name} dark header surface`, r.darkHome.next.header.background, r.darkHome.expo.header.background);
  assertSame(`${name} dark filter surface`, r.darkHome.next.filter.background, r.darkHome.expo.filter.background);
  assertSame(`${name} dark page background`, r.darkHome.next.page.background, r.darkHome.expo.page.background);
  assertSame(`${name} dark title color`, r.darkHome.next.title.color, r.darkHome.expo.title.color);
  assertSame(`${name} dark YES background`, r.darkHome.next.yes.background, r.darkHome.expo.yes.background);
  assertSame(`${name} dark NO background`, r.darkHome.next.no.background, r.darkHome.expo.no.background);
  assertSame(`${name} dark bottom nav surface`, r.darkHome.next.bottom.background, r.darkHome.expo.header.background);

  // Home — same mobile visual language, not just same content.
  assertBox(`${name} home brand`, r.home.next.brand, r.home.expo.brand, 0.6);
  assertBox(`${name} home title`, r.home.next.title, r.home.expo.title, 0.6);
  assertBox(`${name} home YES control`, r.home.next.yes, r.home.expo.yes, 0.6, ['x', 'y', 'w', 'h']);
  assertValue(`${name} home probability right edge`, right(r.home.next.probability), right(r.home.expo.probability), 0.6);
  assertValue(`${name} home probability y`, r.home.next.probability.y, r.home.expo.probability.y, 1.1);
  assertValue(`${name} home FAB size`, r.home.next.fab.w, 44, 0.1);
  assertValue(`${name} home FAB right inset`, width - right(r.home.next.fab), 18, 0.6);
  assertValue(`${name} bottom nav height`, r.home.next.bottom.h, 63, 0.6);
  assertValue(`${name} bottom nav bottom`, r.home.next.bottom.y + r.home.next.bottom.h, height, 0.6);

  // Stack screens.
  assertBox(`${name} explore title`, r.explore.next.title, r.explore.expo.title, 0.6);
  assertBox(`${name} explore hot heading`, r.explore.next.hot, r.explore.expo.hot, 0.6);
  assertBox(`${name} explore category heading`, r.explore.next.category, r.explore.expo.category, 0.6);
  assertBox(`${name} explore leaderboard heading`, r.explore.next.rank, r.explore.expo.rank, 0.6);
  assertBox(`${name} notifications title`, r.notifications.next.title, r.notifications.expo.title, 0.6);
  assertValue(`${name} notification first-row title y`, r.notifications.next.rowText.y, r.notifications.expo.rowText.y, 0.6);
  assertValue(`${name} notification first-row title h`, r.notifications.next.rowText.h, r.notifications.expo.rowText.h, 0.6);
  assertBox(`${name} settings appearance heading`, r.settings.next.appearance, r.settings.expo.appearance, 0.6);

  // Market detail — the full vertical rhythm should not accumulate drift.
  assertBox(`${name} market title`, r.market.next.title, r.market.expo.title, 0.6);
  assertValue(`${name} market info start`, r.market.next.info.y, r.market.expo.rules.y, 0.6);
  assertValue(`${name} market related start`, r.market.next.related.y, r.market.expo.related.y, 0.7);
  assertValue(`${name} market sticky bottom`, r.market.next.sticky.y + r.market.next.sticky.h, height, 0.6);
  assertValue(`${name} market sticky height`, r.market.next.sticky.h, 73, 0.6);

  // Me / public profile section anchors.
  assertBox(`${name} me name`, r.me.next.name, r.me.expo.name, 0.6);
  assertBox(`${name} me performance label`, r.me.next.performanceLabel, r.me.expo.performanceLabel, 0.6, ['x', 'y', 'h']);
  assertBox(`${name} me accuracy`, r.me.next.accuracy, r.me.expo.accuracy, 0.8, ['x', 'y', 'h']);
  assertBox(`${name} me specialties heading`, r.me.next.specialtyLabel, r.me.expo.specialty, 0.6, ['x', 'y', 'h']);
  assertValue(`${name} me segmented tabs center`, r.me.next.tabs.y + r.me.next.tabs.h / 2, r.me.expo.tab.y + r.me.expo.tab.h / 2, 0.6);
  assertBox(`${name} me first position title`, r.me.next.positionTitle, r.me.expo.positionTitle, 0.8, ['x', 'y', 'h']);
  assertBox(`${name} me footnote`, r.me.next.footnoteText, r.me.expo.footnoteText, 0.6, ['x', 'y', 'h']);
  assertBox(`${name} public profile name`, r.publicUser.next.name, r.publicUser.expo.name, 0.6, ['x', 'y', 'h']);
  assertBox(`${name} public profile bio`, r.publicUser.next.bio, r.publicUser.expo.bio, 0.6);
  assertBox(`${name} public specialty heading`, r.publicUser.next.specialtyLabel, r.publicUser.expo.specialty, 0.6, ['x', 'y', 'h']);
  assertBox(`${name} public recent heading`, r.publicUser.next.recentLabel, r.publicUser.expo.recent, 0.6, ['x', 'y', 'h']);
  assertBox(`${name} public created heading`, r.publicUser.next.createdLabel, r.publicUser.expo.created, 0.6, ['x', 'y', 'h']);

  // Trade bottom sheet.
  assertBox(`${name} trade sheet`, r.trade.next.sheet, r.trade.expo.sheet, 1.1);
  assertBox(`${name} trade title`, r.trade.next.title, r.trade.expo.title, 1.1);
  assertBox(`${name} trade amount input wrapper`, r.trade.next.input, r.trade.expo.input, 0.6);

  // Create: Idea.
  for (const key of ['kicker', 'title', 'body', 'input']) {
    assertBox(`${name} create idea ${key}`, r.create.idea.next[key], r.create.idea.expo[key], 0.6);
  }
  assertBox(`${name} create idea button`, r.create.idea.next.button, r.create.idea.expo.button, 0.6, ['x', 'y', 'w', 'h']);

  // Create: Draft anchors, to prevent CSS block-margin / textarea baseline drift.
  for (const key of ['marketInfo', 'titleLabel', 'deadline', 'source', 'rule', 'notice', 'preview']) {
    assertBox(`${name} create draft ${key}`, r.create.draft.next[key], r.create.draft.expo[key], 0.6, ['x', 'y', 'w', 'h']);
  }
  assertValue(`${name} create category label y`, r.create.draft.next.category.y, r.create.draft.expo.categoryLabel.y, 0.6);

  // Create: Preview — four major vertical blocks must stay locked to Expo.
  assertBox(`${name} create preview card`, r.create.preview.next.card, r.create.preview.expo.card, 0.6);
  assertBox(`${name} create preview rules`, r.create.preview.next.rules, r.create.preview.expo.rules, 0.6);
  assertBox(`${name} create preview actions`, r.create.preview.next.actions, r.create.preview.expo.actions, 0.6);
  assertBox(`${name} create preview question`, r.create.preview.next.question, r.create.preview.expo.question, 0.6);

  // This line is intentionally last per viewport; output remains compact on success.
  if (failures.length === failuresAtStart) pass(`${name} mobile parity checks complete`);
}

console.log(`\nParity assertions: ${passes.length} passed groups, ${failures.length} failures`);
if (failures.length) {
  console.error(failures.map((item) => `- ${item}`).join('\n'));
  process.exit(1);
}
console.log('MOBILE PARITY PASS');
