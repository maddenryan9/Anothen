import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Light haptic feedback. Silently does nothing where unsupported (web).
export function tap() {
  if (Platform.OS === 'web') return;
  Haptics.selectionAsync().catch(() => {});
}
export function success() {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
