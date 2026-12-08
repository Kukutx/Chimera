import type { MarketExperience, MarketHistoryPoint, PredictionSide } from '@prediction/contracts';
import type { AppColors } from '@prediction/design-tokens';
import { spacing } from '@prediction/design-tokens';
import { categoryLabels, formatCompactCount, marketIsOpen, marketStatusLabels } from '@prediction/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Bookmark, ChevronRight, Clock3, MessageCircle, Share2, ShieldCheck, TrendingDown, TrendingUp, UsersRound } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Line, Path, Stop } from 'react-native-svg';
import { MarketCommunity } from '../../components/market-community';
import { TradeSheet } from '../../components/trade-sheet';
import { Badge, IconButton, Panel, Screen, SectionTitle, TopBar } from '../../components/ui';
import { predictionApi } from '../../lib/api';
import { hapticSelection } from '../../lib/haptics';
import { useAppTheme, useThemedStyles } from '../../theme';

type Range = '1D' | '1W' | '1M' | '全部';
type InfoTab = 'rules' | 'info';

export default function MarketScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const [tradeSide, setTradeSide] = useState<PredictionSide | null>(null);
  const [range, setRange] = useState<Range>('1W');
  const [infoTab, setInfoTab] = useState<InfoTab>('rules');
  const marketQuery = useQuery({ queryKey: ['market', id], queryFn: () => predictionApi.getMarket(id) });
  const experienceQuery = useQuery({ queryKey: ['market-experience', id], queryFn: () => predictionApi.getMarketExperience(id) });
  const relatedQuery = useQuery({ queryKey: ['markets'], queryFn: () => predictionApi.listMarkets() });
  const positionsQuery = useQuery({ queryKey: ['positions'], queryFn: () => predictionApi.listPositions() });
  const market = marketQuery.data;
  const experience = experienceQuery.data;
  const watch = useMutation({
    mutationFn: (next: boolean) => predictionApi.setMarketWatched(id, next),
    onSuccess: async (value) => {
      queryClient.setQueryData<MarketExperience | undefined>(['market-experience', id], (current) => current ? { ...current, watchedByViewer: value.watched } : current);
      queryClient.setQueryData<string[]>(['watchlist'], (current = []) => value.watched ? Array.from(new Set([...current, id])) : current.filter((marketId) => marketId !== id));
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['market-experience', id] }), queryClient.invalidateQueries({ queryKey: ['watchlist'] })]);
    },
  });

  if (marketQuery.isLoading) return <Screen><TopBar left={<IconButton label="返回" icon={<ArrowLeft size={21} color={colors.text} />} onPress={() => router.back()} />} /><ActivityIndicator color={colors.text} style={{ marginTop: 40 }} /></Screen>;
  if (!market) return <Screen><TopBar left={<IconButton label="返回" icon={<ArrowLeft size={21} color={colors.text} />} onPress={() => router.back()} />} /><Text style={styles.error}>市场不存在或已被移除。</Text></Screen>;

  const related = (relatedQuery.data ?? []).filter((item) => item.id !== market.id && item.category === market.category).slice(0, 3);
  const fallbackRelated = related.length ? related : (relatedQuery.data ?? []).filter((item) => item.id !== market.id).slice(0, 3);
  const myPosition = (positionsQuery.data ?? []).find((position) => position.marketId === market.id);
  const DeltaIcon = market.weeklyDelta >= 0 ? TrendingUp : TrendingDown;
  const open = marketIsOpen(market);
  const statusTone = market.status === 'OPEN' ? 'success' : market.status === 'RESOLVING' ? 'warning' : market.status === 'RESOLVED' ? (market.resolvedOutcome === 'YES' ? 'yes' : 'no') : 'neutral';

  return <Screen>
    <TopBar left={<IconButton label="返回" icon={<ArrowLeft size={21} color={colors.text} />} onPress={() => router.back()} />} right={<View style={styles.topActions}><IconButton label={experience?.watchedByViewer ? '取消收藏' : '收藏'} icon={<Bookmark size={19} color={experience?.watchedByViewer ? colors.text : colors.textSecondary} fill={experience?.watchedByViewer ? colors.text : 'transparent'} />} onPress={() => watch.mutate(!experience?.watchedByViewer)} /><IconButton label="分享" icon={<Share2 size={19} color={colors.textSecondary} />} onPress={() => { Share.share({ message: `${market.title}\nNEXORA · ${market.probabilityYes}% YES` }).catch(() => undefined); }} /></View>} />
    <ScrollView contentContainerStyle={[styles.content, open && styles.contentWithTrade]} showsVerticalScrollIndicator={false}>
      <View style={styles.metaRow}><View style={styles.metaLeft}><Badge label={categoryLabels[market.category]} /><Badge label={market.status === 'RESOLVED' ? `${marketStatusLabels[market.status]} · ${market.resolvedOutcome}` : marketStatusLabels[market.status]} tone={statusTone} /></View><View style={styles.deadline}><Clock3 size={13} color={colors.textMuted} /><Text style={styles.meta}>{new Date(market.closesAt).toLocaleDateString('zh-CN')} 结束</Text></View></View>

      <Text style={styles.title}>{market.title}</Text>
      <Pressable onPress={() => router.push(`/user/${market.createdBy.id}`)} style={styles.creator}><Text style={styles.creatorLabel}>创建者</Text><Text style={styles.creatorName}>{market.createdBy.handle}</Text></Pressable>

      <View style={styles.probabilityRow}><View style={styles.probabilityMain}><Text style={styles.probability}>{market.probabilityYes}%</Text><Text style={styles.probabilityCaption}>YES 概率</Text></View>{market.status === 'OPEN' ? <View style={styles.deltaInline}><DeltaIcon size={14} color={market.weeklyDelta >= 0 ? colors.success : colors.no} /><Text style={[styles.delta, market.weeklyDelta < 0 && styles.deltaDown]}>{Math.abs(market.weeklyDelta).toFixed(1)}% 本周</Text></View> : null}</View>

      <View style={styles.chartBlock}><ProbabilityChart history={experience?.history ?? []} probability={market.probabilityYes} range={range} /><View style={styles.rangeRow}>{(['1D', '1W', '1M', '全部'] as Range[]).map((item) => <Pressable key={item} hitSlop={{ top: 2, bottom: 2, left: 8, right: 8 }} onPress={() => setRange(item)} style={[styles.rangeButton, range === item && styles.rangeButtonActive]}><Text style={[styles.rangeText, range === item && styles.rangeTextActive]}>{item}</Text></Pressable>)}</View></View>

      <View style={styles.marketStats}><View style={styles.marketStat}><UsersRound size={14} color={colors.textMuted} /><Text style={styles.marketStatValue}>{formatCompactCount(market.participantCount)}</Text><Text style={styles.marketStatLabel}>参与</Text></View><View style={styles.statDivider} /><View style={styles.marketStat}><MessageCircle size={14} color={colors.textMuted} /><Text style={styles.marketStatValue}>{formatCompactCount(market.commentCount)}</Text><Text style={styles.marketStatLabel}>讨论</Text></View><View style={styles.statDivider} /><View style={styles.marketStat}><ShieldCheck size={14} color={market.status === 'OPEN' ? colors.success : colors.textMuted} /><Text style={styles.marketStatValue}>{marketStatusLabels[market.status]}</Text></View></View>

      {!open ? <View style={styles.closedNotice}><Text style={styles.closedTitle}>{market.status === 'RESOLVED' ? `市场已结算为 ${market.resolvedOutcome}` : marketStatusLabels[market.status]}</Text><Text style={styles.closedBody}>{market.status === 'RESOLVING' ? '市场已停止新预测，正在根据既定来源确认结果。' : market.status === 'CANCELLED' ? '该市场不再接受预测，已有仓位将在正式系统中按规则处理。' : '结算完成后，该市场保留作为公开预测记录。'}</Text></View> : null}

      <View style={styles.infoSection}><View style={styles.infoTabs}><Pressable hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }} onPress={() => setInfoTab('rules')} style={styles.infoTab}><Text style={[styles.infoTabText, infoTab === 'rules' && styles.infoTabTextActive]}>规则</Text><View style={[styles.infoTabLine, infoTab === 'rules' && styles.infoTabLineActive]} /></Pressable><Pressable hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }} onPress={() => setInfoTab('info')} style={styles.infoTab}><Text style={[styles.infoTabText, infoTab === 'info' && styles.infoTabTextActive]}>市场信息</Text><View style={[styles.infoTabLine, infoTab === 'info' && styles.infoTabLineActive]} /></Pressable></View>
        <Panel>{infoTab === 'rules' ? <><Rule label="判定条件" value={market.resolutionRule} /><Rule label="主要来源" value={market.sources.map((source) => source.label).join(' / ')} /><Rule label="争议处理" value="结果发布后进入 24 小时申诉期；创建者不能自行修改最终结果。" last /></> : <><InfoRow label="状态" value={marketStatusLabels[market.status]} /><InfoRow label="截止" value={new Date(market.closesAt).toLocaleString('zh-CN')} /><InfoRow label="创建者" value={market.createdBy.handle} /><InfoRow label="创建时间" value={new Date(market.createdAt).toLocaleDateString('zh-CN')} last /></>}</Panel>
      </View>

      <MarketCommunity marketId={market.id} experience={experience} commentCount={market.commentCount} mySide={myPosition?.side} myStake={myPosition?.stake} />

      <View><View style={styles.sectionHeading}><SectionTitle>相关预测</SectionTitle></View><Panel padded={false}>{fallbackRelated.map((item, index) => <Pressable key={item.id} onPress={() => router.replace(`/market/${item.id}`)} style={({ pressed }) => [styles.related, index === fallbackRelated.length - 1 && styles.lastRow, pressed && styles.pressed]}><View style={{ flex: 1 }}><Text style={styles.relatedTitle}>{item.title}</Text><Text style={styles.relatedMeta}>{categoryLabels[item.category]}</Text></View><Text style={styles.relatedProb}>{item.probabilityYes}%</Text><ChevronRight size={16} color={colors.textMuted} /></Pressable>)}</Panel></View>
    </ScrollView>

    {open ? <View style={styles.stickyTrade}><Pressable onPress={() => { void hapticSelection(); setTradeSide('YES'); }} style={({ pressed }) => [styles.tradeButton, styles.yes, pressed && styles.pressed]}><Text style={styles.yesLabel}>YES</Text><Text style={styles.yesValue}>{market.probabilityYes}%</Text></Pressable><Pressable onPress={() => { void hapticSelection(); setTradeSide('NO'); }} style={({ pressed }) => [styles.tradeButton, styles.no, pressed && styles.pressed]}><Text style={styles.noLabel}>NO</Text><Text style={styles.noValue}>{100 - market.probabilityYes}%</Text></Pressable></View> : null}
    <TradeSheet market={market} side={tradeSide ?? 'YES'} visible={tradeSide !== null} onClose={() => setTradeSide(null)} />
  </Screen>;
}

