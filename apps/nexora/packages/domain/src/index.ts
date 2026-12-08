import type { Market, MarketCategory, MarketStatus, PredictionSide } from '@prediction/contracts';

export const categoryLabels: Record<MarketCategory, string> = {
  AI_TECH: 'AI & 科技',
  GAMING: '游戏',
  SPORTS: '体育',
  BUSINESS: '商业',
  WORLD: '世界',
  ENTERTAINMENT: '娱乐',
};

export const marketStatusLabels: Record<MarketStatus, string> = {
  OPEN: '进行中',
  RESOLVING: '结算中',
  RESOLVED: '已结算',
  CANCELLED: '已取消',
};

export function probabilityForSide(market: Pick<Market, 'probabilityYes'>, side: PredictionSide): number {
  return side === 'YES' ? market.probabilityYes : 100 - market.probabilityYes;
}

export function estimatePayout(stake: number, probability: number): number {
  if (!Number.isFinite(stake) || stake <= 0) return 0;
  const clamped = Math.min(99, Math.max(1, probability));
  return Math.round(stake / (clamped / 100));
}

export function estimatePrototypeProbabilityMove(probabilityYes: number, side: PredictionSide, stake: number): number {
  const direction = side === 'YES' ? 1 : -1;
  const strength = Math.min(7, Math.max(0.4, Math.log10(Math.max(10, stake)) * 1.65));
  return Math.round(Math.min(96, Math.max(4, probabilityYes + direction * strength)) * 10) / 10;
}

export function formatCompactCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}K`;
  return String(value);
}

export function marketIsOpen(market: Pick<Market, 'status'>): boolean {
  return market.status === 'OPEN';
}

export function relativeTime(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  return new Date(iso).toLocaleDateString('zh-CN');
}
