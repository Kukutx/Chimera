import type { MarketCategory } from '@prediction/contracts';
import type { AppColors } from '@prediction/design-tokens';
import { spacing } from '@prediction/design-tokens';
import { categoryLabels, formatCompactCount } from '@prediction/domain';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ArrowLeft, BriefcaseBusiness, ChevronRight, Clapperboard, Cpu, Gamepad2, Globe2, Search, Trophy, X } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Avatar, EmptyState, IconButton, Screen, SectionTitle, TopBar } from '../components/ui';
import { predictionApi } from '../lib/api';
import { useAppTheme, useThemedStyles } from '../theme';

const categoryIconMap = { AI_TECH: Cpu, GAMING: Gamepad2, SPORTS: Trophy, BUSINESS: BriefcaseBusiness, WORLD: Globe2, ENTERTAINMENT: Clapperboard } as const;

export default function ExploreScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [query, setQuery] = useState('');
  const explore = useQuery({ queryKey: ['explore', query], queryFn: () => predictionApi.search(query) });
  const hasResults = Boolean((explore.data?.markets.length ?? 0) || (explore.data?.users.length ?? 0));

  return <Screen><TopBar title="探索" left={<IconButton label="返回" icon={<ArrowLeft size={20} color={colors.text} />} onPress={() => router.back()} />} />
    <View style={styles.searchWrap}><Search size={18} color={colors.textMuted} strokeWidth={1.8} /><TextInput autoFocus value={query} onChangeText={setQuery} placeholder="搜索预测、板块或用户" placeholderTextColor={colors.textMuted} style={styles.input} />{query ? <Pressable onPress={() => setQuery('')} style={styles.clear}><X size={16} color={colors.textMuted} /></Pressable> : null}</View>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {explore.isLoading ? <ActivityIndicator color={colors.text} style={{ marginVertical: 24 }} /> : null}
      {query && !explore.isLoading && !hasResults ? <EmptyState title="没有找到结果" body={`没有与“${query}”匹配的市场或预测者。`} /> : null}

      {(explore.data?.markets.length ?? 0) > 0 ? <View><View style={styles.sectionHead}><SectionTitle>{query ? '市场' : '热门预测'}</SectionTitle>{query ? <Text style={styles.count}>{explore.data?.markets.length} 条</Text> : null}</View><View style={styles.resultList}>{explore.data!.markets.map((market, index, arr) => <Pressable key={market.id} onPress={() => router.push(`/market/${market.id}`)} style={({ pressed }) => [styles.result, index === arr.length - 1 && styles.lastRow, pressed && styles.pressed]}><View style={styles.resultBody}><Text style={styles.resultTitle}>{market.title}</Text><Text style={styles.resultMeta}>{categoryLabels[market.category]} · {formatCompactCount(market.participantCount)} 参与</Text></View><Text style={styles.resultProb}>{market.probabilityYes}%</Text><ChevronRight size={15} color={colors.textMuted} /></Pressable>)}</View></View> : null}

      {(explore.data?.users.length ?? 0) > 0 ? <View><View style={styles.sectionHead}><SectionTitle>{query ? '预测者' : '值得关注'}</SectionTitle><Text style={styles.count}>准确率</Text></View><View style={styles.rankList}>{explore.data!.users.map((user, index, arr) => <Pressable key={user.id} onPress={() => router.push(`/user/${user.id}`)} style={({ pressed }) => [styles.userRow, index === arr.length - 1 && styles.lastRow, pressed && styles.pressed]}><Avatar label={user.displayName} size={34} /><View style={styles.userCopy}><Text style={styles.user}>{user.handle}</Text><Text style={styles.userMeta}>{user.specialty ?? '综合预测'}</Text></View><Text style={styles.accuracy}>{user.accuracy ?? '—'}%</Text><ChevronRight size={15} color={colors.textMuted} /></Pressable>)}</View></View> : null}

      {!query ? <>
        <View><View style={styles.sectionHead}><SectionTitle>板块</SectionTitle></View><View style={styles.categoryGrid}>{(Object.keys(categoryLabels) as MarketCategory[]).map((key, index) => { const I = categoryIconMap[key]; return <Pressable key={key} onPress={() => setQuery(categoryLabels[key])} style={({ pressed }) => [styles.categoryCell, index % 2 === 0 && styles.categoryDivider, pressed && styles.pressed]}><I size={18} color={colors.textSecondary} strokeWidth={1.8} /><Text style={styles.categoryLabel}>{categoryLabels[key]}</Text><ChevronRight size={14} color={colors.textMuted} /></Pressable>; })}</View></View>
        <View><View style={styles.sectionHead}><SectionTitle>本周排行榜</SectionTitle><Text style={styles.count}>准确率</Text></View><View style={styles.rankList}>{(explore.data?.leaderboard ?? []).map((entry, index, list) => <Pressable onPress={() => router.push(`/user/${entry.userId}`)} key={entry.userId} style={({ pressed }) => [styles.rankRow, index === list.length - 1 && styles.lastRow, pressed && styles.pressed]}><Text style={[styles.rank, index < 3 && styles.rankTop]}>{entry.rank}</Text><Avatar label={entry.displayName} size={34} /><View style={styles.userCopy}><Text style={styles.user}>{entry.handle}</Text><Text style={styles.userMeta}>{entry.specialty}</Text></View><Text style={styles.accuracy}>{entry.accuracy}%</Text><ChevronRight size={15} color={colors.textMuted} /></Pressable>)}</View></View>
      </> : null}
    </ScrollView>
  </Screen>;
}

function createStyles(colors: AppColors) { return StyleSheet.create({
  searchWrap: { marginHorizontal: spacing.lg, marginTop: 12, minHeight: 44, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 8, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 }, input: { flex: 1, color: colors.text, fontSize: 14, paddingVertical: 10 }, clear: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }, content: { padding: spacing.lg, paddingTop: 20, gap: 30, paddingBottom: 42 }, sectionHead: { minHeight: 28, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }, count: { color: colors.textMuted, fontSize: 11 }, resultList: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }, result: { minHeight: 72, flexDirection: 'row', gap: 8, alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, resultBody: { flex: 1 }, resultTitle: { color: colors.text, fontSize: 14, lineHeight: 20, fontWeight: '700' }, resultMeta: { color: colors.textMuted, fontSize: 11, marginTop: 4 }, resultProb: { color: colors.text, fontSize: 15, fontWeight: '900', fontVariant: ['tabular-nums'] }, categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }, categoryCell: { width: '50%', minHeight: 58, paddingHorizontal: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 8 }, categoryDivider: { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: colors.border }, categoryLabel: { flex: 1, color: colors.text, fontSize: 13, fontWeight: '700' }, rankList: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }, userRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, rankRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, rank: { width: 22, color: colors.textMuted, fontSize: 12, fontWeight: '800', textAlign: 'center' }, rankTop: { color: colors.warning }, userCopy: { flex: 1 }, user: { color: colors.text, fontSize: 13, fontWeight: '700' }, userMeta: { color: colors.textMuted, fontSize: 11, marginTop: 3 }, accuracy: { color: colors.text, fontSize: 14, fontWeight: '900', fontVariant: ['tabular-nums'] }, lastRow: { borderBottomWidth: 0 }, pressed: { opacity: .72 },
}); }
