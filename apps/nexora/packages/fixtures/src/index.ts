import type { PredictionApi } from '@prediction/api-client';
import type {
  AppNotification,
  CreateMarketInput,
  LeaderboardEntry,
  Market,
  MarketCategory,
  MarketComment,
  MarketExperience,
  Position,
  PublicUserProfile,
  UserProfile,
  UserSummary,
} from '@prediction/contracts';
import {
  categoryLabels,
  estimatePayout,
  estimatePrototypeProbabilityMove,
  marketIsOpen,
  probabilityForSide,
} from '@prediction/domain';

export { categoryLabels } from '@prediction/domain';

const nowIso = () => new Date().toISOString();
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const users: Record<string, UserProfile> = {
  me: {
    id: 'me', handle: '@nova', displayName: 'Nova', location: 'Lisbon',
    bio: '关注 AI、消费科技和游戏。用记录而不是记忆检验判断。',
    points: 10000, accuracy: 71, predictionCount: 1284, globalRank: 126, streak: 7,
    followerCount: 386, followingCount: 72,
    specialties: [{ label: 'AI', accuracy: 78 }, { label: 'Apple', accuracy: 74 }, { label: 'Gaming', accuracy: 70 }],
  },
  'u-marco': {
    id: 'u-marco', handle: '@MarcoAI', displayName: 'Marco', location: 'Berlin',
    bio: 'AI 产品、模型发布与开发者生态。', points: 0, accuracy: 78, predictionCount: 942, globalRank: 1, streak: 12,
    followerCount: 12840, followingCount: 210, specialties: [{ label: 'AI', accuracy: 84 }, { label: '科技', accuracy: 80 }, { label: '商业', accuracy: 72 }],
  },
  'u-elena': {
    id: 'u-elena', handle: '@ElenaF1', displayName: 'Elena', location: 'Monza',
    bio: 'F1、足球和赛事数据。', points: 0, accuracy: 76, predictionCount: 761, globalRank: 2, streak: 5,
    followerCount: 8930, followingCount: 144, specialties: [{ label: '体育', accuracy: 82 }, { label: 'F1', accuracy: 86 }, { label: '足球', accuracy: 75 }],
  },
  'u-kaito': {
    id: 'u-kaito', handle: '@Kaito', displayName: 'Kaito', location: 'Tokyo',
    bio: '游戏行业、主机与大型发行。', points: 0, accuracy: 74, predictionCount: 684, globalRank: 3, streak: 4,
    followerCount: 7640, followingCount: 188, specialties: [{ label: '游戏', accuracy: 83 }, { label: '娱乐', accuracy: 72 }, { label: '科技', accuracy: 69 }],
  },
  'u-luna': {
    id: 'u-luna', handle: '@LunaTech', displayName: 'Luna', location: 'San Francisco',
    bio: 'Apple、芯片和硬件供应链。', points: 0, accuracy: 76, predictionCount: 592, globalRank: 8, streak: 9,
    followerCount: 6280, followingCount: 93, specialties: [{ label: 'Apple', accuracy: 84 }, { label: '芯片', accuracy: 79 }, { label: 'AI', accuracy: 73 }],
  },
  'u-fin': {
    id: 'u-fin', handle: '@FinScope', displayName: 'FinScope', location: 'London',
    bio: '大型科技股、估值与市场结构。', points: 0, accuracy: 74, predictionCount: 1104, globalRank: 14, streak: 3,
    followerCount: 5520, followingCount: 118, specialties: [{ label: '商业', accuracy: 81 }, { label: '科技', accuracy: 76 }, { label: '世界', accuracy: 69 }],
  },
  'u-aria': {
    id: 'u-aria', handle: '@Aria', displayName: 'Aria', location: 'Paris',
    bio: '科技新闻和文化趋势。', points: 0, accuracy: 73, predictionCount: 452, globalRank: 31, streak: 6,
    followerCount: 2890, followingCount: 166, specialties: [{ label: '科技', accuracy: 77 }, { label: '娱乐', accuracy: 75 }, { label: '世界', accuracy: 67 }],
  },
  'u-signal': {
    id: 'u-signal', handle: '@SignalLab', displayName: 'SignalLab', location: 'New York',
    bio: '数据驱动的事件预测。', points: 0, accuracy: 82, predictionCount: 1560, globalRank: 4, streak: 16,
    followerCount: 18320, followingCount: 62, specialties: [{ label: 'AI', accuracy: 86 }, { label: '商业', accuracy: 84 }, { label: '世界', accuracy: 76 }],
  },
};

