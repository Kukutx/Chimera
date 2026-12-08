'use client';

import { relativeTime } from '@prediction/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { predictionApi } from '../../lib/api';

export default function NotificationsPage(){
  const queryClient=useQueryClient();
  const notifications=useQuery({queryKey:['notifications'],queryFn:()=>predictionApi.listNotifications()});
  const mark=useMutation({mutationFn:(id:string)=>predictionApi.markNotificationRead(id),onSuccess:async()=>{await queryClient.invalidateQueries({queryKey:['notifications']});}});
  return <section className="notifications-page"><div className="page-head compact"><div><h1>通知</h1><p>市场变化、结算结果和你关注的预测者动态。</p></div></div>{(notifications.data??[]).length?(notifications.data??[]).map((item)=><Link onClick={()=>{if(!item.read)mark.mutate(item.id)}} href={item.marketId?`/market/${item.marketId}`:item.userId?`/user/${item.userId}`:'#'} className={`notification-row ${item.read?'read':''}`} key={item.id}><span className="notification-dot"/><div className="notification-copy"><b>{item.title}</b><p>{item.body}</p><small>{relativeTime(item.createdAt)}</small></div><ChevronRight className="notification-chevron" size={16}/></Link>):<div className="empty-state"><b>没有新通知</b><span>新的市场变化会出现在这里。</span></div>}</section>;
}
