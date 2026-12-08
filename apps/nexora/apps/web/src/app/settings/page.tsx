'use client';

import { Bell, Languages, Monitor, Moon, Sun } from 'lucide-react';
import { useSyncExternalStore, type ReactNode } from 'react';

type ThemeMode = 'system' | 'light' | 'dark';
const THEME_KEY = 'nexora.theme-mode';
const RESULT_KEY = 'nexora.settings.result-alerts';
const FOLLOW_KEY = 'nexora.settings.follow-alerts';
const SETTINGS_EVENT = 'nexora-settings-change';

function subscribe(listener: () => void) {
  window.addEventListener('storage', listener);
  window.addEventListener(SETTINGS_EVENT, listener);
  return () => { window.removeEventListener('storage', listener); window.removeEventListener(SETTINGS_EVENT, listener); };
}
function emit() { window.dispatchEvent(new Event(SETTINGS_EVENT)); }
function getTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  const value = localStorage.getItem(THEME_KEY);
  return value === 'light' || value === 'dark' || value === 'system' ? value : 'system';
}
function setTheme(mode: ThemeMode) {
  localStorage.setItem(THEME_KEY, mode);
  document.documentElement.dataset.theme = mode;
  emit();
}
function storedBoolean(key: string, fallback: boolean) {
  if (typeof window === 'undefined') return fallback;
  const value = localStorage.getItem(key);
  return value === null ? fallback : value === '1';
}
function setStoredBoolean(key: string, value: boolean) { localStorage.setItem(key, value ? '1' : '0'); emit(); }

export default function SettingsPage(){
  const mode = useSyncExternalStore(subscribe, getTheme, () => 'system' as ThemeMode);
  const resultAlerts = useSyncExternalStore(subscribe, () => storedBoolean(RESULT_KEY, true), () => true);
  const following = useSyncExternalStore(subscribe, () => storedBoolean(FOLLOW_KEY, false), () => false);

  return <section className="settings-page">
    <div className="page-head compact"><div><h1>设置</h1><p>控制外观、通知和界面偏好。</p></div></div>

    <section className="settings-section"><h2>外观</h2><div className="theme-selector"><ThemeOption mode="system" current={mode} label="系统" icon={<Monitor size={16}/>} onClick={setTheme}/><ThemeOption mode="light" current={mode} label="浅色" icon={<Sun size={16}/>} onClick={setTheme}/><ThemeOption mode="dark" current={mode} label="深色" icon={<Moon size={16}/>} onClick={setTheme}/></div></section>

    <section className="settings-section"><h2>通知</h2><div className="settings-group"><Setting icon={<Bell size={17}/>} label="结果提醒" description="市场临近截止或完成结算时提醒"><button className={`switch ${resultAlerts?'on':''}`} onClick={()=>setStoredBoolean(RESULT_KEY,!resultAlerts)} aria-label="结果提醒"/></Setting><Setting icon={<Bell size={17}/>} label="关注动态" description="关注用户创建新预测时提醒" last><button className={`switch ${following?'on':''}`} onClick={()=>setStoredBoolean(FOLLOW_KEY,!following)} aria-label="关注动态"/></Setting></div></section>

    <section className="settings-section"><h2>通用</h2><div className="settings-group"><Setting icon={<Languages size={17}/>} label="语言" description="界面显示语言" last><b className="setting-value">简体中文</b></Setting></div></section>
  </section>
}

function ThemeOption({mode,current,label,icon,onClick}:{mode:ThemeMode;current:ThemeMode;label:string;icon:ReactNode;onClick:(mode:ThemeMode)=>void}){return <button className={`theme-option ${mode===current?'active':''}`} onClick={()=>onClick(mode)}>{icon}<span>{label}</span></button>}
function Setting({icon,label,description,children,last=false}:{icon:ReactNode;label:string;description:string;children:ReactNode;last?:boolean}){return <div className={`setting-row ${last?'last':''}`}><span className="setting-icon">{icon}</span><div className="setting-copy"><b>{label}</b><span>{description}</span></div>{children}</div>}
