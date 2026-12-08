import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

async function run(effect: () => Promise<void>) {
  if (Platform.OS === 'web') return;
  try {
    await effect();
  } catch {
    // Haptics are enhancement-only; never block the product flow.
  }
}

export function hapticSelection() {
  return run(() => Haptics.selectionAsync());
}

export function hapticSuccess() {
  return run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}
