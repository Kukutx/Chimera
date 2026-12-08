import type { AppColors } from '@prediction/design-tokens';
import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';
import { useAppTheme, useThemedStyles } from '../theme';

export function FloatingCreate() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  return <Pressable accessibilityLabel="创建预测" onPress={() => router.push('/create')} style={({ pressed }) => [styles.fab, pressed && styles.pressed]}><Plus size={23} color={colors.background} strokeWidth={2.2} /></Pressable>;
}

function createStyles(colors: AppColors, isDark: boolean) {
  return StyleSheet.create({
    fab: { position: 'absolute', right: 18, bottom: 82, width: 44, height: 44, borderRadius: 22, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', shadowColor: '#000000', shadowOpacity: isDark ? .18 : .08, shadowRadius: 7, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
    pressed: { opacity: .78, transform: [{ scale: .95 }] },
  });
}
