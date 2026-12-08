import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { OnboardingGate } from '../components/onboarding-gate';
import { AppThemeProvider, useAppTheme } from '../theme';

export default function RootLayout() {
  return <AppThemeProvider><RootNavigator /></AppThemeProvider>;
}

function RootNavigator() {
  const { colors, isDark } = useAppTheme();
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: 1 } } }));
  return <QueryClientProvider client={queryClient}>
    <OnboardingGate>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background }, headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="explore" />
        <Stack.Screen name="market/[id]" />
        <Stack.Screen name="user/[id]" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="create" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack>
    </OnboardingGate>
  </QueryClientProvider>;
}
