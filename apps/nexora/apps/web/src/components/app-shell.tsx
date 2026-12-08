'use client';

import { categoryLabels, formatCompactCount } from '@prediction/domain';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Bell, Plus, Search, Settings, TrendingUp, UserRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type PropsWithChildren } from 'react';
import { predictionApi } from '../lib/api';
import { CreateMarketDialog } from './create-market-dialog';

export function AppShell({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const markets = useQuery({ queryKey: ['markets'], queryFn: () => predictionApi.listMarkets() });
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => predictionApi.getCurrentProfile() });
  const explore = useQuery({ queryKey: ['explore', ''], queryFn: () => predictionApi.search('') });
  const notifications = useQuery({ queryKey: ['notifications'], queryFn: () => predictionApi.listNotifications() });

  const isHome = pathname === '/';
  const isMe = pathname.startsWith('/me');
  const isSettings = pathname.startsWith('/settings');
  const isExplore = pathname.startsWith('/explore');
  const isMarket = pathname.startsWith('/market/');
  const isNotifications = pathname.startsWith('/notifications');
  const isUser = pathname.startsWith('/user/');
  const isPrimaryMobileRoute = isHome || isMe;
  const hasUnread = (notifications.data ?? []).some((item) => !item.read);

  const routeClass = isHome ? 'route-home' : isMe ? 'route-me' : isExplore ? 'route-explore' : isMarket ? 'route-market' : isNotifications ? 'route-notifications' : isSettings ? 'route-settings' : isUser ? 'route-user' : 'route-other';
  const mobileStackTitle = isExplore ? '探索' : isNotifications ? '通知' : isSettings ? '设置' : isUser ? '' : '';

  return <div className={`app-shell ${routeClass}`}>
    <aside className="desktop-sidebar">
      <Link href="/" className="brand-mark" aria-label="NEXORA">N</Link>
      <nav className="side-nav">
        <NavLink href="/" active={isHome} icon={<TrendingUp size={18} strokeWidth={1.9} />} label="预测" />
        <NavLink href="/me" active={isMe} icon={<UserRound size={18} strokeWidth={1.9} />} label="我的" />
        <NavLink href="/settings" active={isSettings} icon={<Settings size={18} strokeWidth={1.9} />} label="设置" />
      </nav>
      <div className="side-points"><b>{profile.data?.points.toLocaleString('en-US') ?? '—'}</b><span>可用积分</span></div>
    </aside>

    <main className="main-column">
      <header className="desktop-topbar">
        <button className="top-search" onClick={() => router.push('/explore')}><Search size={17} strokeWidth={1.8} /><span>搜索预测、板块或用户</span></button>
        <div className="topbar-spacer" />
        <Link className={`top-icon-link ${hasUnread ? 'has-badge' : ''}`} href="/notifications" aria-label="通知"><Bell size={18} strokeWidth={1.9} /></Link>
        <div className="top-points">{profile.data?.points.toLocaleString('en-US') ?? '—'} P</div>
        <Link className="top-avatar" href="/me">N</Link>
      </header>

      {isHome ? <header className="mobile-home-topbar">
        <Link href="/" className="mobile-home-brand" aria-label="NEXORA"><span className="mobile-brand-mark">N</span><strong>NEXORA</strong></Link>
        <div className="mobile-home-actions">
          <Link className={`mobile-icon-link ${hasUnread ? 'has-badge' : ''}`} href="/notifications" aria-label="通知"><Bell size={19} strokeWidth={1.9} /></Link>
          <button className="mobile-icon-link" onClick={() => router.push('/explore')} aria-label="搜索"><Search size={20} strokeWidth={1.9} /></button>
          <span className="mobile-points">{profile.data?.points.toLocaleString('en-US') ?? '—'} P</span>
        </div>
      </header> : null}

      {!isPrimaryMobileRoute && !isMarket ? <header className="mobile-stack-topbar">
        <button className="mobile-back-button" aria-label="返回" onClick={() => router.back()}><ArrowLeft size={20} strokeWidth={2} /></button>
        <strong className="mobile-stack-title">{mobileStackTitle}</strong>
        <span className="mobile-stack-side" aria-hidden="true" />
      </header> : null}

      <div className="page-content">{children}</div>
    </main>

    <aside className="desktop-rail">
      <section className="rail-section"><div className="rail-head"><b>正在升温</b><Link href="/explore">更多</Link></div>{(markets.data ?? []).filter((market) => market.status === 'OPEN').slice(0, 4).map((market) => <Link key={market.id} href={`/market/${market.id}`} className="rail-item"><div><strong>{market.title}</strong><span>{categoryLabels[market.category]} · {formatCompactCount(market.participantCount)} 参与</span></div><b>{market.probabilityYes}%</b></Link>)}</section>
      <section className="rail-section"><div className="rail-head"><b>顶尖预测者</b><Link href="/explore">排行</Link></div>{(explore.data?.leaderboard ?? []).slice(0, 4).map((entry) => <Link href={`/user/${entry.userId}`} className="rank-line" key={entry.userId}><span className="rank-number">#{entry.rank}</span><span className="mini-avatar">{entry.displayName[0]}</span><div><strong>{entry.handle}</strong><small>{entry.accuracy}% · {entry.specialty}</small></div></Link>)}</section>
    </aside>

    <button className={`global-fab ${isPrimaryMobileRoute ? '' : 'mobile-route-hidden'}`} onClick={() => setCreateOpen(true)} aria-label="创建预测"><Plus size={23} strokeWidth={2.2} /></button>
    {isPrimaryMobileRoute ? <nav className="mobile-bottom-nav">
      <NavLink href="/" active={isHome} icon={<TrendingUp size={20} strokeWidth={2} />} label="预测" />
      <NavLink href="/me" active={isMe} icon={<UserRound size={20} strokeWidth={2} />} label="我的" />
    </nav> : null}
    <CreateMarketDialog open={createOpen} onClose={() => setCreateOpen(false)} />
  </div>;
}

function NavLink({ href, active, icon, label }: { href: string; active: boolean; icon: React.ReactNode; label: string }) {
  return <Link href={href} className={`nav-link ${active ? 'active' : ''}`}>{icon}<span>{label}</span></Link>;
}
