import { Tabs } from 'expo-router';
import { TrendingUp, UserRound } from 'lucide-react-native';
import { useAppTheme } from '../../theme';

export default function TabLayout() {
  const { colors } = useAppTheme();
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: colors.text,
    tabBarInactiveTintColor: colors.textMuted,
    tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1, height: 63, paddingTop: 6, paddingBottom: 8, elevation: 0, shadowOpacity: 0 },
    tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
  }}>
    <Tabs.Screen name="index" options={{ title: '预测', tabBarIcon: ({ color }) => <TrendingUp color={color} size={20} strokeWidth={2} /> }} />
    <Tabs.Screen name="me" options={{ title: '我的', tabBarIcon: ({ color }) => <UserRound color={color} size={20} strokeWidth={2} /> }} />
  </Tabs>;
}
