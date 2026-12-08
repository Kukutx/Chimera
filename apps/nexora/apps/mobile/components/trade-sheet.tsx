import type { Market, PredictionReceipt, PredictionSide } from '@prediction/contracts';
import type { AppColors } from '@prediction/design-tokens';
import { interactionOpacity } from '@prediction/design-tokens';
import { estimatePayout, marketIsOpen, probabilityForSide } from '@prediction/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { predictionApi } from '../lib/api';
import { hapticSuccess } from '../lib/haptics';
import { useAppTheme, useThemedStyles } from '../theme';
import { Button } from './ui';

const fixedAmounts = [50, 100, 250, 500];

export function TradeSheet({ market, side, visible, onClose }: { market: Market | null; side: PredictionSide; visible: boolean; onClose: () => void }) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [amountText, setAmountText] = useState('100');
  const [receipt, setReceipt] = useState<PredictionReceipt | null>(null);
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => predictionApi.getCurrentProfile() });
  const amount = Math.max(0, Math.floor(Number(amountText.replace(/[^0-9]/g, '')) || 0));
  const probability = market ? probabilityForSide(market, side) : 50;
  const payout = estimatePayout(amount, probability);
  const potentialProfit = Math.max(0, payout - amount);
  const available = profile.data?.points ?? 0;
  const valid = Boolean(market && marketIsOpen(market) && amount > 0 && amount <= available);

  useEffect(() => {
    if (visible) setReceipt(null);
  }, [visible, market?.id, side]);

  const mutation = useMutation({
    mutationFn: () => {
      if (!market) throw new Error('Missing market');
      return predictionApi.createPrediction({ marketId: market.id, side, stake: amount });
    },
    onSuccess: async (value) => {
      void hapticSuccess();
      setReceipt(value);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['profile'] }),
        queryClient.invalidateQueries({ queryKey: ['positions'] }),
        queryClient.invalidateQueries({ queryKey: ['markets'] }),
        queryClient.invalidateQueries({ queryKey: ['market', value.marketId] }),
        queryClient.invalidateQueries({ queryKey: ['market-experience', value.marketId] }),
      ]);
    },
  });

  const formattedAvailable = useMemo(() => available.toLocaleString('en-US'), [available]);
  const setPercentage = (ratio: number) => setAmountText(String(Math.max(1, Math.floor(available * ratio))));

  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <Pressable style={styles.backdrop} onPress={onClose}>
      <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
        <View style={styles.handle} />
        {receipt ? <View style={styles.successWrap}>
          <View style={styles.successIcon}><CheckCircle2 size={28} color={colors.success} strokeWidth={1.8} /></View>
          <Text style={styles.successTitle}>预测成功</Text>
          <Text style={styles.successMarket}>{market?.title}</Text>
          <View style={styles.successPosition}><Text style={[styles.successSide, side === 'NO' && styles.sideNo]}>{side}</Text><Text style={styles.successStake}>{receipt.stake.toLocaleString('en-US')} P</Text></View>
          <View style={styles.moveRow}><Text style={styles.rowLabel}>市场概率</Text><Text style={styles.moveValue}>{receipt.probabilityBefore}% → {receipt.probabilityAfter}%</Text></View>
          <View style={styles.moveRow}><Text style={styles.rowLabel}>剩余积分</Text><Text style={styles.moveValue}>{receipt.remainingPoints.toLocaleString('en-US')} P</Text></View>
          <Button label="完成" onPress={onClose} />
        </View> : <>
          <View style={styles.head}>
            <View style={styles.headCopy}><Text style={[styles.side, side === 'NO' && styles.sideNo]}>{side}</Text><Text style={styles.title}>{market?.title}</Text></View>
            <Pressable onPress={onClose} style={styles.close}><X size={20} color={colors.textSecondary} /></Pressable>
          </View>

          <View style={styles.marketMeta}>
            <View><Text style={styles.rowLabel}>当前概率</Text><Text style={[styles.price, side === 'NO' && styles.priceNo]}>{probability}%</Text></View>
            <View style={styles.balance}><Text style={styles.rowLabel}>可用积分</Text><Text style={styles.balanceValue}>{formattedAvailable} P</Text></View>
          </View>

          <Text style={styles.sectionLabel}>投入积分</Text>
          <View style={styles.inputWrap}><TextInput keyboardType="number-pad" value={amountText} onChangeText={setAmountText} selectTextOnFocus style={styles.amountInput} /><Text style={styles.inputSuffix}>P</Text></View>
          <View style={styles.amounts}>{fixedAmounts.map((value) => <Pressable key={value} onPress={() => setAmountText(String(value))} style={({ pressed }) => [styles.amount, amount === value && styles.amountActive, pressed && styles.pressed]}><Text style={[styles.amountText, amount === value && styles.amountTextActive]}>{value}</Text></Pressable>)}</View>
          <View style={styles.percentages}><Pressable onPress={() => setPercentage(.25)}><Text style={styles.quickText}>25%</Text></Pressable><Pressable onPress={() => setPercentage(.5)}><Text style={styles.quickText}>50%</Text></Pressable><Pressable onPress={() => setPercentage(1)}><Text style={styles.quickText}>MAX</Text></Pressable></View>

          <View style={styles.summary}>
            <SummaryRow label="投入" value={`${amount.toLocaleString('en-US')} P`} />
            <SummaryRow label="预测正确预计获得" value={`${payout.toLocaleString('en-US')} P`} />
            <SummaryRow label="潜在收益" value={`+${potentialProfit.toLocaleString('en-US')} P`} strong />
          </View>

          {!market || !marketIsOpen(market) ? <Text style={styles.error}>该市场当前不可预测。</Text> : amount > available ? <Text style={styles.error}>可用积分不足。</Text> : null}
          {mutation.error ? <Text style={styles.error}>{mutation.error.message}</Text> : null}
          <Button label={`确认 ${side}`} onPress={() => mutation.mutate()} disabled={!valid} loading={mutation.isPending} variant={side === 'YES' ? 'yes' : 'no'} />
          <Text style={styles.footnote}>积分仅用于站内预测与排行榜，不可提现。</Text>
        </>}
      </Pressable>
    </Pressable>
  </Modal>;

  function SummaryRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
    return <View style={styles.summaryRow}><Text style={styles.summaryLabel}>{label}</Text><Text style={[styles.summaryValue, strong && styles.summaryStrong]}>{value}</Text></View>;
  }
}

