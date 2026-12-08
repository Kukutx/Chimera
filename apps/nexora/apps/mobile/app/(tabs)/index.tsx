import type { Market, PredictionSide } from '@prediction/contracts';
import type { AppColors } from '@prediction/design-tokens';
import { spacing } from '@prediction/design-tokens';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Bell, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FloatingCreate } from '../../components/floating-create';
import { MarketCard } from '../../components/market-card';
import { TradeSheet } from '../../components/trade-sheet';
import { BrandMark, EmptyState, FilterChip, IconButton, Screen, Skeleton } from '../../components/ui';
import { predictionApi } from '../../lib/api';
import { useAppTheme, useThemedStyles } from '../../theme';

const filters = ['精选', '热门', '最新', '即将结算'] as const;

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [filter, setFilter] = useState<(typeof filters)[number]>('精选');
  const [trade, setTrade] = useState<{ market: Market; side: PredictionSide } | null>(null);
  const marketsQuery = useQuery({ queryKey: ['markets'], queryFn: () => predictionApi.listMarkets() });
  const profileQuery = useQuery({ queryKey: ['profile'], queryFn: () => predictionApi.getCurrentProfile() });
  const notifications = useQuery({ queryKey: ['notifications'], queryFn: () => predictionApi.listNotifications() });

  const markets = useMemo(() => {
    const source = (marketsQuery.data ?? []).filter((market) => market.status !== 'CANCELLED');
    if (filter === '热门') return [...source].sort((a, b) => b.participantCount - a.participantCount);
    if (filter === '最新') return [...source].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (filter === '即将结算') return [...source].sort((a, b) => a.closesAt.localeCompare(b.closesAt));
    return source;
  }, [filter, marketsQuery.data]);
  const hasUnread = (notifications.data ?? []).some((item) => !item.read);

  return <Screen>
    <View style={styles.header}>
      <View style={styles.brand}><BrandMark size={28} /><Text style={styles.brandName}>NEXORA</Text></View>
      <View style={styles.headerActions}>
        <IconButton label="通知" badge={hasUnread} icon={<Bell size={19} color={colors.textSecondary} strokeWidth={1.9} />} onPress={() => router.push('/notifications')} />
        <Pressable accessibilityLabel="搜索" onPress={() => router.push('/explore')} style={({ pressed }) => [styles.searchButton, pressed && styles.pressed]}><Search size={20} color={colors.textSecondary} strokeWidth={1.9} /></Pressable>
        <Text style={styles.points}>{profileQuery.data?.points.toLocaleString('en-US') ?? '—'} P</Text>
      </View>
    </View>

    <View style={styles.filterBar}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>{filters.map((item) => <FilterChip key={item} label={item} active={filter === item} onPress={() => setFilter(item)} />)}</ScrollView></View>

    {marketsQuery.isLoading ? <View style={styles.skeletonList}>{[0, 1, 2, 3].map((key) => <View key={key} style={styles.skeletonCard}><Skeleton width="70%" height={12} /><Skeleton height={20} /><Skeleton width="55%" height={14} /><View style={styles.skeletonActions}><Skeleton width="48%" height={39} /><Skeleton width="48%" height={39} /></View></View>)}</View> : null}
    {marketsQuery.error ? <EmptyState title="市场加载失败" body={marketsQuery.error.message} actionLabel="重新加载" onAction={() => marketsQuery.refetch()} /> : null}

    {!marketsQuery.isLoading && !marketsQuery.error ? <FlatList data={markets} keyExtractor={(item) => item.id} renderItem={({ item }) => <MarketCard market={item} onOpen={() => router.push(`/market/${item.id}`)} onTrade={(side) => setTrade({ market: item, side })} />} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false} ListEmptyComponent={<EmptyState title="这里还没有市场" body="创建一个可验证的问题，开启第一条预测。" actionLabel="创建预测" onAction={() => router.push('/create')} />} /> : null}

    <FloatingCreate />
    <TradeSheet market={trade?.market ?? null} side={trade?.side ?? 'YES'} visible={Boolean(trade)} onClose={() => setTrade(null)} />
  </Screen>;
}

function createStyles(colors: AppColors) { return StyleSheet.create({
  header: { minHeight: 60, paddingHorizontal: spacing.lg, paddingTop: 8, paddingBottom: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface }, brand: { flexDirection: 'row', alignItems: 'center', gap: 9 }, brandName: { color: colors.text, fontSize: 17, lineHeight: 21, fontWeight: '900', letterSpacing: .55 }, headerActions: { flexDirection: 'row', alignItems: 'center', gap: 4 }, searchButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }, points: { color: colors.textSecondary, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'], marginLeft: 4 }, filterBar: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, backgroundColor: colors.surface }, filters: { paddingHorizontal: spacing.lg }, list: { paddingHorizontal: spacing.lg, paddingBottom: 112 }, pressed: { opacity: .72 }, skeletonList: { paddingHorizontal: spacing.lg }, skeletonCard: { paddingVertical: 18, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, skeletonActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
}); }
