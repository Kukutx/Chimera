'use client';

import type { MarketExperience, MarketHistoryPoint, PredictionSide } from '@prediction/contracts';
import { categoryLabels, formatCompactCount, marketIsOpen, marketStatusLabels } from '@prediction/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Bookmark, ChevronRight, Clock3, MessageCircle, Share2, ShieldCheck, TrendingDown, TrendingUp, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState, type ReactNode } from 'react';
import { MarketCommunity } from '../../../components/market-community';
import { TradeDialog } from '../../../components/trade-dialog';
import { predictionApi } from '../../../lib/api';

type Range = '1D' | '1W' | '1M' | '全部';
type InfoTab = 'rules' | 'info';

export default function MarketPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [side, setSide] = useState<PredictionSide | null>(null);
  const [range, setRange] = useState<Range>('1W');
  const [infoTab, setInfoTab] = useState<InfoTab>('rules');
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'shared'>('idle');
  const marketQuery = useQuery({ queryKey: ['market', id], queryFn: () => predictionApi.getMarket(id) });
  const experienceQuery = useQuery({ queryKey: ['market-experience', id], queryFn: () => predictionApi.getMarketExperience(id) });
  const marketsQuery = useQuery({ queryKey: ['markets'], queryFn: () => predictionApi.listMarkets() });
  const positions = useQuery({ queryKey: ['positions'], queryFn: () => predictionApi.listPositions() });
  const watch = useMutation({
    mutationFn: (next:boolean)=>predictionApi.setMarketWatched(id,next),
    onSuccess: async(value)=>{
      queryClient.setQueryData<MarketExperience | undefined>(['market-experience', id], (current) => current ? { ...current, watchedByViewer: value.watched } : current);
      queryClient.setQueryData<string[]>(['watchlist'], (current = []) => value.watched ? Array.from(new Set([...current, id])) : current.filter((marketId) => marketId !== id));
      await Promise.all([queryClient.invalidateQueries({queryKey:['market-experience',id]}),queryClient.invalidateQueries({queryKey:['watchlist']})]);
    },
  });
  const market = marketQuery.data;
  const experience = experienceQuery.data;
  const myPosition = (positions.data ?? []).find((item)=>item.marketId===id);

  if (marketQuery.isLoading) return <div className="detail-skeleton"><i/><i/><i/><i/></div>;
  if (!market) return <div className="empty-state"><b>市场不存在</b><span>这个市场可能已被移除，或链接无效。</span><Link href="/">返回预测</Link></div>;

  const open = marketIsOpen(market);
  const shareMarket = async () => {
    const shareData = { title: market.title, text: `NEXORA · ${market.probabilityYes}% YES`, url: window.location.href };
    const copyLink = async () => {
      await navigator.clipboard.writeText(window.location.href);
      setShareState('copied');
    };
    const prefersNativeShare = navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;
    try {
      if (prefersNativeShare && navigator.share && (!navigator.canShare || navigator.canShare(shareData))) {
        try {
          await navigator.share(shareData);
          setShareState('shared');
        } catch (error) {
          if (error instanceof DOMException && error.name === 'AbortError') return;
          await copyLink();
        }
      } else {
        await copyLink();
      }
      window.setTimeout(() => setShareState('idle'), 1600);
    } catch {
      setShareState('idle');
    }
  };
  const related = (marketsQuery.data ?? []).filter((item) => item.id !== market.id && item.category === market.category).slice(0, 3);
  const DeltaIcon = market.weeklyDelta >= 0 ? TrendingUp : TrendingDown;
  const statusTone = market.status === 'OPEN' ? 'open' : market.status === 'RESOLVING' ? 'resolving' : market.status === 'RESOLVED' ? 'resolved' : 'cancelled';

  return <>
    <div className="detail-layout">
      <article className={`detail-main ${open ? 'detail-open' : ''}`}>
        <div className="detail-toolbar">
          <Link href="/" className="back-link"><ArrowLeft size={20}/><span>返回预测</span></Link>
          <div>
            <button aria-label={experience?.watchedByViewer?'取消收藏':'收藏'} className={`icon-action ${experience?.watchedByViewer?'active':''}`} onClick={()=>watch.mutate(!experience?.watchedByViewer)}><Bookmark size={19} fill={experience?.watchedByViewer?'currentColor':'none'}/><span>{experience?.watchedByViewer?'已收藏':'收藏'}</span></button>
            <button aria-label={shareState === 'idle' ? '分享' : shareState === 'shared' ? '已分享' : '已复制链接'} className="icon-action" onClick={() => void shareMarket()}><Share2 size={19}/><span>{shareState === 'idle' ? '分享' : shareState === 'shared' ? '已分享' : '已复制'}</span></button>
          </div>
        </div>

        <div className="detail-meta">
          <div className="detail-meta-left"><span className="detail-badge">{categoryLabels[market.category]}</span><span className={`detail-badge detail-badge-${statusTone}`}>{market.status==='RESOLVED'?`${marketStatusLabels[market.status]} · ${market.resolvedOutcome}`:marketStatusLabels[market.status]}</span></div>
          <span className="detail-deadline"><Clock3 size={13}/>{new Date(market.closesAt).toLocaleDateString('zh-CN')} 结束</span>
        </div>
        <h1 className="detail-title">{market.title}</h1>
        <Link href={`/user/${market.createdBy.id}`} className="creator-link"><span>创建者</span><b>{market.createdBy.handle}</b></Link>

        <div className="detail-prob"><div className="detail-prob-main"><strong>{market.probabilityYes}%</strong><small>YES 概率</small></div>{open?<span className={market.weeklyDelta < 0 ? 'delta down' : 'delta'}><DeltaIcon size={14}/>{Math.abs(market.weeklyDelta).toFixed(1)}% 本周</span>:null}</div>
        <ProbabilityChart history={experience?.history ?? []} probability={market.probabilityYes} range={range} />
        <div className="detail-range-row">{(['1D','1W','1M','全部'] as Range[]).map((item)=><button key={item} className={range===item?'active':''} onClick={()=>setRange(item)}>{item}</button>)}</div>

        <div className="metric-strip">
          <Metric icon={<UsersRound size={14}/>} label="参与" value={formatCompactCount(market.participantCount)} />
          <Metric icon={<MessageCircle size={14}/>} label="讨论" value={formatCompactCount(market.commentCount)} />
          <Metric icon={<ShieldCheck size={14}/>} label="状态" value={marketStatusLabels[market.status]} />
        </div>

        {!open?<div className="resolution-notice"><b>{market.status==='RESOLVED'?`市场已结算为 ${market.resolvedOutcome}`:marketStatusLabels[market.status]}</b><span>{market.status==='RESOLVING'?'已停止新预测，正在依据既定来源确认结果。':market.status==='CANCELLED'?'该市场因规则或范围问题不再接受预测。':'结算完成后市场会保留为公开预测记录。'}</span></div>:null}

        <section className="detail-info-section">
          <div className="detail-info-tabs"><button className={infoTab==='rules'?'active':''} onClick={()=>setInfoTab('rules')}>规则</button><button className={infoTab==='info'?'active':''} onClick={()=>setInfoTab('info')}>市场信息</button></div>
          <div className="detail-info-panel">{infoTab==='rules'?<>
            <Rule label="判定条件" value={market.resolutionRule}/>
            <Rule label="主要来源" value={market.sources.map((source) => source.label).join(' / ')}/>
            <Rule label="争议处理" value="结果发布后进入 24 小时申诉期；创建者不能自行修改最终结果。" last/>
          </>:<>
            <InfoRow label="状态" value={marketStatusLabels[market.status]}/>
            <InfoRow label="截止" value={new Date(market.closesAt).toLocaleString('zh-CN')}/>
            <InfoRow label="创建者" value={market.createdBy.handle}/>
            <InfoRow label="创建时间" value={new Date(market.createdAt).toLocaleDateString('zh-CN')} last/>
          </>}</div>
        </section>

        <MarketCommunity marketId={market.id} experience={experience} commentCount={market.commentCount} mySide={myPosition?.side} myStake={myPosition?.stake}/>

        <section className="mobile-related-section"><div className="mobile-section-title">相关预测</div><div className="mobile-related-list">{related.map((item,index)=><Link href={`/market/${item.id}`} className={`mobile-related-row ${index===related.length-1?'last':''}`} key={item.id}><div><strong>{item.title}</strong><span>{categoryLabels[item.category]}</span></div><b>{item.probabilityYes}%</b><ChevronRight size={16}/></Link>)}</div></section>
      </article>

      <aside className="detail-side">
        {open?<section className="trade-panel"><span className="eyebrow">MAKE A PREDICTION</span><h3>表达你的判断</h3><p>用积分选择方向。积分仅用于站内预测与排行榜。</p><button className="yes-button large" onClick={()=>setSide('YES')}><span>YES</span><b>{market.probabilityYes}%</b></button><button className="no-button large" onClick={()=>setSide('NO')}><span>NO</span><b>{100-market.probabilityYes}%</b></button>{myPosition?<div className="my-position"><span>我的仓位</span><b className={myPosition.side==='YES'?'yes-text':'no-text'}>{myPosition.side} · {myPosition.stake.toLocaleString('en-US')} P</b></div>:null}</section>:null}
        <section className="rail-section related-section"><div className="rail-head"><b>相关预测</b></div>{related.map((item)=><Link href={`/market/${item.id}`} className="related-link" key={item.id}><div><strong>{item.title}</strong><span>{categoryLabels[item.category]}</span></div><b>{item.probabilityYes}%</b></Link>)}</section>
      </aside>
    </div>

    {open ? <div className="mobile-sticky-trade"><button className="yes-button" onClick={()=>setSide('YES')}><span>YES</span><b>{market.probabilityYes}%</b></button><button className="no-button" onClick={()=>setSide('NO')}><span>NO</span><b>{100-market.probabilityYes}%</b></button></div> : null}
    <TradeDialog market={market} side={side ?? 'YES'} open={side !== null} onClose={() => setSide(null)} />
  </>;
}