function ProbabilityChart({ history, probability, range }: { history: MarketHistoryPoint[]; probability: number; range: Range }) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const visible = useMemo(() => {
    if (!history.length) return [{ at: new Date().toISOString(), probabilityYes: probability }];
    const take = range === '1D' ? 3 : range === '1W' ? 7 : range === '1M' ? 14 : history.length;
    return history.slice(-Math.min(take, history.length));
  }, [history, probability, range]);
  const values = visible.length === 1 ? [visible[0].probabilityYes, visible[0].probabilityYes] : visible.map((item) => item.probabilityYes);
  const width = 320, height = 118, step = width / (values.length - 1);
  const min = Math.max(0, Math.min(...values) - 12), max = Math.min(100, Math.max(...values) + 12), span = Math.max(12, max - min);
  const y = (v: number) => height - 10 - ((v - min) / span) * 96;
  const linePath = values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${i * step} ${y(v)}`).join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  return <View style={styles.chart}><Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none"><Defs><LinearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={colors.blue} stopOpacity="0.15" /><Stop offset="1" stopColor={colors.blue} stopOpacity="0.01" /></LinearGradient></Defs>{[24, 52, 80, 108].map((lineY) => <Line key={lineY} x1="0" y1={lineY} x2={width} y2={lineY} stroke={colors.border} strokeWidth="1" />)}<Path d={areaPath} fill="url(#areaFill)" /><Path d={linePath} fill="none" stroke={colors.blue} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /><Circle cx={width} cy={y(values[values.length - 1])} r="3.5" fill={colors.blue} /></Svg></View>;
}

function Rule({ label, value, last = false }: { label: string; value: string; last?: boolean }) { const styles = useThemedStyles(createStyles); return <View style={[styles.rule, last && styles.lastRow]}><Text style={styles.ruleLabel}>{label}</Text><Text style={styles.ruleText}>{value}</Text></View>; }
function InfoRow({ label, value, last = false }: { label: string; value: string; last?: boolean }) { const styles = useThemedStyles(createStyles); return <View style={[styles.infoRow, last && styles.lastRow]}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>; }

function createStyles(colors: AppColors) { return StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingTop: 14, paddingBottom: 48, gap: 18 }, contentWithTrade: { paddingBottom: 118 }, topActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 2 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md }, metaLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', flex: 1 }, deadline: { flexDirection: 'row', alignItems: 'center', gap: 5 }, meta: { color: colors.textMuted, fontSize: 11 },
  title: { color: colors.text, fontSize: 23, lineHeight: 31, fontWeight: '800', letterSpacing: -.4 }, creator: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -8 }, creatorLabel: { color: colors.textMuted, fontSize: 11 }, creatorName: { color: colors.textSecondary, fontSize: 11, fontWeight: '800' },
  probabilityRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing.md }, probabilityMain: { flexDirection: 'row', alignItems: 'baseline', gap: 7 }, probability: { color: colors.text, fontSize: 42, lineHeight: 46, fontWeight: '900', letterSpacing: -1.8 }, probabilityCaption: { color: colors.textMuted, fontSize: 11, fontWeight: '700' }, deltaInline: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 5 }, delta: { color: colors.success, fontSize: 11, fontWeight: '700' }, deltaDown: { color: colors.no },
  chartBlock: { marginHorizontal: -2 }, chart: { height: 158, paddingTop: 8 }, rangeRow: { minHeight: 40, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 18 }, rangeButton: { minHeight: 40, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' }, rangeButtonActive: { borderBottomColor: colors.text }, rangeText: { color: colors.textMuted, fontSize: 11, fontWeight: '700' }, rangeTextActive: { color: colors.text },
  marketStats: { flexDirection: 'row', alignItems: 'stretch', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingVertical: 12 }, marketStat: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }, statDivider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border }, marketStatValue: { color: colors.text, fontSize: 11, fontWeight: '800' }, marketStatLabel: { color: colors.textMuted, fontSize: 10 },
  closedNotice: { borderLeftWidth: 2, borderLeftColor: colors.borderStrong, paddingLeft: 12 }, closedTitle: { color: colors.text, fontSize: 13, fontWeight: '800' }, closedBody: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  infoSection: { marginTop: 2 }, infoTabs: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, marginBottom: 10 }, infoTab: { marginRight: 24 }, infoTabText: { color: colors.textMuted, fontSize: 14, fontWeight: '600', paddingBottom: 10 }, infoTabTextActive: { color: colors.text, fontWeight: '800' }, infoTabLine: { height: 2, backgroundColor: 'transparent' }, infoTabLineActive: { backgroundColor: colors.text },
  rule: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, ruleLabel: { color: colors.textMuted, fontSize: 11, marginBottom: 6, fontWeight: '700' }, ruleText: { color: colors.textSecondary, fontSize: 13, lineHeight: 20 }, infoRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 20, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, infoLabel: { color: colors.textMuted, fontSize: 11 }, infoValue: { color: colors.text, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }, related: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 14, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, relatedTitle: { color: colors.text, fontSize: 13, lineHeight: 19, fontWeight: '700' }, relatedMeta: { color: colors.textMuted, fontSize: 11, marginTop: 3 }, relatedProb: { color: colors.text, fontSize: 14, fontWeight: '900' }, lastRow: { borderBottomWidth: 0 }, error: { color: colors.no, padding: spacing.lg, fontSize: 13 }, pressed: { opacity: .72 },
  stickyTrade: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, backgroundColor: colors.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, flexDirection: 'row', gap: 9 }, tradeButton: { flex: 1, minHeight: 50, borderRadius: 8, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, yes: { backgroundColor: colors.yesBg }, no: { backgroundColor: colors.noBg }, yesLabel: { color: colors.blueStrong, fontSize: 13, fontWeight: '800' }, noLabel: { color: colors.no, fontSize: 13, fontWeight: '800' }, yesValue: { color: colors.blueStrong, fontSize: 16, fontWeight: '900' }, noValue: { color: colors.no, fontSize: 16, fontWeight: '900' },
}); }
