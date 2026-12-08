import type { AppColors } from '@prediction/design-tokens';
import { spacing } from '@prediction/design-tokens';
import { relativeTime } from '@prediction/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ArrowLeft, Bell, ChevronRight } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EmptyState, IconButton, Screen, TopBar } from '../components/ui';
import { predictionApi } from '../lib/api';
import { useAppTheme, useThemedStyles } from '../theme';

export default function NotificationsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const notifications = useQuery({ queryKey: ['notifications'], queryFn: () => predictionApi.listNotifications() });
  const markRead = useMutation({ mutationFn: (id: string) => predictionApi.markNotificationRead(id), onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['notifications'] }); } });

  return <Screen><TopBar title="通知" left={<IconButton label="返回" icon={<ArrowLeft size={20} color={colors.text} />} onPress={() => router.back()} />} />
    <ScrollView contentContainerStyle={styles.content}>
      {(notifications.data ?? []).length ? notifications.data!.map((item, index) => <Pressable key={item.id} onPress={() => { if (!item.read) markRead.mutate(item.id); if (item.marketId) router.push(`/market/${item.marketId}`); else if (item.userId) router.push(`/user/${item.userId}`); }} style={({ pressed }) => [styles.row, index === notifications.data!.length - 1 && styles.lastRow, pressed && styles.pressed]}>
        <View style={[styles.dot, item.read && styles.dotRead]} /><View style={styles.copy}><Text style={styles.title}>{item.title}</Text><Text style={styles.body}>{item.body}</Text><Text style={styles.time}>{relativeTime(item.createdAt)}</Text></View><ChevronRight size={16} color={colors.textMuted} />
      </Pressable>) : <EmptyState icon={<Bell size={22} color={colors.textMuted} />} title="没有新通知" body="市场变化、结算和你关注的预测者动态会出现在这里。" />}
    </ScrollView>
  </Screen>;
}

function createStyles(colors: AppColors) { return StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingBottom: 40 }, row: { minHeight: 94, flexDirection: 'row', gap: 10, alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, lastRow: { borderBottomWidth: 0 }, dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.text }, dotRead: { backgroundColor: colors.borderStrong }, copy: { flex: 1, paddingVertical: 15 }, title: { color: colors.text, fontSize: 13, fontWeight: '800' }, body: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 4 }, time: { color: colors.textMuted, fontSize: 10, marginTop: 6 }, pressed: { opacity: .72 },
}); }
