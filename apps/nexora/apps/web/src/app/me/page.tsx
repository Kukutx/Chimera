'use client';

import { categoryLabels } from '@prediction/domain';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Flame, Settings, Trophy, WalletCards } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type ReactNode } from 'react';
import { MarketCard } from '../../components/market-card';
import { predictionApi } from '../../lib/api';

type Tab = 'positions' | 'created' | 'watching';

export default function MePage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('positions');
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => predictionApi.getCurrentProfile() });
  const positions = useQuery({ queryKey: ['positions'], queryFn: () => predictionApi.listPositions() });
  const markets = useQuery({ queryKey: ['markets'], queryFn: () => predictionApi.listMarkets() });
  const watchedIds = useQuery({ queryKey: ['watchlist'], queryFn: () => predictionApi.listWatchedMarketIds() });
  const created = useMemo(() => (markets.data ?? []).filter((market) => market.createdBy.id === profile.data?.id), [markets.data, profile.data?.id]);
  const watching = useMemo(() => (markets.data ?? []).filter((market) => (watchedIds.data ?? []).includes(market.id)), [markets.data, watchedIds.data]);
  const positionCount = positions.data?.length ?? 0;

  return <section className="profile-page profile-page-v2">
    <div className="profile-identity-row"><div className="profile-avatar profile-avatar-v2">N</div><div className="profile-identity-copy"><h1>{profile.data?.displayName ?? '—'}</h1><p>{profile.data?.handle ?? '—'}{profile.data?.location ? ` · ${profile.data.location}` : ''}</p></div><Link className="icon-button profile-settings" href="/settings" aria-label="设置"><Settings size={20} strokeWidth={1.9}/></Link></div>
    {profile.data?.bio ? <p className="profile-bio-v2">{profile.data.bio}</p> : null}

    <section className="profile-performance">
      <div className="profile-performance-top"><div><span className="profile-eyebrow">预测表现</span><div className="profile-accuracy-line"><strong>{profile.data?.accuracy ?? '—'}%</strong><span>准确率</span></div></div><div className="profile-rank-block"><span className="profile-rank-icon"><Trophy size={16} strokeWidth={1.8}/></span><strong>#{profile.data?.globalRank ?? '—'}</strong><span>全球排名</span></div></div>
      <div className="profile-performance-divider"/>
      <div className="profile-performance-meta"><Meta value={(profile.data?.predictionCount ?? 0).toLocaleString('en-US')} label="预测记录"/><Meta value={`${profile.data?.streak ?? 0} 天`} label="连续预测" icon={<Flame size={13}/>} /><Meta value={`${(profile.data?.points ?? 0).toLocaleString('en-US')} P`} label="可用积分"/></div>
    </section>

    <section className="profile-specialty-v2"><div className="profile-section-head-v2"><b>擅长领域</b><span>长期表现</span></div><div className="profile-specialty-grid-v2">{(profile.data?.specialties ?? []).map((item)=><div className="profile-specialty-card-v2" key={item.label}><span>{item.label}</span><b>{item.accuracy}%</b><i><em style={{width:`${Math.max(8,item.accuracy)}%`}}/></i></div>)}</div></section>

    <nav className="profile-tabs-v2" aria-label="个人内容"><TabButton active={tab==='positions'} onClick={()=>setTab('positions')}>仓位 {positionCount}</TabButton><TabButton active={tab==='created'} onClick={()=>setTab('created')}>创建 {created.length}</TabButton><TabButton active={tab==='watching'} onClick={()=>setTab('watching')}>收藏 {watching.length}</TabButton></nav>

    {tab === 'positions' ? <div className="profile-position-list-v2">{(positions.data ?? []).length ? (positions.data ?? []).map((position,index,list)=><button className={`profile-position-v2 ${index===list.length-1?'last':''}`} key={position.id} onClick={()=>router.push(`/market/${position.marketId}`)}><div className="profile-position-main-v2"><div className="profile-position-title-v2"><span className={`profile-side-badge ${position.side==='YES'?'yes':'no'}`}>{position.side}</span><strong>{position.marketTitle}</strong><ChevronRight size={16}/></div><div className="profile-position-meta-v2"><span>{position.stake.toLocaleString('en-US')} P 投入</span><i>·</i><span>{position.currentProbability}% 当前概率</span></div></div><div className="profile-pnl-v2"><b className={position.pnl>=0?'pnl-pos':'pnl-neg'}>{position.pnl>=0?'+':''}{position.pnl} P</b><span>浮动</span></div></button>) : <div className="empty-state"><b>还没有预测</b><span>找到一个你有把握的问题，开始建立你的预测记录。</span><Link href="/explore">探索市场</Link></div>}</div> : null}

    {tab === 'created' ? <div className="feed profile-created-v2">{created.length ? created.map((market)=><MarketCard key={market.id} market={market}/>) : <div className="empty-state"><b>还没有创建预测</b><span>把一个未来问题整理成可验证市场。</span></div>}</div> : null}

    {tab === 'watching' ? <div className="profile-watch-list profile-watch-list-v2">{watching.length?watching.map((market,index)=><Link key={market.id} href={`/market/${market.id}`} className={`profile-watch-row ${index===watching.length-1?'last':''}`}><div><strong>{market.title}</strong><span>{categoryLabels[market.category]} · 已收藏</span></div><b>{market.probabilityYes}%</b><ChevronRight size={15}/></Link>):<div className="empty-state"><b>收藏列表为空</b><span>在市场详情点击收藏，重要市场会集中出现在这里。</span><Link href="/explore">探索市场</Link></div>}</div> : null}

    <div className="profile-footnote profile-footnote-v2"><WalletCards size={15}/><span>积分仅用于站内预测与排行榜，不可提现。</span></div>
  </section>;
}

function Meta({value,label,icon}:{value:string;label:string;icon?:ReactNode}){return <div className="profile-meta-item-v2"><div>{icon}<b>{value}</b></div><span>{label}</span></div>}
function TabButton({active,onClick,children}:{active:boolean;onClick:()=>void;children:React.ReactNode}){return <button className={active?'active':''} onClick={onClick}>{children}</button>}
