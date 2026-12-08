import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppColors } from '@prediction/design-tokens';
import { spacing } from '@prediction/design-tokens';
import { useRouter } from 'expo-router';
import { ArrowLeft, Bell, Languages, Monitor, Moon, Sun } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { IconButton, Screen, SectionTitle, TopBar } from '../components/ui';
import { useAppTheme, useThemedStyles, type ThemeMode } from '../theme';

const RESULT_ALERT_KEY = 'nexora.settings.result-alerts';
const FOLLOW_ALERT_KEY = 'nexora.settings.follow-alerts';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors, mode, setMode } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [resultAlerts, setResultAlerts] = useState(true);
  const [followingAlerts, setFollowingAlerts] = useState(false);
  useEffect(() => { AsyncStorage.getMany([RESULT_ALERT_KEY, FOLLOW_ALERT_KEY]).then((values) => { const result = values[RESULT_ALERT_KEY]; const follow = values[FOLLOW_ALERT_KEY]; if (result !== null && result !== undefined) setResultAlerts(result === '1'); if (follow !== null && follow !== undefined) setFollowingAlerts(follow === '1'); }).catch(() => undefined); }, []);
  const updateResultAlerts = (value: boolean) => { setResultAlerts(value); AsyncStorage.setItem(RESULT_ALERT_KEY, value ? '1' : '0').catch(() => undefined); };
  const updateFollowingAlerts = (value: boolean) => { setFollowingAlerts(value); AsyncStorage.setItem(FOLLOW_ALERT_KEY, value ? '1' : '0').catch(() => undefined); };

  return <Screen><TopBar title="设置" left={<IconButton label="返回" icon={<ArrowLeft size={20} color={colors.text} />} onPress={() => router.back()} />} />
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View><SectionTitle>外观</SectionTitle><View style={styles.themeSelector}><ThemeOption mode="system" current={mode} label="系统" icon={<Monitor size={16} color={mode === 'system' ? colors.text : colors.textMuted} />} onPress={setMode} /><ThemeOption mode="light" current={mode} label="浅色" icon={<Sun size={16} color={mode === 'light' ? colors.text : colors.textMuted} />} onPress={setMode} /><ThemeOption mode="dark" current={mode} label="深色" icon={<Moon size={16} color={mode === 'dark' ? colors.text : colors.textMuted} />} onPress={setMode} /></View></View>
      <View><SectionTitle>通知</SectionTitle><View style={styles.group}><Setting icon={<Bell size={17} color={colors.textMuted} />} label="结果提醒" description="市场临近截止或完成结算时提醒" control={<Switch hitSlop={10} value={resultAlerts} onValueChange={updateResultAlerts} trackColor={{ false: colors.borderStrong, true: colors.text }} thumbColor={resultAlerts ? colors.background : '#FFFFFF'} />} /><Setting icon={<Bell size={17} color={colors.textMuted} />} label="关注动态" description="关注用户创建新预测时提醒" control={<Switch hitSlop={10} value={followingAlerts} onValueChange={updateFollowingAlerts} trackColor={{ false: colors.borderStrong, true: colors.text }} thumbColor={followingAlerts ? colors.background : '#FFFFFF'} />} last /></View></View>
      <View><SectionTitle>通用</SectionTitle><View style={styles.group}><Setting icon={<Languages size={17} color={colors.textMuted} />} label="语言" description="界面显示语言" value="简体中文" last /></View></View>
    </ScrollView>
  </Screen>;
}

function ThemeOption({ mode, current, label, icon, onPress }: { mode: ThemeMode; current: ThemeMode; label: string; icon: React.ReactNode; onPress: (m: ThemeMode) => void }) { const styles = useThemedStyles(createStyles); return <Pressable hitSlop={{ top: 2, bottom: 2 }} onPress={() => onPress(mode)} style={({ pressed }) => [styles.themeOption, current === mode && styles.themeOptionActive, pressed && styles.pressed]}>{icon}<Text style={[styles.themeText, current === mode && styles.themeTextActive]}>{label}</Text></Pressable>; }
function Setting({ icon, label, description, value, control, last = false }: { icon: React.ReactNode; label: string; description: string; value?: string; control?: React.ReactNode; last?: boolean }) { const styles = useThemedStyles(createStyles); return <View style={[styles.row, last && styles.lastRow]}><View style={styles.rowIcon}>{icon}</View><View style={styles.rowCopy}><Text style={styles.label}>{label}</Text><Text style={styles.description}>{description}</Text></View>{control ?? <Text style={styles.value}>{value}</Text>}</View>; }

function createStyles(colors: AppColors) { return StyleSheet.create({
  content: { padding: spacing.lg, gap: 30, paddingBottom: 40 }, themeSelector: { marginTop: 12, padding: 3, borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.surfaceMuted, flexDirection: 'row' }, themeOption: { flex: 1, minHeight: 42, borderRadius: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }, themeOptionActive: { backgroundColor: colors.surface }, themeText: { color: colors.textMuted, fontSize: 12, fontWeight: '700' }, themeTextActive: { color: colors.text }, group: { marginTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }, row: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, lastRow: { borderBottomWidth: 0 }, rowIcon: { width: 28, alignItems: 'center' }, rowCopy: { flex: 1 }, label: { color: colors.text, fontSize: 13, fontWeight: '700' }, description: { color: colors.textMuted, fontSize: 11, marginTop: 4 }, value: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' }, pressed: { opacity: .72 },
}); }
