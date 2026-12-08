'use client';

import type { Market, PredictionSide } from '@prediction/contracts';
import { categoryLabels, formatCompactCount, marketIsOpen, marketStatusLabels } from '@prediction/domain';
import { BriefcaseBusiness, Clapperboard, Clock3, Cpu, Gamepad2, Globe2, MessageCircle, Trophy, TrendingDown, TrendingUp, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { TradeDialog } from './trade-dialog';

const categoryIcons = { AI_TECH: Cpu, GAMING: Gamepad2, SPORTS: Trophy, BUSINESS: BriefcaseBusiness, WORLD: Globe2, ENTERTAINMENT: Clapperboard } as const;

export function MarketCard({ market }: { market: Market }) {
  const [side, setSide] = useState<PredictionSide | null>(null);
  const open = marketIsOpen(market);
  const CategoryIcon = categoryIcons[market.category];
  const DeltaIcon = market.weeklyDelta >= 0 ? TrendingUp : TrendingDown;
  const closeDate = new Date(market.closesAt).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });

  return <article className="market-card">
    <Link className="market-main-link" href={`/market/${market.id}`}>
      <div className="market-head-row">
        <div className="market-identity">
          <div className="market-category-icon"><CategoryIcon size={17} strokeWidth={1.8} /></div>
          <div className="market-body">
            <div className="market-meta"><span>{categoryLabels[market.category]}</span><span className="market-deadline">{closeDate} 截止</span></div>
            <h2>{market.title}</h2>
          </div>
        </div>
        <div className="market-prob">
          <strong>{market.probabilityYes}%</strong>
          <small className="market-prob-label">YES</small>
          {open ? <div className={`market-prob-delta ${market.weeklyDelta < 0 ? 'negative' : 'positive'}`}><DeltaIcon size={11} strokeWidth={2} />{Math.abs(market.weeklyDelta).toFixed(1)}%</div> : null}
        </div>
      </div>
      <div className="market-mobile-meta">
        <span><UsersRound size={12} />{formatCompactCount(market.participantCount)}</span>
        <span><MessageCircle size={12} />{formatCompactCount(market.commentCount)}</span>
        <span><Clock3 size={12} />{closeDate}</span>
      </div>
      <div className="market-context">
        <span className={`market-delta ${market.weeklyDelta >= 0 ? 'positive' : 'negative'}`}>{open ? `${market.weeklyDelta >= 0 ? '↑' : '↓'} ${Math.abs(market.weeklyDelta).toFixed(1)}% 本周` : market.status === 'RESOLVED' ? `${marketStatusLabels[market.status]} · ${market.resolvedOutcome}` : marketStatusLabels[market.status]}</span>
        <span>{formatCompactCount(market.participantCount)} 参与 · {formatCompactCount(market.commentCount)} 讨论</span>
      </div>
    </Link>
    {open ? <div className="market-actions"><button className="yes-button" onClick={() => setSide('YES')}><span>YES</span><b>{market.probabilityYes}%</b></button><button className="no-button" onClick={() => setSide('NO')}><span>NO</span><b>{100 - market.probabilityYes}%</b></button></div> : <div className="market-closed">{market.status === 'RESOLVING' ? '已停止新预测，等待结果确认' : market.status === 'CANCELLED' ? '该市场已取消' : `最终结果 ${market.resolvedOutcome}`}</div>}
    <TradeDialog market={market} side={side ?? 'YES'} open={side !== null} onClose={() => setSide(null)} />
  </article>;
}