function summary(id: string, specialty?: string): UserSummary {
  const user = users[id];
  return { id: user.id, handle: user.handle, displayName: user.displayName, accuracy: user.accuracy, specialty };
}

export const fixtureMarkets: Market[] = [
  {
    id: 'gpt-6-2026', slug: 'openai-gpt-6-2026',
    title: 'OpenAI 会在 2026 年 12 月 31 日前正式发布 GPT-6 吗？',
    category: 'AI_TECH', probabilityYes: 68, status: 'OPEN', closesAt: '2026-12-31T22:59:00.000Z',
    participantCount: 18400, commentCount: 624, weeklyDelta: 5.8,
    resolutionRule: '如果 OpenAI 在截止日期前通过官方渠道公开宣布 GPT-6 已正式发布，并向公众或客户开放使用，则结算为 YES。',
    sources: [{ label: 'OpenAI 官方网站' }, { label: 'OpenAI 官方公告' }],
    createdBy: summary('u-marco', 'AI'), createdAt: '2026-08-11T09:00:00.000Z',
  },
  {
    id: 'gta-vi-delay', slug: 'gta-vi-delay-again-2026',
    title: 'Rockstar Games 会在 2026 年再次宣布 GTA VI 延期吗？',
    category: 'GAMING', probabilityYes: 43, status: 'OPEN', closesAt: '2026-12-04T22:59:00.000Z',
    participantCount: 31800, commentCount: 1482, weeklyDelta: 6.2,
    resolutionRule: '如果 Rockstar Games 在截止日前正式宣布 GTA VI 的公开发售日期较当前已公布日期再次推迟，则结算为 YES。',
    sources: [{ label: 'Rockstar Games 官方网站' }, { label: 'Rockstar 官方社交账号' }],
    createdBy: summary('u-kaito', '游戏'), createdAt: '2026-07-19T12:20:00.000Z',
  },
  {
    id: 'apple-m6-september', slug: 'apple-m6-macbook-pro-september-2026',
    title: 'Apple 会在 2026 年 9 月 30 日前发布搭载 M6 的 MacBook Pro 吗？',
    category: 'AI_TECH', probabilityYes: 74, status: 'OPEN', closesAt: '2026-09-30T21:59:00.000Z',
    participantCount: 9700, commentCount: 311, weeklyDelta: 9.1,
    resolutionRule: '如果 Apple 在截止日前正式发布搭载 M6 系列芯片的 MacBook Pro，则结算为 YES。',
    sources: [{ label: 'Apple Newsroom' }, { label: 'Apple 官方产品页' }],
    createdBy: summary('u-luna', 'Apple'), createdAt: '2026-08-25T15:00:00.000Z',
  },
  {
    id: 'nvidia-6t', slug: 'nvidia-six-trillion-2026',
    title: 'NVIDIA 市值会在 2026 年底前首次突破 6 万亿美元吗？',
    category: 'BUSINESS', probabilityYes: 38, status: 'OPEN', closesAt: '2026-12-31T22:59:00.000Z',
    participantCount: 7300, commentCount: 202, weeklyDelta: -3.0,
    resolutionRule: '若 NVIDIA 盘中或收盘总市值在截止日前首次达到或超过 6 万亿美元，则结算为 YES。',
    sources: [{ label: 'NASDAQ' }, { label: '主要市场数据源' }],
    createdBy: summary('u-fin', '商业'), createdAt: '2026-08-22T10:00:00.000Z',
  },
  {
    id: 'serie-a-early', slug: 'serie-a-early-champion',
    title: '意甲冠军会在本赛季最后一轮前提前产生吗？',
    category: 'SPORTS', probabilityYes: 56, status: 'OPEN', closesAt: '2027-05-15T21:59:00.000Z',
    participantCount: 6400, commentCount: 129, weeklyDelta: 2.4,
    resolutionRule: '若在最后一轮开始前冠军已经数学上锁定，则结算为 YES。',
    sources: [{ label: '意甲官方' }, { label: '主流赛事数据源' }],
    createdBy: summary('u-elena', '体育'), createdAt: '2026-08-28T08:30:00.000Z',
  },
  {
    id: 'gamescom-best-show', slug: 'gamescom-best-show-2026',
    title: '今年 Gamescom Opening Night Live 会公布至少 3 个全新 AAA IP 吗？',
    category: 'GAMING', probabilityYes: 51, status: 'RESOLVING', closesAt: '2026-08-27T21:00:00.000Z',
    participantCount: 5100, commentCount: 188, weeklyDelta: 0,
    resolutionRule: '以 Opening Night Live 官方节目及发行商公告为准，至少三个此前未公开的 AAA 新 IP 被正式公布则为 YES。',
    sources: [{ label: 'Gamescom 官方节目单' }, { label: '发行商官方公告' }],
    createdBy: summary('u-kaito', '游戏'), createdAt: '2026-07-30T14:00:00.000Z',
  },
  {
    id: 'apple-event-sept', slug: 'apple-event-september-9',
    title: 'Apple 会在 2026 年 9 月 10 日前举行秋季新品发布会吗？',
    category: 'AI_TECH', probabilityYes: 93, status: 'RESOLVED', closesAt: '2026-09-10T21:59:00.000Z',
    participantCount: 22100, commentCount: 842, weeklyDelta: 0,
    resolutionRule: 'Apple 在截止日前举行官方秋季新品发布活动即结算为 YES。',
    sources: [{ label: 'Apple Events' }, { label: 'Apple Newsroom' }],
    createdBy: summary('u-luna', 'Apple'), createdAt: '2026-07-22T12:00:00.000Z', resolvedOutcome: 'YES', resolvedAt: '2026-09-10T09:00:00.000Z',
  },
  {
    id: 'movie-award-cancelled', slug: 'movie-award-cancelled',
    title: '某国际电影节会在 2026 年新增 AI 电影独立奖项吗？',
    category: 'ENTERTAINMENT', probabilityYes: 35, status: 'CANCELLED', closesAt: '2026-11-30T22:59:00.000Z',
    participantCount: 820, commentCount: 36, weeklyDelta: 0,
    resolutionRule: '以主办方正式奖项列表为准。由于原问题中的电影节范围存在歧义，该市场已取消。',
    sources: [{ label: '主办方官方公告' }],
    createdBy: summary('u-aria', '娱乐'), createdAt: '2026-08-31T12:00:00.000Z',
  },
];

