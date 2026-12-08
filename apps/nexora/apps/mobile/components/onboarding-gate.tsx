import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppColors } from '@prediction/design-tokens';
import { useEffect, useState, type PropsWithChildren } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { BarChart3, CheckCircle2, Trophy } from 'lucide-react-native';
import { useAppTheme, useThemedStyles } from '../theme';
import { BrandMark, Button } from './ui';

const STORAGE_KEY = 'nexora.onboarding-seen-v1';
const steps = [
  { title: '预测未来，不是投票', body: '市场概率代表大家当前对事件发生可能性的判断。你的每次预测都会留下公开记录。', icon: BarChart3 },
  { title: '用积分表达置信度', body: '支持 YES 或 NO，并决定投入多少积分。积分只用于站内预测和排行榜，不可提现。', icon: CheckCircle2 },
  { title: '建立长期预测身份', body: '市场结算后，你的准确率、擅长领域和历史判断会持续积累。', icon: Trophy },
] as const;

export function OnboardingGate({ children }: PropsWithChildren) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((value) => { setVisible(value !== '1'); setReady(true); }).catch(() => setReady(true));
  }, []);
  const finish = () => { setVisible(false); AsyncStorage.setItem(STORAGE_KEY, '1').catch(() => undefined); };
  const item = steps[step];
  const I = item.icon;

  return <>{children}{ready ? <Modal visible={visible} animationType="fade"><View style={styles.screen}><View style={styles.brand}><BrandMark size={34} /><Text style={styles.brandName}>NEXORA</Text></View><View style={styles.hero}><View style={styles.icon}><I size={34} color={colors.text} strokeWidth={1.7} /></View><Text style={styles.title}>{item.title}</Text><Text style={styles.body}>{item.body}</Text></View><View style={styles.footer}><View style={styles.dots}>{steps.map((_, index) => <View key={index} style={[styles.dot, index === step && styles.dotActive]} />)}</View><Button label={step === steps.length - 1 ? '开始预测 · 获得 10,000 P' : '继续'} onPress={() => step === steps.length - 1 ? finish() : setStep((value) => value + 1)} /><Pressable onPress={finish} style={styles.skip}><Text style={styles.skipText}>跳过介绍</Text></Pressable></View></View></Modal> : null}</>;
}

function createStyles(colors: AppColors) { return StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 24, paddingTop: 56, paddingBottom: 30 }, brand: { flexDirection: 'row', alignItems: 'center', gap: 10 }, brandName: { color: colors.text, fontSize: 18, fontWeight: '900', letterSpacing: .7 }, hero: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 40 }, icon: { width: 76, height: 76, borderRadius: 24, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center', marginBottom: 24 }, title: { color: colors.text, fontSize: 26, lineHeight: 34, fontWeight: '900', textAlign: 'center' }, body: { color: colors.textSecondary, fontSize: 14, lineHeight: 22, textAlign: 'center', maxWidth: 330, marginTop: 12 }, footer: { gap: 12 }, dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginBottom: 8 }, dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.borderStrong }, dotActive: { width: 20, backgroundColor: colors.text }, skip: { minHeight: 36, alignItems: 'center', justifyContent: 'center' }, skipText: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
}); }
