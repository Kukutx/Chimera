'use client';

import type { MarketExperience, PredictionSide } from '@prediction/contracts';
import { relativeTime } from '@prediction/domain';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Heart, MessageCircle, Send } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { predictionApi } from '../lib/api';

type Tab = 'discussion' | 'holders' | 'activity';

export function MarketCommunity({ marketId, experience, commentCount, mySide, myStake }: { marketId: string; experience?: MarketExperience; commentCount: number; mySide?: PredictionSide; myStake?: number }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('discussion');
  const [sort, setSort] = useState<'top' | 'latest'>('top');
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: string; handle: string } | null>(null);
  const [visibleCount, setVisibleCount] = useState(3);
  const [composerFocused, setComposerFocused] = useState(false);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const beginReply = (id: string, handle: string) => {
    setReplyTo({ id, handle });
    setComposerFocused(true);
    requestAnimationFrame(() => {
      const input = composerRef.current;
      input?.focus({ preventScroll: true });
      input?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    });
  };
  const comments = useMemo(() => {
    const source = [...(experience?.comments ?? [])];
    return sort === 'top' ? source.sort((a,b)=>b.likes-a.likes) : source.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  }, [experience?.comments, sort]);
  const publish = useMutation({ mutationFn: () => predictionApi.createComment(marketId, draft.trim(), replyTo?.id), onSuccess: async () => { setDraft(''); setReplyTo(null); setComposerFocused(false); setVisibleCount((count)=>Math.max(count,4)); await Promise.all([queryClient.invalidateQueries({ queryKey: ['market-experience', marketId] }), queryClient.invalidateQueries({ queryKey: ['market', marketId] }), queryClient.invalidateQueries({ queryKey: ['markets'] })]); } });
  const like = useMutation({ mutationFn: (id: string) => predictionApi.toggleCommentLike(marketId, id), onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['market-experience', marketId] }); } });

  return <section className="community-section">
    <div className="community-tabs"><button className={tab==='discussion'?'active':''} onClick={()=>setTab('discussion')}>讨论 {commentCount.toLocaleString('zh-CN')}</button><button className={tab==='holders'?'active':''} onClick={()=>setTab('holders')}>持仓者</button><button className={tab==='activity'?'active':''} onClick={()=>setTab('activity')}>动态</button></div>

    {tab==='discussion'?<>
      <div className="composer"><span className="comment-avatar composer-avatar">N</span><div className="composer-body">{replyTo?<div className="replying-row"><span>回复 {replyTo.handle}</span><button onClick={()=>{setReplyTo(null);if(!draft.trim())setComposerFocused(false)}}>取消</button></div>:null}<textarea ref={composerRef} value={draft} onChange={(event)=>setDraft(event.target.value)} onFocus={()=>setComposerFocused(true)} onBlur={()=>{if(!draft.trim()&&!replyTo)setComposerFocused(false)}} placeholder="发表观点或分享依据…"/>{(composerFocused||Boolean(draft.trim())||Boolean(replyTo))?<div className="composer-footer"><span className={mySide?mySide==='YES'?'yes-text':'no-text':'composer-position-empty'}>{mySide?`${mySide} · ${myStake?.toLocaleString('en-US')} P`:'你当前没有该市场仓位'}</span><button className="composer-send" disabled={!draft.trim()||publish.isPending} onClick={()=>publish.mutate()}><Send size={15}/>{publish.isPending?'发布中…':'发布'}</button></div>:null}</div></div>
      <div className="discussion-head"><b>市场讨论</b><button onClick={()=>setSort(sort==='top'?'latest':'top')}>{sort==='top'?'热门':'最新'}<ChevronDown size={14}/></button></div>
      <div>{comments.slice(0,visibleCount).map((comment,index)=><article className={`comment ${index===Math.min(visibleCount,comments.length)-1?'last-visible':''}`} key={comment.id}><Link className="comment-avatar" href={`/user/${comment.author.id}`}>{comment.author.displayName[0]}</Link><div><div className="comment-author"><Link href={`/user/${comment.author.id}`}><b>{comment.author.handle}</b></Link><span>{relativeTime(comment.createdAt)}</span></div><div className="comment-meta">{comment.author.accuracy?<span>{comment.author.accuracy}% 准确率</span>:null}{comment.side?<span className={comment.side==='YES'?'yes-text':'no-text'}>{comment.side} · {comment.stake?.toLocaleString('en-US')} P</span>:null}</div><p>{comment.body}</p><div className="comment-actions"><button onClick={()=>like.mutate(comment.id)} className={comment.likedByViewer?'liked':''}><Heart size={15} fill={comment.likedByViewer?'currentColor':'none'}/>{comment.likes}</button><button onClick={()=>beginReply(comment.id, comment.author.handle)}><MessageCircle size={15}/>回复</button></div>{comment.replies.map((reply)=><div className="reply" key={reply.id}><Link className="mini-avatar" href={`/user/${reply.author.id}`}>{reply.author.displayName[0]}</Link><div><div className="comment-author"><Link href={`/user/${reply.author.id}`}><b>{reply.author.handle}</b></Link><span>{relativeTime(reply.createdAt)}</span></div><p>{reply.body}</p></div></div>)}</div></article>)}</div>
      {visibleCount<comments.length?<button className="community-more" onClick={()=>setVisibleCount(comments.length)}>展开更多讨论</button>:null}
    </>:null}

    {tab==='holders'?<div className="holders-list"><div className="holder-header"><span>#</span><span>用户</span><span>仓位</span></div>{(experience?.holders??[]).map((holder)=><Link href={`/user/${holder.user.id}`} className="holder-row" key={holder.user.id}><span className="holder-rank">{holder.rank}</span><span className="mini-avatar">{holder.user.displayName[0]}</span><div><b>{holder.user.handle}</b><span>{holder.user.accuracy}% 准确率</span></div><strong><span className={holder.side==='YES'?'yes-text':'no-text'}>{holder.side}</span><small>{holder.stake.toLocaleString('en-US')} P</small></strong></Link>)}</div>:null}

    {tab==='activity'?<div className="holders-list activity-list">{(experience?.activity??[]).map((item)=><Link href={`/user/${item.user.id}`} className="holder-row activity-row" key={item.id}><span className="mini-avatar">{item.user.displayName[0]}</span><div><b>{item.user.handle}</b><span>{relativeTime(item.createdAt)}</span></div><p>预测 <span className={item.side==='YES'?'yes-text':'no-text'}>{item.side}</span></p><strong>{item.stake.toLocaleString('en-US')} P</strong></Link>)}</div>:null}
  </section>;
}