export const fixtureProfile: UserProfile = users.me;

export const fixturePositions: Position[] = [
  { id: 'p1', marketId: 'gpt-6-2026', marketTitle: 'OpenAI 2026 年发布 GPT-6', side: 'YES', stake: 500, entryProbability: 61, currentProbability: 68, pnl: 124, createdAt: '2026-08-20T10:00:00.000Z' },
  { id: 'p2', marketId: 'gta-vi-delay', marketTitle: 'GTA VI 再次延期', side: 'NO', stake: 200, entryProbability: 48, currentProbability: 43, pnl: 28, createdAt: '2026-08-25T10:00:00.000Z' },
  { id: 'p3', marketId: 'apple-m6-september', marketTitle: 'Apple M6 9 月发布', side: 'YES', stake: 350, entryProbability: 69, currentProbability: 74, pnl: 61, createdAt: '2026-08-29T10:00:00.000Z' },
  { id: 'p4', marketId: 'apple-event-sept', marketTitle: 'Apple 9 月秋季发布会', side: 'YES', stake: 300, entryProbability: 82, currentProbability: 100, pnl: 66, createdAt: '2026-08-12T10:00:00.000Z' },
];

export const fixtureLeaderboard: LeaderboardEntry[] = [
  { rank: 1, userId: 'u-marco', handle: '@MarcoAI', displayName: 'Marco', accuracy: 78, specialty: 'AI / 科技' },
  { rank: 2, userId: 'u-elena', handle: '@ElenaF1', displayName: 'Elena', accuracy: 76, specialty: '体育' },
  { rank: 3, userId: 'u-kaito', handle: '@Kaito', displayName: 'Kaito', accuracy: 74, specialty: '游戏' },
  { rank: 4, userId: 'u-signal', handle: '@SignalLab', displayName: 'SignalLab', accuracy: 82, specialty: 'AI / 商业' },
];

