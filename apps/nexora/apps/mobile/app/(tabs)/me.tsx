import type { AppColors } from '@prediction/design-tokens';
import { interactionOpacity, spacing } from '@prediction/design-tokens';
import { categoryLabels } from '@prediction/domain';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ChevronRight, Flame, Settings, Target, Trophy, WalletCards } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FloatingCreate } from '../../components/floating-create';
import { MarketCard } from '../../components/market-card';
import { EmptyState, IconButton, Screen } from '../../components/ui';
import { predictionApi } from '../../lib/api';
import { useAppTheme, useThemedStyles } from '../../theme';

type Tab = 'positions' | 'created' | 'watching';

export default function MeScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [tab, setTab] = useState<Tab>('positions');
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => predictionApi.getCurrentProfile() });
  const positions = useQuery({ queryKey: ['positions'], queryFn: () => predictionApi.listPositions() });
  const markets = useQuery({ queryKey: ['markets'], queryFn: () => predictionApi.listMarkets() });
  const watchedIds = useQuery({ queryKey: ['watchlist'], queryFn: () => predictionApi.listWatchedMarketIds() });
  const created = useMemo(() => (markets.data ?? []).filter((market) => market.createdBy.id === profile.data?.id), [markets.data, profile.data?.id]);
  const watching = useMemo(() => (markets.data ?? []).filter((market) => (watchedIds.data ?? []).includes(market.id)), [markets.data, watchedIds.data]);
  const positionCount = positions.data?.length ?? 0;

  return <Screen><ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <View style={styles.identityRow}>
      <View style={styles.avatar}><Text style={styles.avatarText}>N</Text></View>
      <View style={styles.identityCopy}><Text style={styles.name}>{profile.data?.displayName ?? '—'}</Text><Text style={styles.handle}>{profile.data?.handle ?? '—'}{profile.data?.location ? ` · ${profile.data.location}` : ''}</Text></View>
      <IconButton label="设置" icon={<Settings size={20} color={colors.textSecondary} strokeWidth={1.9} />} onPress={() => router.push('/settings')} />
    </View>
    {profile.data?.bio ? <Text style={styles.bio}>{profile.data.bio}</Text> : null}

    <View style={styles.performanceCard}>
      <View style={styles.performanceTop}>
        <View><Text style={styles.performanceEyebrow}>预测表现</Text><View style={styles.accuracyLine}><Text style={styles.accuracy}>{profile.data?.accuracy ?? '—'}%</Text><Text style={styles.accuracyLabel}>准确率</Text></View></View>
        <View style={styles.rankBlock}><View style={styles.rankIcon}><Trophy size={16} color={colors.text} strokeWidth={1.8} /></View><Text style={styles.rankValue}>#{profile.data?.globalRank ?? '—'}</Text><Text style={styles.rankLabel}>全球排名</Text></View>
      </View>
      <View style={styles.performanceDivider} />
      <View style={styles.performanceMeta}>
        <Meta value={(profile.data?.predictionCount ?? 0).toLocaleString('en-US')} label="预测记录" />
        <Meta value={`${profile.data?.streak ?? 0} 天`} label="连续预测" icon={<Flame size={13} color={colors.textSecondary} />} />
        <Meta value={`${(profile.data?.points ?? 0).toLocaleString('en-US')} P`} label="可用积分" />
      </View>
    </View>

    <View style={styles.specialtySection}>
      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>擅长领域</Text><Text style={styles.sectionHint}>长期表现</Text></View>
      <View style={styles.specialtyGrid}>{(profile.data?.specialties ?? []).map((item) => <View key={item.label} style={styles.specialtyCard}><Text style={styles.specialtyName}>{item.label}</Text><Text style={styles.specialtyAccuracy}>{item.accuracy}%</Text><View style={styles.specialtyTrack}><View style={[styles.specialtyFill, { width: `${Math.max(8, item.accuracy)}%` }]} /></View></View>)}</View>
    </View>

    <View style={styles.navTabs}>
      <ProfileTab label={`仓位 ${positionCount}`} active={tab === 'positions'} onPress={() => setTab('positions')} />
      <ProfileTab label={`创建 ${created.length}`} active={tab === 'created'} onPress={() => setTab('created')} />
      <ProfileTab label={`收藏 ${watching.length}`} active={tab === 'watching'} onPress={() => setTab('watching')} />
    </View>

    {tab === 'positions' ? <View style={styles.positionList}>{positions.isLoading ? <ActivityIndicator color={colors.text} style={{ marginTop: 24 }} /> : null}{(positions.data ?? []).map((position, index, list) => <Pressable key={position.id} onPress={() => router.push(`/market/${position.marketId}`)} style={({ pressed }) => [styles.position, index === list.length - 1 && styles.lastRow, pressed && styles.pressed]}>
      <View style={styles.positionMain}>
        <View style={styles.positionTitleRow}><View style={[styles.sideBadge, position.side === 'YES' ? styles.sideYes : styles.sideNo]}><Text style={[styles.sideBadgeText, position.side === 'YES' ? styles.yesText : styles.noText]}>{position.side}</Text></View><Text numberOfLines={2} style={styles.positionTitle}>{position.marketTitle}</Text><ChevronRight size={16} color={colors.textMuted} /></View>
        <View style={styles.positionMeta}><Text style={styles.positionMetaText}>{position.stake.toLocaleString('en-US')} P 投入</Text><Text style={styles.positionMetaDot}>·</Text><Text style={styles.positionMetaText}>{position.currentProbability}% 当前概率</Text></View>
      </View>
      <View style={styles.pnlBlock}><Text style={[styles.pnlValue, position.pnl >= 0 ? styles.positiveText : styles.noText]}>{position.pnl >= 0 ? '+' : ''}{position.pnl} P</Text><Text style={styles.pnlLabel}>浮动</Text></View>
    </Pressable>)}{!positions.isLoading && !(positions.data ?? []).length ? <EmptyState title="还没有预测" body="找到一个你有把握的问题，开始建立你的预测记录。" actionLabel="探索市场" onAction={() => router.push('/explore')} /> : null}</View> : null}

    {tab === 'created' ? <View>{created.length === 0 ? <EmptyState icon={<Target size={21} color={colors.text} />} title="还没有创建预测" body="把一个未来问题整理成可验证市场。" actionLabel="创建预测" onAction={() => router.push('/create')} /> : created.map((market) => <MarketCard key={market.id} market={market} onOpen={() => router.push(`/market/${market.id}`)} onTrade={() => router.push(`/market/${market.id}`)} />)}</View> : null}

    {tab === 'watching' ? <View style={styles.watchList}>{watching.length ? watching.map((market, index) => <Pressable key={market.id} onPress={() => router.push(`/market/${market.id}`)} style={({ pressed }) => [styles.watch, index === watching.length - 1 && styles.lastRow, pressed && styles.pressed]}><View style={styles.watchCopy}><Text numberOfLines={2} style={styles.watchTitle}>{market.title}</Text><Text style={styles.watchMeta}>{categoryLabels[market.category]} · 已收藏</Text></View><Text style={styles.watchProb}>{market.probabilityYes}%</Text><ChevronRight size={15} color={colors.textMuted} /></Pressable>) : <EmptyState title="收藏列表为空" body="在市场详情点击收藏，重要市场会集中出现在这里。" actionLabel="探索市场" onAction={() => router.push('/explore')} />}</View> : null}

    <View style={styles.footnote}><WalletCards size={15} color={colors.textMuted} /><Text style={styles.footnoteText}>积分仅用于站内预测与排行榜，不可提现。</Text></View>
  </ScrollView><FloatingCreate /></Screen>;
}