function createStyles(colors: AppColors, isDark: boolean) { return StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 30, shadowColor: '#000', shadowOpacity: isDark ? .28 : .12, shadowRadius: 20, shadowOffset: { width: 0, height: -3 } },
  handle: { width: 34, height: 3, borderRadius: 2, backgroundColor: colors.borderStrong, alignSelf: 'center', marginBottom: 16 },
  head: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  headCopy: { flex: 1 },
  side: { color: colors.blueStrong, fontSize: 12, fontWeight: '900', marginBottom: 5 },
  sideNo: { color: colors.no },
  title: { color: colors.text, fontSize: 16, lineHeight: 23, fontWeight: '800' },
  close: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  marketMeta: { marginTop: 18, paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  rowLabel: { color: colors.textMuted, fontSize: 11 },
  price: { color: colors.blueStrong, fontSize: 24, lineHeight: 28, fontWeight: '900', fontVariant: ['tabular-nums'], marginTop: 4 },
  priceNo: { color: colors.no },
  balance: { alignItems: 'flex-end' },
  balanceValue: { color: colors.text, fontSize: 13, fontWeight: '800', marginTop: 5, fontVariant: ['tabular-nums'] },
  sectionLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: '700', marginTop: 18, marginBottom: 8 },
  inputWrap: { minHeight: 58, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 8, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  amountInput: { flex: 1, color: colors.text, fontSize: 26, fontWeight: '900', paddingVertical: 10, fontVariant: ['tabular-nums'] },
  inputSuffix: { color: colors.textMuted, fontSize: 13, fontWeight: '800' },
  amounts: { flexDirection: 'row', gap: 7, marginTop: 9 },
  amount: { flex: 1, minHeight: 36, borderWidth: 1, borderColor: colors.border, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  amountActive: { borderColor: colors.text, backgroundColor: colors.surfaceMuted },
  amountText: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' },
  amountTextActive: { color: colors.text },
  percentages: { minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 22 },
  quickText: { color: colors.textSecondary, fontSize: 11, fontWeight: '800' },
  summary: { marginVertical: 14, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  summaryRow: { minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryLabel: { color: colors.textMuted, fontSize: 11 },
  summaryValue: { color: colors.textSecondary, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  summaryStrong: { color: colors.success, fontWeight: '900' },
  error: { color: colors.no, fontSize: 11, marginBottom: 10 },
  footnote: { color: colors.textMuted, fontSize: 10, textAlign: 'center', marginTop: 10 },
  pressed: { opacity: interactionOpacity.pressed },
  successWrap: { paddingBottom: 4, gap: 12 },
  successIcon: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.successBg, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginTop: 4 },
  successTitle: { color: colors.text, fontSize: 20, fontWeight: '900', textAlign: 'center' },
  successMarket: { color: colors.textSecondary, fontSize: 13, lineHeight: 20, textAlign: 'center', paddingHorizontal: 12 },
  successPosition: { alignSelf: 'center', flexDirection: 'row', gap: 8, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.surfaceMuted },
  successSide: { color: colors.blueStrong, fontSize: 12, fontWeight: '900' },
  successStake: { color: colors.text, fontSize: 12, fontWeight: '800' },
  moveRow: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  moveValue: { color: colors.text, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
}); }