let markets = fixtureMarkets.map((market) => ({ ...market }));
let positions = fixturePositions.map((position) => ({ ...position }));
let points = fixtureProfile.points;
const watched = new Set<string>(['gpt-6-2026', 'apple-m6-september', 'nvidia-6t']);
const followedUsers = new Set<string>(['u-marco']);

const commentBodies: Record<string, Array<{ user: string; side?: 'YES' | 'NO'; stake?: number; body: string }>> = {
  'gpt-6-2026': [
    { user: 'u-marco', side: 'YES', stake: 1250, body: '我更看重正式命名，而不是模型能力本身。只要官方开始明确用 GPT-6 命名，概率会很快重新定价。' },
    { user: 'u-fin', side: 'NO', stake: 680, body: '近期公开信号更像持续迭代现有系列。除非出现官方预告，否则我不会继续追 YES。' },
    { user: 'u-kaito', body: '关键观察点是开发者活动和官方博客，而不是二手爆料。' },
  ],
  'gta-vi-delay': [
    { user: 'u-kaito', side: 'YES', stake: 1600, body: '制作规模仍然是最大不确定性。任何官方招聘和评级节奏变化都值得盯。' },
    { user: 'u-aria', side: 'NO', stake: 420, body: '当前宣发已经进入更确定阶段，我认为再次延期的门槛比市场想象得高。' },
    { user: 'u-signal', body: '不要把传闻数量当证据，真正有效的是发行窗口和官方材料之间是否出现矛盾。' },
  ],
  'apple-m6-september': [
    { user: 'u-luna', side: 'YES', stake: 980, body: '供应链时间点和软件侧准备都偏向秋季，但“9 月 30 日前”让这个问题比普通年度预测更难。' },
    { user: 'u-marco', side: 'YES', stake: 310, body: '如果发布会只更新手机而没有 Mac，这个市场会瞬间重定价。' },
  ],
  'nvidia-6t': [
    { user: 'u-fin', side: 'NO', stake: 1400, body: '6 万亿美元需要盈利预期继续上修，而不仅仅是估值倍数扩张。当前 38% 对我来说仍偏高。' },
    { user: 'u-signal', side: 'YES', stake: 720, body: '如果下一次财报再次显著超预期，年内出现一次盘中突破并不需要长期维持这个估值。' },
  ],
  'serie-a-early': [
    { user: 'u-elena', side: 'YES', stake: 760, body: '这个问题非常依赖前两名之间的稳定性。冬歇期前积分差会是最重要的先行指标。' },
    { user: 'u-aria', side: 'NO', stake: 180, body: '意甲近年的竞争结构让我更倾向最后两轮才决定。' },
  ],
};

function seedHistory(market: Market): MarketExperience['history'] {
  const anchors = [-13, -9, -11, -5, -7, -3, 0];
  return anchors.map((delta, index) => ({
    at: new Date(Date.now() - (anchors.length - 1 - index) * 24 * 60 * 60_000).toISOString(),
    probabilityYes: Math.min(96, Math.max(4, Math.round((market.probabilityYes + delta) * 10) / 10)),
  }));
}

function seedComments(marketId: string): MarketComment[] {
  return (commentBodies[marketId] ?? [
    { user: 'u-aria', body: '这个市场目前的信息密度还不高，我会等更明确的官方信号再建立仓位。' },
    { user: 'u-signal', side: 'YES' as const, stake: 250, body: '规则本身很清楚，接下来只需要关注主要来源是否出现新的可验证信息。' },
  ]).map((item, index) => ({
    id: `${marketId}-c${index + 1}`,
    author: summary(item.user),
    side: item.side,
    stake: item.stake,
    createdAt: ago(18 + index * 47),
    body: item.body,
    likes: 46 - index * 13,
    replies: index === 0 ? [{ id: `${marketId}-r1`, author: summary('u-luna'), createdAt: ago(9), body: '同意，先把可验证的信息和叙事分开看会更稳。' }] : [],
  }));
}

