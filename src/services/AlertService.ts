import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform, Vibration } from 'react-native';

// ─── Notification Handler ───────────────────────────────────────────────────
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ─── Alert Types ────────────────────────────────────────────────────────────
export type AlertType = 'NEAR_EXIT' | 'MOVE_TO' | 'TRAPPED';

export interface AlertMessage {
  type: AlertType;
  zone?: string;
  message: string;
  timestamp: number;
}

// ─── Vibration Patterns ─────────────────────────────────────────────────────
const VIBRATION_PATTERNS = {
  NEAR_EXIT: [0, 400, 200, 400, 200, 400, 200, 400],   // 4x pulse
  MOVE_TO:   [0, 600],                                   // 1x long pulse
  TRAPPED:   Array(20).fill([0, 300, 150]).flat(),       // 20x rapid pulse
};

// ─── Notification Colors & Icons ────────────────────────────────────────────
const ALERT_CONFIG = {
  NEAR_EXIT: {
    title: '🟢 EXIT NEARBY — Move Now!',
    color: '#00C853',
    count: 4,
    delay: 1500,
  },
  MOVE_TO: {
    title: '🔵 MOVE TO SAFE ZONE',
    color: '#2979FF',
    count: 1,
    delay: 1000,
  },
  TRAPPED: {
    title: '🔴 SOS — TRAPPED! Help Coming',
    color: '#FF1744',
    count: 20,
    delay: 800,
  },
};

// ─── Request Permissions ────────────────────────────────────────────────────
export async function requestNotificationPermission(): Promise<boolean> {
  if (!Device.isDevice) return true; // emulator me always true

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('mahakay_alerts', {
      name: 'Mahakay Emergency Alerts',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 400, 200, 400],
      lightColor: '#FF1744',
      sound: 'default',
      enableVibrate: true,
      showBadge: true,
    });
  }

  return finalStatus === 'granted';
}

// ─── Fire Single Notification ────────────────────────────────────────────────
async function fireNotification(alert: AlertMessage, index: number) {
  const config = ALERT_CONFIG[alert.type];

  await Notifications.scheduleNotificationAsync({
    content: {
      title: config.title,
      body: alert.message,
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.MAX,
      color: config.color,
      badge: index + 1,
      data: { type: alert.type, zone: alert.zone },
    },
    trigger: null, // immediate
  });
}

// ─── Clear All Notifications ─────────────────────────────────────────────────
export async function clearAllNotifications() {
  await Notifications.dismissAllNotificationsAsync();
  await Notifications.setBadgeCountAsync(0);
  Vibration.cancel();
}

// ─── Main Alert Trigger ──────────────────────────────────────────────────────
export async function triggerAlert(alert: AlertMessage): Promise<void> {
  const config = ALERT_CONFIG[alert.type];

  // Clear previous
  await clearAllNotifications();

  // Vibrate
  Vibration.vibrate(VIBRATION_PATTERNS[alert.type], alert.type === 'TRAPPED');

  // Fire notifications with delay loop
  for (let i = 0; i < config.count; i++) {
    await new Promise(resolve => setTimeout(resolve, i === 0 ? 0 : config.delay));
    await fireNotification(alert, i);

    // Clear between notifications for loop effect
    if (i < config.count - 1) {
      await new Promise(resolve => setTimeout(resolve, config.delay * 0.6));
      await Notifications.dismissAllNotificationsAsync();
    }
  }
}

// ─── Parse Incoming HTTP Message ─────────────────────────────────────────────
export function parseHttpMessage(body: string): AlertMessage | null {
  try {
    const data = JSON.parse(body);

    if (!data.type) return null;

    const type = data.type.toUpperCase() as AlertType;

    if (!['NEAR_EXIT', 'MOVE_TO', 'TRAPPED'].includes(type)) return null;

    const messages = {
      NEAR_EXIT: `Exit is nearby! Move towards the green exit sign. Stay calm.`,
      MOVE_TO:   `Move towards Zone ${data.zone || 'B'}. Follow the arrows.`,
      TRAPPED:   `You are trapped! Stay in place. Rescue team is on the way.`,
    };

    return {
      type,
      zone: data.zone || '',
      message: data.message || messages[type],
      timestamp: Date.now(),
    };
  } catch {
    return null;
  }
}