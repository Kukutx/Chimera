'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { MarketCard } from '../components/market-card';
import { predictionApi } from '../lib/api';

const filters = ['精选', '热门', '最新', '即将结算'] as const;

export default function HomePage() {
  const [filter, setFilter] = useState<(typeof filters)[number]>('精选');
  const markets = useQuery({ queryKey: ['markets'], queryFn: () => predictionApi.listMarkets() });
  const visible = useMemo(() => {
    const source = (markets.data ?? []).filter((market) => market.status !== 'CANCELLED');
    if (filter === '热门') return [...source].sort((a, b) => b.participantCount - a.participantCount);
    if (filter === '最新') return [...source].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (filter === '即将结算') return [...source].sort((a, b) => a.closesAt.localeCompare(b.closesAt));
    return source;
  }, [filter, markets.data]);

  return <>
    <div className="page-head home-page-head"><div><h1>预测</h1><p>用记录检验判断，而不是记忆。</p></div><div className="filter-row">{filters.map((item) => <button key={item} className={`pill-button ${filter === item ? 'active' : ''}`} onClick={() => setFilter(item)}>{item}</button>)}</div></div>
    {markets.isLoading ? <div className="skeleton-feed">{[0,1,2,3].map((item)=><div className="skeleton-market" key={item}><i/><i/><i/></div>)}</div> : null}
    {markets.error ? <div className="empty-state"><b>市场加载失败</b><span>{markets.error.message}</span><button onClick={()=>markets.refetch()}>重新加载</button></div> : null}
    {!markets.isLoading && !markets.error ? <div className="feed">{visible.map((market) => <MarketCard market={market} key={market.id} />)}</div> : null}
  </>;
}