function Meta({ value, label, icon }: { value: string; label: string; icon?: React.ReactNode }) { const styles = useThemedStyles(createStyles); return <View style={styles.metaItem}><View style={styles.metaValueRow}>{icon}<Text style={styles.metaValue}>{value}</Text></View><Text style={styles.metaLabel}>{label}</Text></View>; }
function ProfileTab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) { const styles = useThemedStyles(createStyles); return <Pressable onPress={onPress} style={({ pressed }) => [styles.profileTab, active && styles.profileTabActive, pressed && styles.pressed]}><Text style={[styles.profileTabText, active && styles.profileTabTextActive]}>{label}</Text></Pressable>; }

function createStyles(colors: AppColors) { return StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingTop: 16, paddingBottom: 112 },
  identityRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12 }, avatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: colors.background, fontSize: 17, fontWeight: '900' }, identityCopy: { flex: 1 }, name: { color: colors.text, fontSize: 21, lineHeight: 26, fontWeight: '900' }, handle: { color: colors.textMuted, fontSize: 12, marginTop: 2 }, bio: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 10, paddingRight: 8 },
  performanceCard: { marginTop: 20, padding: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface }, performanceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }, performanceEyebrow: { color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: .8 }, accuracyLine: { marginTop: 5, flexDirection: 'row', alignItems: 'baseline', gap: 7 }, accuracy: { color: colors.text, fontSize: 34, lineHeight: 38, fontWeight: '900', letterSpacing: -1.3, fontVariant: ['tabular-nums'] }, accuracyLabel: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' }, rankBlock: { alignItems: 'flex-end' }, rankIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center', marginBottom: 5 }, rankValue: { color: colors.text, fontSize: 17, lineHeight: 21, fontWeight: '900', fontVariant: ['tabular-nums'] }, rankLabel: { color: colors.textMuted, fontSize: 10, marginTop: 2 }, performanceDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: 14 }, performanceMeta: { flexDirection: 'row' }, metaItem: { flex: 1 }, metaItemMiddle: { borderLeftWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth, borderColor: colors.border }, metaValueRow: { minHeight: 19, flexDirection: 'row', alignItems: 'center', gap: 4 }, metaValue: { color: colors.text, fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] }, metaLabel: { color: colors.textMuted, fontSize: 10, marginTop: 3 },
  specialtySection: { marginTop: 26 }, sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '800' }, sectionHint: { color: colors.textMuted, fontSize: 10 }, specialtyGrid: { marginTop: 10, flexDirection: 'row', gap: 8 }, specialtyCard: { flex: 1, minWidth: 0, padding: 10, borderRadius: 9, backgroundColor: colors.surfaceMuted }, specialtyName: { color: colors.textSecondary, fontSize: 10, fontWeight: '700' }, specialtyAccuracy: { color: colors.text, fontSize: 16, lineHeight: 20, fontWeight: '900', marginTop: 3 }, specialtyTrack: { height: 3, borderRadius: 2, backgroundColor: colors.border, marginTop: 8, overflow: 'hidden' }, specialtyFill: { height: 3, borderRadius: 2, backgroundColor: colors.textSecondary },
  navTabs: { marginTop: 28, padding: 3, borderRadius: 9, backgroundColor: colors.surfaceMuted, flexDirection: 'row' }, profileTab: { flex: 1, minHeight: 38, borderRadius: 7, alignItems: 'center', justifyContent: 'center' }, profileTabActive: { backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border }, profileTabText: { color: colors.textMuted, fontSize: 12, fontWeight: '700' }, profileTabTextActive: { color: colors.text, fontWeight: '800' },
  positionList: { marginTop: 4 }, position: { minHeight: 82, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 12 }, positionMain: { flex: 1, minWidth: 0 }, positionTitleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 }, sideBadge: { minWidth: 34, height: 21, paddingHorizontal: 7, borderRadius: 6, alignItems: 'center', justifyContent: 'center', marginTop: 1 }, sideYes: { backgroundColor: colors.yesBg }, sideNo: { backgroundColor: colors.noBg }, sideBadgeText: { fontSize: 10, fontWeight: '900' }, positionTitle: { flex: 1, color: colors.text, fontSize: 13, lineHeight: 19, fontWeight: '700' }, positionMeta: { marginTop: 8, paddingLeft: 41, flexDirection: 'row', alignItems: 'center', gap: 6 }, positionMetaText: { color: colors.textMuted, fontSize: 10 }, positionMetaDot: { color: colors.borderStrong, fontSize: 10 }, pnlBlock: { minWidth: 58, alignItems: 'flex-end' }, pnlValue: { fontSize: 13, lineHeight: 18, fontWeight: '900', fontVariant: ['tabular-nums'] }, pnlLabel: { color: colors.textMuted, fontSize: 9, marginTop: 2 }, yesText: { color: colors.blueStrong }, noText: { color: colors.no }, positiveText: { color: colors.success },
  watchList: { marginTop: 4 }, watch: { minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, watchCopy: { flex: 1 }, watchTitle: { color: colors.text, fontSize: 13, lineHeight: 19, fontWeight: '700' }, watchMeta: { color: colors.textMuted, fontSize: 10, marginTop: 4 }, watchProb: { color: colors.text, fontSize: 15, fontWeight: '900', fontVariant: ['tabular-nums'] }, lastRow: { borderBottomWidth: 0 }, footnote: { marginTop: 24, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 7 }, footnoteText: { color: colors.textMuted, fontSize: 11, lineHeight: 16 }, pressed: { opacity: interactionOpacity.pressed },
}); }
