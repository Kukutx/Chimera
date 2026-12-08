import type { Market, PredictionSide } from '@prediction/contracts';
import type { AppColors } from '@prediction/design-tokens';
import { interactionOpacity } from '@prediction/design-tokens';
import { categoryLabels, formatCompactCount, marketIsOpen, marketStatusLabels } from '@prediction/domain';
import { BriefcaseBusiness, Clapperboard, Clock3, Cpu, Gamepad2, Globe2, MessageCircle, Trophy, TrendingDown, TrendingUp, UsersRound } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { hapticSelection } from '../lib/haptics';
import { useAppTheme, useThemedStyles } from '../theme';
import { Badge } from './ui';

const categoryIcons = { AI_TECH: Cpu, GAMING: Gamepad2, SPORTS: Trophy, BUSINESS: BriefcaseBusiness, WORLD: Globe2, ENTERTAINMENT: Clapperboard } as const;

export function MarketCard({ market, onOpen, onTrade }: { market: Market; onOpen: () => void; onTrade: (side: PredictionSide) => void }) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const noProbability = 100 - market.probabilityYes;
  const DeltaIcon = market.weeklyDelta >= 0 ? TrendingUp : TrendingDown;
  const CategoryIcon = categoryIcons[market.category];
  const open = marketIsOpen(market);

  return <Pressable onPress={onOpen} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
    <View style={styles.headRow}>
      <View style={styles.identity}>
        <View style={styles.icon}><CategoryIcon size={17} color={colors.textSecondary} strokeWidth={1.8} /></View>
        <View style={styles.titleBlock}><View style={styles.categoryRow}><Text style={styles.category}>{categoryLabels[market.category]}</Text>{!open ? <Badge label={market.status === 'RESOLVED' ? `${marketStatusLabels[market.status]} · ${market.resolvedOutcome}` : marketStatusLabels[market.status]} tone={market.status === 'RESOLVING' ? 'warning' : market.status === 'RESOLVED' ? 'success' : 'neutral'} /> : null}</View><Text style={styles.title} numberOfLines={3}>{market.title}</Text></View>
      </View>
      <View style={styles.probabilityBlock}><Text style={styles.probability}>{market.probabilityYes}%</Text>{open ? <View style={styles.deltaRow}><DeltaIcon size={11} color={market.weeklyDelta >= 0 ? colors.success : colors.no} strokeWidth={2} /><Text style={[styles.delta, market.weeklyDelta < 0 && styles.deltaDown]}>{Math.abs(market.weeklyDelta).toFixed(1)}%</Text></View> : null}</View>
    </View>

    <View style={styles.metaRow}><View style={styles.metaItem}><UsersRound size={12} color={colors.textMuted} /><Text style={styles.metaText}>{formatCompactCount(market.participantCount)}</Text></View><View style={styles.metaItem}><MessageCircle size={12} color={colors.textMuted} /><Text style={styles.metaText}>{formatCompactCount(market.commentCount)}</Text></View><View style={styles.metaItem}><Clock3 size={12} color={colors.textMuted} /><Text style={styles.metaText}>{new Date(market.closesAt).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })}</Text></View></View>

    {open ? <View style={styles.actions}><Pressable onPress={(event) => { event.stopPropagation(); void hapticSelection(); onTrade('YES'); }} style={({ pressed }) => [styles.outcome, styles.yes, pressed && styles.actionPressed]}><Text style={styles.yesText}>YES</Text><Text style={styles.yesText}>{market.probabilityYes}%</Text></Pressable><Pressable onPress={(event) => { event.stopPropagation(); void hapticSelection(); onTrade('NO'); }} style={({ pressed }) => [styles.outcome, styles.no, pressed && styles.actionPressed]}><Text style={styles.noText}>NO</Text><Text style={styles.noText}>{noProbability}%</Text></Pressable></View> : <View style={styles.closedRow}><Text style={styles.closedText}>{market.status === 'RESOLVING' ? '已停止新预测，等待结果确认' : market.status === 'CANCELLED' ? '该市场已取消' : `最终结果 ${market.resolvedOutcome}`}</Text></View>}
  </Pressable>;
}

function createStyles(colors: AppColors) { return StyleSheet.create({
  row: { paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, pressed: { opacity: interactionOpacity.pressed }, headRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 }, identity: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'flex-start', gap: 9 }, icon: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', marginTop: 1 }, titleBlock: { flex: 1, minWidth: 0 }, categoryRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }, category: { color: colors.textMuted, fontSize: 11, fontWeight: '700' }, title: { color: colors.text, fontSize: 15, lineHeight: 21, fontWeight: '800' }, probabilityBlock: { minWidth: 60, alignItems: 'flex-end' }, probability: { color: colors.text, fontSize: 24, lineHeight: 27, fontWeight: '900', letterSpacing: -.8, fontVariant: ['tabular-nums'] }, deltaRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 }, delta: { color: colors.success, fontSize: 11, fontWeight: '700' }, deltaDown: { color: colors.no }, metaRow: { marginTop: 10, paddingLeft: 37, flexDirection: 'row', alignItems: 'center', gap: 13 }, metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 }, metaText: { color: colors.textMuted, fontSize: 11, fontVariant: ['tabular-nums'] }, actions: { paddingLeft: 37, flexDirection: 'row', gap: 8, marginTop: 12 }, outcome: { flex: 1, minHeight: 42, borderRadius: 8, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, yes: { backgroundColor: colors.yesBg }, no: { backgroundColor: colors.noBg }, yesText: { color: colors.blueStrong, fontSize: 12, fontWeight: '800' }, noText: { color: colors.no, fontSize: 12, fontWeight: '800' }, actionPressed: { opacity: interactionOpacity.pressed }, closedRow: { marginLeft: 37, marginTop: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }, closedText: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
}); }