function seedExperience(market: Market): MarketExperience {
  const comments = seedComments(market.id);
  const participantPool = ['u-signal', 'u-marco', 'u-fin', 'u-luna', 'u-kaito'];
  return {
    history: seedHistory(market),
    comments,
    holders: participantPool.slice(0, 5).map((userId, index) => ({
      rank: index + 1,
      user: summary(userId),
      side: (index === 2 || index === 4 ? 'NO' : 'YES') as 'YES' | 'NO',
      stake: [12400, 8200, 6900, 5100, 4200][index],
    })),
    activity: participantPool.slice(0, 5).map((userId, index) => ({
      id: `${market.id}-a${index + 1}`,
      user: summary(userId),
      side: (index === 2 || index === 4 ? 'NO' : 'YES') as 'YES' | 'NO',
      stake: [900, 250, 400, 120, 300][index],
      createdAt: ago([3, 8, 14, 26, 35][index]),
    })),
    watchedByViewer: watched.has(market.id),
  };
}

const experiences = new Map<string, MarketExperience>(markets.map((market) => [market.id, seedExperience(market)]));

let notifications: AppNotification[] = [
  { id: 'n1', kind: 'MARKET_MOVE', title: 'GPT-6 市场升至 68%', body: '你持有 YES，过去 24 小时上涨 3.2 个百分点。', createdAt: ago(22), read: false, marketId: 'gpt-6-2026' },
  { id: 'n2', kind: 'RESOLUTION', title: 'Apple 秋季发布会市场已结算', body: '结果：YES。你的预测正确，仓位已经计入历史表现。', createdAt: ago(180), read: false, marketId: 'apple-event-sept' },
  { id: 'n3', kind: 'CREATOR', title: '@MarcoAI 创建了新预测', body: 'OpenAI 会在 2026 年底前正式发布 GPT-6 吗？', createdAt: ago(420), read: true, marketId: 'gpt-6-2026', userId: 'u-marco' },
];

// Linear-time replacement for /[?？]+$/, which backtracks quadratically on long runs of question marks.
function stripTrailingQuestionMarks(text: string): string {
  let end = text.length;
  while (end > 0 && (text[end - 1] === '?' || text[end - 1] === '？')) end -= 1;
  return text.slice(0, end);
}

function categoryFromQuestion(question: string): MarketCategory {
  const q = question.toLowerCase();
  if (q.includes('gta') || q.includes('game') || q.includes('游戏')) return 'GAMING';
  if (q.includes('openai') || q.includes('gpt') || q.includes('apple') || q.includes('ai') || q.includes('芯片')) return 'AI_TECH';
  if (q.includes('足球') || q.includes('nba') || q.includes('f1') || q.includes('体育')) return 'SPORTS';
  if (q.includes('市值') || q.includes('公司') || q.includes('商业')) return 'BUSINESS';
  if (q.includes('电影') || q.includes('娱乐')) return 'ENTERTAINMENT';
  return 'WORLD';
}

function updatePositionPnL(marketId: string, probabilityYes: number) {
  positions = positions.map((position) => {
    if (position.marketId !== marketId) return position;
    const direction = position.side === 'YES' ? 1 : -1;
    const pnl = Math.round((probabilityYes - position.entryProbability) * direction * position.stake / 20);
    return { ...position, currentProbability: probabilityYes, pnl };
  });
}

