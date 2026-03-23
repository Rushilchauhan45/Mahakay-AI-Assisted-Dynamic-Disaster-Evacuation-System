import React, { useEffect } from 'react';
import { AppRegistry, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import AppNavigator from './src/navigation/AppNavigator';
import { requestNotificationPermission } from './src/services/AlertService';
import { startServer } from './src/services/HttpServerService';

// ─── Notification Handler — foreground mein bhi show karo ─────────────────────
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ─── Background Task — server ko alive rakhega ────────────────────────────────
const BACKGROUND_TASK = 'mahakay-background-server';

TaskManager.defineTask(BACKGROUND_TASK, async () => {
  try {
    startServer();
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

async function registerBackgroundTask() {
  try {
    await BackgroundFetch.registerTaskAsync(BACKGROUND_TASK, {
      minimumInterval: 15,       // har 15 second mein check
      stopOnTerminate: false,    // app close hone pe bhi chale
      startOnBoot: true,         // phone restart pe bhi start ho
    });
  } catch (e) {
    console.log('[Mahakay] Background task registration failed:', e);
  }
}

// ─── Root App ─────────────────────────────────────────────────────────────────
export default function App() {
  useEffect(() => {
    async function init() {
      // 1. Notification permission maango
      await requestNotificationPermission();

      // 2. TCP Server start karo
      startServer();

      // 3. Background task register karo
      await registerBackgroundTask();
    }
    init();
  }, []);

  return <AppNavigator />;
}