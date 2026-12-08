'use client';

import type { Market, PredictionReceipt, PredictionSide } from '@prediction/contracts';
import { estimatePayout, marketIsOpen, probabilityForSide } from '@prediction/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { predictionApi } from '../lib/api';
import { useModalBehavior } from '../lib/use-modal-behavior';

const presets = [50, 100, 250, 500];

export function TradeDialog({ market, side, open, onClose }: { market: Market; side: PredictionSide; open: boolean; onClose: () => void }) {
  const [amountText, setAmountText] = useState('100');
  const [receipt, setReceipt] = useState<PredictionReceipt | null>(null);
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => predictionApi.getCurrentProfile() });
  const amount = Math.max(0, Math.floor(Number(amountText.replace(/[^0-9]/g, '')) || 0));
  const probability = probabilityForSide(market, side);
  const payout = estimatePayout(amount, probability);
  const available = profile.data?.points ?? 0;
  const valid = marketIsOpen(market) && amount > 0 && amount <= available;
  const potentialProfit = Math.max(0, payout - amount);
  const formattedAvailable = useMemo(() => available.toLocaleString('en-US'), [available]);
  const close = () => { setReceipt(null); onClose(); };
  const dialogRef = useModalBehavior(open, close);
  useEffect(() => {
    if (!open || !receipt) return;
    const frame = requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLElement>('.trade-success .primary-button')?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [dialogRef, open, receipt]);

  const mutation = useMutation({
    mutationFn: () => predictionApi.createPrediction({ marketId: market.id, side, stake: amount }),
    onSuccess: async (value) => {
      setReceipt(value);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['profile'] }),
        queryClient.invalidateQueries({ queryKey: ['positions'] }),
        queryClient.invalidateQueries({ queryKey: ['markets'] }),
        queryClient.invalidateQueries({ queryKey: ['market', market.id] }),
        queryClient.invalidateQueries({ queryKey: ['market-experience', market.id] }),
      ]);
    },
  });
  if (!open) return null;

  return <div className="dialog-backdrop trade-backdrop" onMouseDown={close}>
    <div ref={dialogRef} className="dialog-card compact-dialog" role="dialog" aria-modal="true" aria-labelledby="trade-dialog-title" tabIndex={-1} onMouseDown={(event) => event.stopPropagation()}>
      <div className="sheet-handle" aria-hidden="true" />
      {receipt ? <div className="trade-success" role="status" aria-live="polite"><div className="success-icon"><CheckCircle2 size={26} /></div><h2 id="trade-dialog-title">预测成功</h2><p>{market.title}</p><div className="success-position"><b className={side === 'YES' ? 'yes-text' : 'no-text'}>{side}</b><span>{receipt.stake.toLocaleString('en-US')} P</span></div><div className="summary-list"><Summary label="市场概率" value={`${receipt.probabilityBefore}% → ${receipt.probabilityAfter}%`} /><Summary label="剩余积分" value={`${receipt.remainingPoints.toLocaleString('en-US')} P`} /></div><button className="primary-button full" onClick={close}>完成</button></div> : <>
        <div className="dialog-head"><div><span className={side === 'YES' ? 'yes-text' : 'no-text'}>{side}</span><b id="trade-dialog-title">{market.title}</b></div><button onClick={close} aria-label="关闭预测面板"><X size={18} /></button></div>
        <div className="trade-meta"><div><span>当前概率</span><strong className={side === 'YES' ? 'yes-text' : 'no-text'}>{probability}%</strong></div><div className="trade-balance"><span>可用积分</span><strong>{formattedAvailable} P</strong></div></div>
        <label className="field"><span>投入积分</span><div className="amount-input-wrap"><input data-modal-autofocus aria-label="投入积分" inputMode="numeric" value={amountText} onChange={(event) => setAmountText(event.target.value.replace(/[^0-9]/g, ''))} /><b>P</b></div></label>
        <div className="amount-grid">{presets.map((value) => <button key={value} className={amount === value ? 'selected' : ''} onClick={() => setAmountText(String(value))}>{value}</button>)}</div>
        <div className="quick-amounts"><button onClick={() => setAmountText(String(Math.max(1, Math.floor(available * .25))))}>25%</button><button onClick={() => setAmountText(String(Math.max(1, Math.floor(available * .5))))}>50%</button><button onClick={() => setAmountText(String(Math.max(1, available)))}>MAX</button></div>
        <div className="summary-list"><Summary label="投入" value={`${amount.toLocaleString('en-US')} P`} /><Summary label="预测正确预计获得" value={`${payout.toLocaleString('en-US')} P`} /><Summary label="潜在收益" value={`+${potentialProfit.toLocaleString('en-US')} P`} positive /></div>
        {!marketIsOpen(market) ? <p className="form-error">该市场当前不可预测。</p> : amount > available ? <p className="form-error">可用积分不足。</p> : null}
        {mutation.error ? <p className="form-error">{mutation.error.message}</p> : null}
        <button className={`trade-confirm ${side === 'NO' ? 'no-confirm' : ''}`} disabled={!valid || mutation.isPending} onClick={() => mutation.mutate()}>{mutation.isPending ? '处理中…' : `确认 ${side}`}</button>
        <p className="dialog-footnote">积分仅用于站内预测与排行榜，不可提现。</p>
      </>}
    </div>
  </div>;
}

function Summary({ label, value, positive = false }: { label: string; value: string; positive?: boolean }) { return <div className="summary-item"><span>{label}</span><b className={positive ? 'pnl-pos' : ''}>{value}</b></div>; }