function publicProfile(userId: string): PublicUserProfile | null {
  const profile = users[userId];
  if (!profile) return null;
  const createdMarkets = markets.filter((market) => market.createdBy.id === userId);
  const recentPositions = userId === 'me'
    ? positions.slice(0, 6)
    : markets.slice(0, 3).map((market, index) => ({
      id: `${userId}-position-${index}`,
      marketId: market.id,
      marketTitle: market.title,
      side: (index % 3 === 1 ? 'NO' : 'YES') as 'YES' | 'NO',
      stake: [1250, 680, 420][index],
      entryProbability: Math.max(10, market.probabilityYes - (index + 1) * 3),
      currentProbability: market.probabilityYes,
      pnl: [164, 38, -12][index],
      createdAt: ago(240 + index * 500),
    }));
  return { ...profile, points: userId === 'me' ? points : profile.points, recentPositions, createdMarkets, followedByViewer: followedUsers.has(userId) };
}

export const fixtureApi: PredictionApi = {
  async listMarkets() { return markets.map((market) => ({ ...market })); },
  async getMarket(idOrSlug) { return markets.find((market) => market.id === idOrSlug || market.slug === idOrSlug) ?? null; },
  async search(query) {
    const normalized = query.trim().toLowerCase();
    const filtered = !normalized ? markets.filter((market) => market.status !== 'CANCELLED') : markets.filter((market) => `${market.title} ${categoryLabels[market.category]} ${market.createdBy.handle}`.toLowerCase().includes(normalized));
    const matchedUsers = Object.values(users)
      .filter((user) => user.id !== 'me')
      .filter((user) => !normalized || `${user.handle} ${user.displayName} ${user.specialties.map((item) => item.label).join(' ')}`.toLowerCase().includes(normalized))
      .slice(0, normalized ? 5 : 3)
      .map((user) => summary(user.id, user.specialties[0]?.label));
    return {
      markets: filtered,
      users: matchedUsers,
      leaderboard: fixtureLeaderboard,
      categories: Object.entries(categoryLabels).map(([key, label]) => ({ key: key as MarketCategory, label })),
    };
  },
  async getCurrentProfile() { return { ...fixtureProfile, points }; },
  async getPublicProfile(userId) { return publicProfile(userId); },
  async listPositions() { return positions.map((position) => ({ ...position })); },
  async createPrediction(input) {
    const marketIndex = markets.findIndex((item) => item.id === input.marketId);
    if (marketIndex < 0) throw new Error('Market not found');
    const market = markets[marketIndex];
    if (!marketIsOpen(market)) throw new Error('该市场当前不可预测');
    if (input.stake <= 0 || input.stake > points) throw new Error('积分不足或投入无效');
    const sideProbability = probabilityForSide(market, input.side);
    const probabilityBefore = market.probabilityYes;
    const probabilityAfter = estimatePrototypeProbabilityMove(probabilityBefore, input.side, input.stake);
    points -= input.stake;
    const id = `fixture-${Date.now()}`;
    markets[marketIndex] = { ...market, probabilityYes: probabilityAfter, participantCount: market.participantCount + 1, weeklyDelta: Math.round((market.weeklyDelta + (probabilityAfter - probabilityBefore)) * 10) / 10 };
    positions = [{ id, marketId: market.id, marketTitle: market.title, side: input.side, stake: input.stake, entryProbability: probabilityBefore, currentProbability: probabilityAfter, pnl: 0, createdAt: nowIso() }, ...positions];
    updatePositionPnL(market.id, probabilityAfter);
    const experience = experiences.get(market.id) ?? seedExperience(markets[marketIndex]);
    experience.history = [...experience.history, { at: nowIso(), probabilityYes: probabilityAfter }];
    experience.activity = [{ id: `activity-${Date.now()}`, user: summary('me'), side: input.side, stake: input.stake, createdAt: nowIso() }, ...experience.activity];
    experiences.set(market.id, experience);
    return { id, marketId: market.id, side: input.side, stake: input.stake, estimatedPayout: estimatePayout(input.stake, sideProbability), remainingPoints: points, probabilityBefore, probabilityAfter };
  },
  async createMarket(input: CreateMarketInput) {
    const id = `market-${Date.now()}`;
    const market: Market = {
      id, slug: id, title: input.title, category: input.category, probabilityYes: 50,
      status: 'OPEN', closesAt: input.closesAt, participantCount: 0, commentCount: 0, weeklyDelta: 0,
      resolutionRule: input.resolutionRule, sources: input.sources,
      createdBy: summary('me'), createdAt: nowIso(),
    };
    markets = [market, ...markets];
    experiences.set(id, seedExperience(market));
    return market;
  },
  async suggestMarketDraft(rawQuestion) {
    const category = categoryFromQuestion(rawQuestion);
    const normalized = rawQuestion.toLowerCase().includes('gta')
      ? 'Rockstar Games 会在 2026 年 12 月 31 日前再次宣布 GTA VI 延期吗？'
      : `${stripTrailingQuestionMarks(rawQuestion.trim())}？`;
    return {
      normalizedTitle: normalized,
      category,
      closesAt: '2026-12-31T22:59:00.000Z',
      resolutionRule: '若主要官方来源在截止日前明确确认问题中的事件已经发生，则结算为 YES；否则为 NO。',
      sources: [{ label: '事件相关方官方网站 / 官方公告' }],
      checks: [
        { label: 'YES / NO 结果明确', passed: true },
        { label: '截止时间明确', passed: true },
        { label: '可以客观验证', passed: true },
        { label: '主要结算来源明确', passed: true },
      ],
    };
  },
  async getMarketExperience(marketId) {
    const market = markets.find((item) => item.id === marketId);
    if (!market) throw new Error('Market not found');
    const experience = experiences.get(marketId) ?? seedExperience(market);
    experience.watchedByViewer = watched.has(marketId);
    experiences.set(marketId, experience);
    return {
      ...experience,
      history: [...experience.history],
      comments: experience.comments.map((comment) => ({ ...comment, replies: [...comment.replies] })),
      holders: [...experience.holders],
      activity: [...experience.activity],
    };
  },
  async setMarketWatched(marketId, isWatched) {
    if (isWatched) watched.add(marketId); else watched.delete(marketId);
    const experience = experiences.get(marketId);
    if (experience) experience.watchedByViewer = isWatched;
    return { marketId, watched: isWatched };
  },
  async listWatchedMarketIds() { return [...watched]; },
  async createComment(marketId, body, replyToCommentId) {
    const market = markets.find((item) => item.id === marketId);
    if (!market) throw new Error('Market not found');
    const experience = experiences.get(marketId) ?? seedExperience(market);
    const viewerPosition = positions.find((position) => position.marketId === marketId);
    if (replyToCommentId) {
      const index = experience.comments.findIndex((comment) => comment.id === replyToCommentId);
      if (index < 0) throw new Error('Comment not found');
      const comment = experience.comments[index];
      const updated: MarketComment = { ...comment, replies: [...comment.replies, { id: `reply-${Date.now()}`, author: summary('me'), createdAt: nowIso(), body }] };
      experience.comments[index] = updated;
      experiences.set(marketId, experience);
      return updated;
    }
    const created: MarketComment = {
      id: `comment-${Date.now()}`, author: summary('me'), side: viewerPosition?.side, stake: viewerPosition?.stake,
      createdAt: nowIso(), body, likes: 0, likedByViewer: false, replies: [],
    };
    experience.comments = [created, ...experience.comments];
    experiences.set(marketId, experience);
    markets = markets.map((item) => item.id === marketId ? { ...item, commentCount: item.commentCount + 1 } : item);
    return created;
  },
  async toggleCommentLike(marketId, commentId) {
    const market = markets.find((item) => item.id === marketId);
    if (!market) throw new Error('Market not found');
    const experience = experiences.get(marketId) ?? seedExperience(market);
    const index = experience.comments.findIndex((comment) => comment.id === commentId);
    if (index < 0) throw new Error('Comment not found');
    const current = experience.comments[index];
    const updated = { ...current, likedByViewer: !current.likedByViewer, likes: current.likes + (current.likedByViewer ? -1 : 1) };
    experience.comments[index] = updated;
    experiences.set(marketId, experience);
    return updated;
  },
  async setUserFollowed(userId, followed) {
    if (followed) followedUsers.add(userId); else followedUsers.delete(userId);
    return { userId, followed };
  },
  async listNotifications() { return notifications.map((item) => ({ ...item })); },
  async markNotificationRead(id) { notifications = notifications.map((item) => item.id === id ? { ...item, read: true } : item); },
};
