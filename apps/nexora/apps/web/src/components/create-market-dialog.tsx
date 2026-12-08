'use client';

import type { Market, MarketCategory, MarketDraftSuggestion } from '@prediction/contracts';
import { categoryLabels } from '@prediction/domain';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ChevronLeft, Sparkles, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { predictionApi } from '../lib/api';
import { useModalBehavior } from '../lib/use-modal-behavior';
import { MarketCard } from './market-card';

type Step = 'idea' | 'draft' | 'preview';

export function CreateMarketDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>('idea');
  const [raw, setRaw] = useState('');
  const [draft, setDraft] = useState<MarketDraftSuggestion | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MarketCategory>('WORLD');
  const [closeDate, setCloseDate] = useState('2026-12-31');
  const [source, setSource] = useState('');
  const [rule, setRule] = useState('');
  const closeDateValue = /^\d{4}-\d{2}-\d{2}$/.test(closeDate) ? new Date(`${closeDate}T22:59:00.000Z`) : null;
  const dateValid = Boolean(closeDateValue && !Number.isNaN(closeDateValue.getTime()));
  const closeIso = dateValid && closeDateValue ? closeDateValue.toISOString() : '2026-12-31T22:59:00.000Z';

  const resetAndClose = () => {
    setStep('idea'); setRaw(''); setDraft(null); setTitle(''); setCategory('WORLD'); setCloseDate('2026-12-31'); setSource(''); setRule(''); onClose();
  };
  const back = () => { if (step === 'preview') setStep('draft'); else if (step === 'draft') setStep('idea'); else resetAndClose(); };
  const stepTitle = step === 'idea' ? '创建预测' : step === 'draft' ? '完善市场' : '发布预览';

  const suggest = useMutation({ mutationFn: () => predictionApi.suggestMarketDraft(raw.trim()), onSuccess: (value) => { setDraft(value); setTitle(value.normalizedTitle); setCategory(value.category); setCloseDate(value.closesAt.slice(0, 10)); setSource(value.sources[0]?.label ?? ''); setRule(value.resolutionRule); setStep('draft'); } });
  const create = useMutation({
    mutationFn: () => predictionApi.createMarket({ title: title.trim(), category, closesAt: closeIso, resolutionRule: rule.trim(), sources: [{ label: source.trim() }] }),
    onSuccess: async (market) => { await queryClient.invalidateQueries({ queryKey: ['markets'] }); resetAndClose(); router.push(`/market/${market.id}`); },
  });
  const valid = title.trim().length > 10 && source.trim().length > 2 && rule.trim().length > 10 && dateValid;
  const previewMarket = useMemo<Market>(() => ({
    id: 'preview', slug: 'preview', title: title || '你的市场标题会显示在这里', category, probabilityYes: 50, status: 'OPEN', closesAt: closeIso, participantCount: 0, commentCount: 0, weeklyDelta: 0, resolutionRule: rule, sources: [{ label: source }], createdBy: { id: 'me', handle: '@nova', displayName: 'Nova' }, createdAt: new Date().toISOString(),
  }), [category, closeIso, rule, source, title]);
  const dialogRef = useModalBehavior(open, resetAndClose);
  useEffect(() => {
    if (!open || step === 'idea') return;
    const frame = requestAnimationFrame(() => {
      if (step === 'draft') dialogRef.current?.querySelector<HTMLElement>('.create-title-input')?.focus({ preventScroll: true });
      else dialogRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [dialogRef, open, step]);

  if (!open) return null;

  return <div className="dialog-backdrop create-backdrop" onMouseDown={resetAndClose}>
    <div ref={dialogRef} className="dialog-card create-dialog" role="dialog" aria-modal="true" aria-label={stepTitle} tabIndex={-1} onMouseDown={(event) => event.stopPropagation()}>
      <div className="create-mobile-head"><button aria-label="返回" onClick={back}>{step === 'idea' ? <X size={20}/> : <ChevronLeft size={20}/>}</button><strong>{stepTitle}</strong><span aria-hidden="true" /></div>
      <div className="dialog-head create-desktop-head"><div><b>{stepTitle}</b><span>{step === 'idea' ? '先描述问题，AI 会帮你整理成可结算市场。' : step === 'draft' ? '确认标题、截止时间和结算规则。' : '确认用户最终看到的市场结构。'}</span></div><button onClick={resetAndClose} aria-label="关闭创建预测"><X size={18} /></button></div>

      {step === 'idea' ? <div className="create-idea"><span className="eyebrow">AI MARKET BUILDER</span><h2>你想让大家预测什么？</h2><p>先自然地描述一个未来事件。NEXORA 会把它整理成可以客观结算的 YES / NO 市场。</p><textarea data-modal-autofocus aria-label="描述你想预测的未来事件" value={raw} onChange={(event) => setRaw(event.target.value)} placeholder="例如：GTA VI 会在 2026 年再次宣布延期吗？" />{suggest.error ? <p className="form-error">{suggest.error.message}</p> : null}<button className="primary-button create-main-button" disabled={raw.trim().length < 4 || suggest.isPending} onClick={() => suggest.mutate()}><Sparkles size={16} />{suggest.isPending ? '正在整理…' : '智能整理'}</button><small>你仍然可以在下一步编辑 AI 生成的任何内容。</small></div> : null}

      {step === 'draft' ? <div className="create-draft">
        {draft ? <div className="ai-validation"><div><Sparkles size={16}/><b>市场结构已整理</b></div><div>{draft.checks.map((check)=><span key={check.label}><CheckCircle2 size={14}/>{check.label}</span>)}</div></div> : null}
        <div className="create-section-head"><h2>市场信息</h2><p>确认标题、截止时间和结算规则。发布后这些信息应该保持稳定。</p></div>
        <label className="field"><span>规范问题</span><textarea className="create-title-input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="问题会显示在市场首页" /></label>
        <label className="field desktop-category-field"><span>分类</span><select value={category} onChange={(event) => setCategory(event.target.value as MarketCategory)}>{Object.entries(categoryLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
        <div className="mobile-category-field"><span>分类</span><div>{(Object.keys(categoryLabels) as MarketCategory[]).map((key)=><button key={key} className={category===key?'active':''} onClick={()=>setCategory(key)}>{categoryLabels[key]}</button>)}</div></div>
        <div className="two-fields"><label className="field"><span>截止日期</span><input value={closeDate} onChange={(event) => setCloseDate(event.target.value)} placeholder="YYYY-MM-DD" />{!dateValid?<small className="field-error">请输入有效日期，例如 2026-12-31。</small>:null}</label><label className="field"><span>主要结算来源</span><input value={source} onChange={(event) => setSource(event.target.value)} placeholder="例如：Rockstar Games 官方公告" /></label></div>
        <label className="field"><span>结算规则</span><textarea className="create-rule-input" value={rule} onChange={(event) => setRule(event.target.value)} placeholder="明确什么情况下结算为 YES，什么情况下结算为 NO。" /></label>
        <div className="create-notice"><b>发布前检查</b><span>已有用户参与后，不应随意修改问题、截止时间或结算规则。</span></div>
        <div className="dialog-actions create-actions"><button className="secondary-button" onClick={() => setStep('idea')}>返回</button><button className="primary-button" disabled={!valid} onClick={() => setStep('preview')}>预览市场</button></div>
      </div> : null}

      {step === 'preview' ? <div className="create-preview">
        <div className="create-section-head"><span className="eyebrow">PREVIEW</span><h2>这是用户在首页看到的样子</h2><p>初始概率为 50%。发布后你会进入完整市场详情页。</p></div>
        <div className="mobile-preview-card"><MarketCard market={previewMarket}/></div>
        <div className="desktop-preview-card"><div className="preview-market"><div className="market-meta"><span>{categoryLabels[category]}</span><span>{closeDate} 截止</span></div><div className="market-head-row"><div className="market-body"><h2>{title}</h2></div><div className="market-prob"><strong>50%</strong><small>YES</small></div></div><div className="market-actions"><button className="yes-button"><span>YES</span><b>50%</b></button><button className="no-button"><span>NO</span><b>50%</b></button></div></div></div>
        <div className="mobile-preview-rules">
          <div className="mobile-preview-rule-head"><span className="mobile-preview-badge">{categoryLabels[category]}</span><span className="mobile-preview-date">{closeDate} 截止</span></div>
          <div className="mobile-preview-question">{title}</div>
          <div className="mobile-preview-label">结算规则</div><div className="mobile-preview-copy">{rule}</div>
          <div className="mobile-preview-label">主要来源</div><div className="mobile-preview-copy">{source}</div>
        </div>
        <div className="desktop-preview-rules preview-rules"><div><b>结算规则</b><span>{rule}</span></div><div><b>主要来源</b><span>{source}</span></div></div>
        {create.error ? <p className="form-error">{create.error.message}</p> : null}
        <div className="dialog-actions create-actions"><button className="secondary-button" onClick={() => setStep('draft')}>返回编辑</button><button className="primary-button" disabled={create.isPending||!valid} onClick={() => create.mutate()}>{create.isPending ? '发布中…' : '发布预测'}</button></div>
      </div> : null}
    </div>
  </div>;
}
