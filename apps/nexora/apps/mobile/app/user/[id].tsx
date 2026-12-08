import type { PublicUserProfile } from '@prediction/contracts';
import type { AppColors } from '@prediction/design-tokens';
import { spacing } from '@prediction/design-tokens';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ChevronRight } from 'lucide-react-native';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MarketCard } from '../../components/market-card';
import { Avatar, Button, EmptyState, IconButton, Screen, SectionTitle, TopBar } from '../../components/ui';
import { predictionApi } from '../../lib/api';
import { useAppTheme, useThemedStyles } from '../../theme';

export default function PublicUserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const profile = useQuery({ queryKey: ['public-profile', id], queryFn: () => predictionApi.getPublicProfile(id) });
  const follow = useMutation({
    mutationFn: (next: boolean) => predictionApi.setUserFollowed(id, next),
    onSuccess: async (value) => {
      queryClient.setQueryData<PublicUserProfile | null | undefined>(['public-profile', id], (current) => {
        if (!current) return current;
        const delta = value.followed === current.followedByViewer ? 0 : value.followed ? 1 : -1;
        return {
          ...current,
          followedByViewer: value.followed,
          followerCount: Math.max(0, (current.followerCount ?? 0) + delta),
        };
      });
      await queryClient.invalidateQueries({ queryKey: ['public-profile', id] });
    },
  });

  if (profile.isLoading) return <Screen><TopBar left={<IconButton label="返回" icon={<ArrowLeft size={20} color={colors.text} />} onPress={() => router.back()} />} /><ActivityIndicator color={colors.text} style={{ marginTop: 40 }} /></Screen>;
  if (!profile.data) return <Screen><TopBar left={<IconButton label="返回" icon={<ArrowLeft size={20} color={colors.text} />} onPress={() => router.back()} />} /><EmptyState title="用户不存在" body="这个预测者可能已经离开或链接无效。" /></Screen>;
  const user = profile.data;

  return <Screen><TopBar left={<IconButton label="返回" icon={<ArrowLeft size={20} color={colors.text} />} onPress={() => router.back()} />} />
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.profileHead}><Avatar label={user.displayName} size={64} /><View style={styles.profileCopy}><Text style={styles.name}>{user.displayName}</Text><Text style={styles.handle}>{user.handle}{user.location ? ` · ${user.location}` : ''}</Text></View>{user.id !== 'me' ? <Button label={user.followedByViewer ? '已关注' : '关注'} variant={user.followedByViewer ? 'secondary' : 'primary'} onPress={() => follow.mutate(!user.followedByViewer)} disabled={follow.isPending} /> : null}</View>
      {user.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}
      <View style={styles.metrics}><Metric value={`${user.accuracy}%`} label="准确率" /><Metric value={user.predictionCount.toLocaleString('en-US')} label="预测" divider /><Metric value={`#${user.globalRank}`} label="全球排名" divider /><Metric value={(user.followerCount ?? 0).toLocaleString('en-US')} label="关注者" divider /></View>

      <View style={styles.section}><SectionTitle>擅长领域</SectionTitle><View style={styles.specialties}>{user.specialties.map((item) => <View key={item.label} style={styles.specialty}><Text style={styles.specialtyName}>{item.label}</Text><Text style={styles.specialtyValue}>{item.accuracy}%</Text></View>)}</View></View>

      <View style={styles.section}><SectionTitle>最近预测</SectionTitle><View style={styles.positions}>{user.recentPositions.map((position, index) => <Pressable key={position.id} onPress={() => router.push(`/market/${position.marketId}`)} style={[styles.position, index === user.recentPositions.length - 1 && styles.lastRow]}><View style={{ flex: 1 }}><Text style={styles.positionTitle}>{position.marketTitle}</Text><Text style={styles.positionMeta}>{position.side} · {position.stake.toLocaleString('en-US')} P</Text></View><Text style={[styles.pnl, position.pnl < 0 && styles.pnlDown]}>{position.pnl >= 0 ? '+' : ''}{position.pnl} P</Text><ChevronRight size={15} color={colors.textMuted} /></Pressable>)}</View></View>

      {user.createdMarkets.length ? <View style={styles.section}><SectionTitle>创建的预测</SectionTitle>{user.createdMarkets.map((market) => <MarketCard key={market.id} market={market} onOpen={() => router.push(`/market/${market.id}`)} onTrade={() => router.push(`/market/${market.id}`)} />)}</View> : null}
    </ScrollView>
  </Screen>;
}

function Metric({ value, label, divider = false }: { value: string; label: string; divider?: boolean }) { const styles = useThemedStyles(createStyles); return <View style={[styles.metric, divider && styles.metricDivider]}><Text style={styles.metricValue}>{value}</Text><Text style={styles.metricLabel}>{label}</Text></View>; }

function createStyles(colors: AppColors) { return StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 48 }, profileHead: { flexDirection: 'row', alignItems: 'center', gap: 12 }, profileCopy: { flex: 1 }, name: { color: colors.text, fontSize: 21, fontWeight: '900' }, handle: { color: colors.textMuted, fontSize: 12, marginTop: 3 }, bio: { color: colors.textSecondary, fontSize: 13, lineHeight: 20, marginTop: 14, maxWidth: 520 }, metrics: { marginTop: 20, paddingVertical: 16, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border, flexDirection: 'row' }, metric: { flex: 1, alignItems: 'center' }, metricDivider: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.border }, metricValue: { color: colors.text, fontSize: 16, fontWeight: '900', fontVariant: ['tabular-nums'] }, metricLabel: { color: colors.textMuted, fontSize: 10, marginTop: 4 }, section: { marginTop: 28 }, specialties: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }, specialty: { minWidth: 92, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 11, backgroundColor: colors.surface }, specialtyName: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' }, specialtyValue: { color: colors.text, fontSize: 17, fontWeight: '900', marginTop: 4 }, positions: { marginTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }, position: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, lastRow: { borderBottomWidth: 0 }, positionTitle: { color: colors.text, fontSize: 13, lineHeight: 19, fontWeight: '700' }, positionMeta: { color: colors.textMuted, fontSize: 11, marginTop: 4 }, pnl: { color: colors.success, fontSize: 12, fontWeight: '900' }, pnlDown: { color: colors.no },
}); }
