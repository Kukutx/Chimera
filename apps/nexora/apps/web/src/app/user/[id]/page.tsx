'use client';

import type { PublicUserProfile } from '@prediction/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { MarketCard } from '../../../components/market-card';
import { predictionApi } from '../../../lib/api';

export default function PublicUserPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['public-profile', id], queryFn: () => predictionApi.getPublicProfile(id) });
  const follow = useMutation({
    mutationFn: (next:boolean)=>predictionApi.setUserFollowed(id,next),
    onSuccess: async(value)=>{
      queryClient.setQueryData<PublicUserProfile | null | undefined>(['public-profile', id], (current) => {
        if (!current) return current;
        const delta = value.followed === current.followedByViewer ? 0 : value.followed ? 1 : -1;
        return { ...current, followedByViewer: value.followed, followerCount: Math.max(0, (current.followerCount ?? 0) + delta) };
      });
      await queryClient.invalidateQueries({queryKey:['public-profile',id]});
    },
  });
  if(profile.isLoading) return <div className="detail-skeleton"><i/><i/><i/></div>;
  if(!profile.data) return <div className="empty-state"><b>用户不存在</b><span>这个预测者可能已经离开或链接无效。</span><Link href="/explore">返回探索</Link></div>;
  const user=profile.data;

  return <div className="public-profile">
    <div className="public-profile-head"><span className="public-avatar">{user.displayName[0]}</span><div><h1>{user.displayName}</h1><p>{user.handle}{user.location?` · ${user.location}`:''}</p></div>{user.id!=='me'?<button className={user.followedByViewer?'secondary-button':'primary-button'} disabled={follow.isPending} onClick={()=>follow.mutate(!user.followedByViewer)}>{user.followedByViewer?'已关注':'关注'}</button>:null}</div>
    {user.bio?<p className="public-bio">{user.bio}</p>:null}

    <div className="stats-grid"><Metric value={`${user.accuracy}%`} label="准确率"/><Metric value={user.predictionCount.toLocaleString('en-US')} label="预测"/><Metric value={`#${user.globalRank}`} label="全球排名"/><Metric value={(user.followerCount??0).toLocaleString('en-US')} label="关注者"/></div>

    <section className="content-section public-specialties"><div className="section-head"><b>擅长领域</b></div><div className="specialty-grid">{user.specialties.map((item)=><div className="specialty-card" key={item.label}><span>{item.label}</span><b>{item.accuracy}%</b></div>)}</div></section>

    <section className="content-section public-recent"><div className="section-head"><b>最近预测</b></div>{user.recentPositions.map((position)=><Link className="position-row" href={`/market/${position.marketId}`} key={position.id}><div><strong>{position.marketTitle}</strong><span className={position.side==='YES'?'yes-text':'no-text'}>{position.side} · {position.stake.toLocaleString('en-US')} P</span></div><b className={position.pnl>=0?'pnl-pos':'pnl-neg'}>{position.pnl>=0?'+':''}{position.pnl} P</b><ChevronRight className="position-chevron" size={15}/></Link>)}</section>

    {user.createdMarkets.length?<section className="content-section public-created"><div className="section-head"><b>创建的预测</b></div><div className="desktop-created-markets">{user.createdMarkets.map((market)=><Link href={`/market/${market.id}`} className="related-link" key={market.id}><div><strong>{market.title}</strong><span>{market.participantCount.toLocaleString('en-US')} 参与</span></div><b>{market.probabilityYes}%</b></Link>)}</div><div className="mobile-created-markets">{user.createdMarkets.map((market)=><MarketCard key={market.id} market={market}/>)}</div></section>:null}
  </div>;
}

function Metric({value,label}:{value:string;label:string}){return <div className="metric"><b>{value}</b><span>{label}</span></div>}