function ProbabilityChart({ history, probability, range }: { history: MarketHistoryPoint[]; probability: number; range: Range }) {
  const visible = useMemo(()=>{
    if(!history.length) return [probability, probability];
    const take = range==='1D'?3:range==='1W'?7:range==='1M'?14:history.length;
    const selected = history.slice(-Math.min(take,history.length)).map((item)=>item.probabilityYes);
    return selected.length>1?selected:[selected[0]??probability,selected[0]??probability];
  },[history,probability,range]);
  const width = 640, height = 176, padX = 8, padY = 18;
  const min = Math.max(0, Math.min(...visible) - 12), max = Math.min(100, Math.max(...visible) + 12), span = Math.max(12, max-min);
  const step = (width-padX*2)/Math.max(1,visible.length-1);
  const y = (value:number)=>padY+(height-padY*2)*(1-(value-min)/span);
  const points = visible.map((value,index)=>`${padX+index*step},${y(value)}`).join(' ');
  const area = `${padX},${height-padY} ${points} ${width-padX},${height-padY}`;
  return <div className="trend-chart real-chart" aria-label="市场概率走势"><svg className="probability-svg" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img"><defs><linearGradient id="webProbabilityFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--blue)" stopOpacity=".15"/><stop offset="1" stopColor="var(--blue)" stopOpacity=".01"/></linearGradient></defs>{[.25,.5,.75].map((ratio)=><line key={ratio} x1="0" x2={width} y1={height*ratio} y2={height*ratio} className="chart-grid"/>)}<polygon points={area} fill="url(#webProbabilityFill)"/><polyline points={points} className="chart-line"/><circle cx={padX+(visible.length-1)*step} cy={y(visible[visible.length-1])} r="4" className="chart-point"/></svg></div>;
}
function Metric({icon,label,value}:{icon:ReactNode;label:string;value:string}){return <div className="metric"><span className="metric-value-row">{icon}<b>{value}</b></span><span>{label}</span></div>}
function Rule({label,value,last=false}:{label:string;value:string;last?:boolean}){return <div className={`rule-row ${last?'last':''}`}><b>{label}</b><span>{value}</span></div>}
function InfoRow({label,value,last=false}:{label:string;value:string;last?:boolean}){return <div className={`info-row ${last?'last':''}`}><span>{label}</span><b>{value}</b></div>}
