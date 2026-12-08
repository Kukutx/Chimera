'use client';

import type { MarketCategory } from '@prediction/contracts';
import { categoryLabels, formatCompactCount } from '@prediction/domain';
import { useQuery } from '@tanstack/react-query';
import { BriefcaseBusiness, ChevronRight, Clapperboard, Cpu, Gamepad2, Globe2, Search, Trophy, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { predictionApi } from '../../lib/api';

const categoryIconMap = { AI_TECH: Cpu, GAMING: Gamepad2, SPORTS: Trophy, BUSINESS: BriefcaseBusiness, WORLD: Globe2, ENTERTAINMENT: Clapperboard } as const;

export default function ExplorePage() {
  const [query, setQuery] = useState('');
  const explore = useQuery({ queryKey: ['explore', query], queryFn: () => predictionApi.search(query) });
  const hasResults = Boolean((explore.data?.markets.length ?? 0) || (explore.data?.users.length ?? 0));

  return <div className="explore-page">
    <section className="explore-main">
      <div className="page-head compact"><div><h1>探索</h1><p>找到值得判断的问题和长期表现稳定的预测者。</p></div></div>
      <div className="explore-search"><Search size={18} strokeWidth={1.8} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索预测、板块或用户" />{query ? <button className="explore-clear" aria-label="清空搜索" onClick={() => setQuery('')}><X size={16} /></button> : null}</div>
      {explore.isLoading ? <div className="skeleton-market"><i/><i/><i/></div> : null}
      {query && !explore.isLoading && !hasResults ? <div className="empty-state"><b>没有找到结果</b><span>没有与“{query}”匹配的市场或预测者。</span></div> : null}

      {(explore.data?.markets.length ?? 0) > 0 ? <section className="content-section explore-markets"><div className="section-head"><b>{query ? '市场' : '热门预测'}</b>{query ? <span>{explore.data?.markets.length} 条</span> : null}</div>{explore.data!.markets.map((market) => <Link className="search-result" key={market.id} href={`/market/${market.id}`}><div><strong>{market.title}</strong><small>{categoryLabels[market.category]} · {formatCompactCount(market.participantCount)} 参与</small></div><b>{market.probabilityYes}%</b><ChevronRight className="result-chevron" size={15} /></Link>)}</section> : null}

      {(explore.data?.users.length ?? 0) > 0 ? <section className="content-section explore-users"><div className="section-head"><b>{query ? '预测者' : '值得关注'}</b><span>准确率</span></div>{explore.data!.users.map((user) => <Link className="user-result" href={`/user/${user.id}`} key={user.id}><span className="mini-avatar">{user.displayName[0]}</span><div><strong>{user.handle}</strong><small>{user.specialty ?? '综合预测'}</small></div><b>{user.accuracy ?? '—'}%</b><ChevronRight className="result-chevron" size={15} /></Link>)}</section> : null}
    </section>

    {!query ? <aside className="explore-aside">
      <section className="rail-section explore-categories"><div className="rail-head"><b>板块</b></div><div className="category-grid">{(Object.keys(categoryLabels) as MarketCategory[]).map((key, index) => { const Icon = categoryIconMap[key]; return <button className={`category-cell ${index % 2 === 0 ? 'category-divider' : ''}`} key={key} onClick={() => setQuery(categoryLabels[key])}><Icon size={18} strokeWidth={1.8} /><span>{categoryLabels[key]}</span><ChevronRight size={14} /></button>; })}</div></section>
      <section className="rail-section explore-leaderboard"><div className="rail-head"><b>本周排行榜</b><span>准确率</span></div><div className="explore-rank-list">{(explore.data?.leaderboard ?? []).map((entry) => <Link href={`/user/${entry.userId}`} className="rank-line" key={entry.userId}><span className="rank-number">#{entry.rank}</span><span className="mini-avatar">{entry.displayName[0]}</span><div><strong>{entry.handle}</strong><small>{entry.specialty}</small></div><b>{entry.accuracy}%</b><ChevronRight className="result-chevron" size={15} /></Link>)}</div></section>
    </aside> : null}
  </div>;
}
