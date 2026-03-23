import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Platform, Animated, Linking, Alert
} from 'react-native';
import { Svg, Path, Circle, Rect, G } from 'react-native-svg';
import * as Notifications from 'expo-notifications';

// ─── Step Card ────────────────────────────────────────────────────────────────
function SetupStep({
  number, title, subtitle, done, color, onPress, buttonLabel, children
}: {
  number: string; title: string; subtitle: string;
  done: boolean; color: string; onPress?: () => void;
  buttonLabel?: string; children?: React.ReactNode;
}) {
  return (
    <View style={[styles.stepCard, { borderColor: done ? color + '66' : '#1E1E35' }]}>
      <View style={styles.stepHeader}>
        <View style={[styles.stepNum, { backgroundColor: done ? color : '#1E1E35', borderColor: done ? color : '#2E2E45' }]}>
          {done ? (
            <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <Path d="M20 6L9 17l-5-5" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          ) : (
            <Text style={styles.stepNumText}>{number}</Text>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.stepTitle, { color: done ? color : '#FFFFFF' }]}>{title}</Text>
          <Text style={styles.stepSub}>{subtitle}</Text>
        </View>
        {done && (
          <View style={[styles.doneBadge, { borderColor: color + '44', backgroundColor: color + '11' }]}>
            <Text style={[styles.doneText, { color }]}>DONE</Text>
          </View>
        )}
      </View>
      {children}
      {onPress && !done && (
        <TouchableOpacity
          style={[styles.stepBtn, { borderColor: color, backgroundColor: color + '11' }]}
          onPress={onPress}
        >
          <Text style={[styles.stepBtnText, { color }]}>{buttonLabel || 'Open Settings'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Band Card ────────────────────────────────────────────────────────────────
function BandCard({ name, app, color }: { name: string; app: string; color: string }) {
  return (
    <View style={[styles.bandCard, { borderColor: color + '33' }]}>
      <View style={[styles.bandDot, { backgroundColor: color }]} />
      <View>
        <Text style={styles.bandName}>{name}</Text>
        <Text style={styles.bandApp}>{app}</Text>
      </View>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function BandSetupScreen() {
  const [notifPerm, setNotifPerm] = useState(false);
  const [btEnabled, setBtEnabled] = useState(false);
  const [companionDone, setCompanionDone] = useState(false);
  const [notifAccessDone, setNotifAccessDone] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    checkPermissions();
    startPulse();
  }, []);

  function startPulse() {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }

  async function checkPermissions() {
    const { status } = await Notifications.getPermissionsAsync();
    setNotifPerm(status === 'granted');
  }

  async function requestNotifPermission() {
    const { status } = await Notifications.requestPermissionsAsync();
    setNotifPerm(status === 'granted');
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please enable notifications in Settings to receive emergency alerts.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]
      );
    }
  }

  function openBluetooth() {
    if (Platform.OS === 'android') {
      Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS');
    } else {
      Linking.openURL('App-Prefs:Bluetooth');
    }
    setBtEnabled(true);
  }

  function openNotificationAccess() {
    if (Platform.OS === 'android') {
      Linking.sendIntent('android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS');
    } else {
      Linking.openSettings();
    }
    setNotifAccessDone(true);
  }

  function openCompanionApp() {
    Alert.alert(
      'Open Companion App',
      'Open your band companion app (Mi Fitness / Noise / boAt / Samsung Health) and make sure:\n\n1. Band is connected via Bluetooth\n2. Notifications are synced ON\n3. App notifications are allowed',
      [{ text: 'Got it', onPress: () => setCompanionDone(true) }]
    );
  }

  const allDone = notifPerm && btEnabled && companionDone && notifAccessDone;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>BAND SETUP</Text>
          <Text style={styles.headerSub}>Connect your smart band once — works forever</Text>
        </View>

        {/* Status Circle */}
        <View style={styles.statusWrap}>
          <Animated.View style={[styles.statusOuter, {
            borderColor: allDone ? '#00E676' : '#2979FF',
            transform: [{ scale: pulseAnim }]
          }]}>
            <View style={[styles.statusInner, { backgroundColor: allDone ? '#00E67622' : '#2979FF22' }]}>
              <Svg width="36" height="36" viewBox="0 0 24 24" fill="none">
                {allDone ? (
                  <Path d="M20 6L9 17l-5-5" stroke="#00E676" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <Path d="M6.5 6.5l11 11M17.5 6.5l-11 11M12 2a10 10 0 100 20A10 10 0 0012 2z"
                    stroke="#2979FF" strokeWidth="1.8" strokeLinecap="round" />
                )}
              </Svg>
            </View>
          </Animated.View>
          <Text style={[styles.statusLabel, { color: allDone ? '#00E676' : '#2979FF' }]}>
            {allDone ? 'Band Ready — Notifications will mirror automatically' : 'Complete setup below'}
          </Text>
        </View>

        {/* How it works */}
        <View style={styles.howCard}>
          <Text style={styles.howTitle}>HOW BAND VIBRATION WORKS</Text>
          <Text style={styles.howText}>
            Koi extra hardware ya SDK nahi chahiye. Jab phone pe emergency notification aata hai, Android apne aap connected band pe mirror karta hai via Bluetooth. Band vibrate karta hai — bilkul phone jaisa.
          </Text>
        </View>

        {/* Step 1 — Notification Permission */}
        <SetupStep
          number="1"
          title="Notification Permission"
          subtitle="App ko phone notifications bhejne ki permission do"
          done={notifPerm}
          color="#00E676"
          onPress={requestNotifPermission}
          buttonLabel="GRANT PERMISSION"
        />

        {/* Step 2 — Bluetooth */}
        <SetupStep
          number="2"
          title="Bluetooth ON Karo"
          subtitle="Band ko phone se connect karne ke liye"
          done={btEnabled}
          color="#2979FF"
          onPress={openBluetooth}
          buttonLabel="OPEN BLUETOOTH SETTINGS"
        />

        {/* Step 3 — Companion App */}
        <SetupStep
          number="3"
          title="Companion App Setup"
          subtitle="Band ka app open karo aur notifications sync on karo"
          done={companionDone}
          color="#FF9800"
          onPress={openCompanionApp}
          buttonLabel="OPEN COMPANION APP GUIDE"
        >
          <View style={styles.bandsGrid}>
            <BandCard name="Mi Band / Xiaomi" app="Mi Fitness" color="#FF6B00" />
            <BandCard name="Noise / boAt" app="NoiseFit / boAt Crest" color="#00B4FF" />
            <BandCard name="Samsung Band" app="Samsung Health" color="#1428A0" />
            <BandCard name="Amazfit" app="Zepp App" color="#00C853" />
            <BandCard name="OnePlus Band" app="OnePlus Health" color="#EB0028" />
            <BandCard name="Fitbit" app="Fitbit App" color="#00B0B9" />
          </View>
        </SetupStep>

        {/* Step 4 — Notification Access */}
        <SetupStep
          number="4"
          title="Notification Access"
          subtitle="Android ko allow karo ki app notifications band pe bheje"
          done={notifAccessDone}
          color="#FF1744"
          onPress={openNotificationAccess}
          buttonLabel="OPEN NOTIFICATION ACCESS"
        >
          <View style={styles.infoBox}>
            <Text style={styles.infoBoxText}>
              Settings → Notifications → Notification Access → Mahakay → Allow
            </Text>
          </View>
        </SetupStep>

        {/* Test Button */}
        {allDone && (
          <View style={styles.successCard}>
            <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <Path d="M20 6L9 17l-5-5" stroke="#00E676" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <View style={{ flex: 1 }}>
              <Text style={styles.successTitle}>Setup Complete!</Text>
              <Text style={styles.successSub}>
                Go to Control tab and send a test alert — your band will vibrate!
              </Text>
            </View>
          </View>
        )}

        {/* ESP32 Endpoint Info */}
        <View style={styles.endpointCard}>
          <Text style={styles.endpointTitle}>ESP32 ENDPOINT</Text>
          <View style={styles.endpointRow}>
            <Text style={styles.endpointMethod}>POST</Text>
            <Text style={styles.endpointUrl}>http://PHONE_IP:8080/alert</Text>
          </View>
          <Text style={styles.endpointLabel}>Request Body:</Text>
          <View style={styles.codeBlock}>
            <Text style={styles.codeText}>{`{ "type": "NEAR_EXIT" }`}</Text>
            <Text style={styles.codeText}>{`{ "type": "MOVE_TO", "zone": "B" }`}</Text>
            <Text style={styles.codeText}>{`{ "type": "TRAPPED" }`}</Text>
          </View>
          <Text style={styles.endpointNote}>
            Phone ka IP — Control tab mein dikh raha hoga
          </Text>
        </View>

      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#06060F' },
  scroll: { padding: 20, paddingBottom: 40 },

  header: { marginBottom: 24, marginTop: Platform.OS === 'ios' ? 50 : 20 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', letterSpacing: 3 },
  headerSub: { fontSize: 11, color: '#666680', letterSpacing: 1, marginTop: 2 },

  statusWrap: { alignItems: 'center', marginBottom: 24, gap: 12 },
  statusOuter: { width: 90, height: 90, borderRadius: 45, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  statusInner: { width: 70, height: 70, borderRadius: 35, alignItems: 'center', justifyContent: 'center' },
  statusLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center', paddingHorizontal: 20 },

  howCard: { backgroundColor: '#0D0D1A', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#1E1E35', marginBottom: 16 },
  howTitle: { fontSize: 10, fontWeight: '700', color: '#444460', letterSpacing: 1.5, marginBottom: 8 },
  howText: { fontSize: 12, color: '#666680', lineHeight: 20 },

  stepCard: { backgroundColor: '#0D0D1A', borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 12 },
  stepHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  stepNum: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  stepTitle: { fontSize: 14, fontWeight: '700' },
  stepSub: { fontSize: 11, color: '#666680', marginTop: 2 },
  doneBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  doneText: { fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  stepBtn: { borderRadius: 10, padding: 12, borderWidth: 1, alignItems: 'center', marginTop: 4 },
  stepBtnText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },

  bandsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  bandCard: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, borderWidth: 1, backgroundColor: '#06060F' },
  bandDot: { width: 8, height: 8, borderRadius: 4 },
  bandName: { fontSize: 11, fontWeight: '600', color: '#AAAACC' },
  bandApp: { fontSize: 10, color: '#666680' },

  infoBox: { backgroundColor: '#1A1A2A', borderRadius: 8, padding: 10, marginBottom: 12 },
  infoBoxText: { fontSize: 11, color: '#666680', lineHeight: 18 },

  successCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#0D1F16', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#00E67633', marginBottom: 16 },
  successTitle: { fontSize: 14, fontWeight: '700', color: '#00E676' },
  successSub: { fontSize: 12, color: '#1D9E75', marginTop: 2 },

  endpointCard: { backgroundColor: '#0D0D1A', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#2979FF33' },
  endpointTitle: { fontSize: 10, fontWeight: '700', color: '#2979FF', letterSpacing: 1.5, marginBottom: 12 },
  endpointRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  endpointMethod: { backgroundColor: '#0D2040', color: '#2979FF', fontSize: 11, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: '#2979FF44' },
  endpointUrl: { fontSize: 12, fontFamily: 'monospace', color: '#AAAACC' },
  endpointLabel: { fontSize: 11, color: '#444460', marginBottom: 8 },
  codeBlock: { backgroundColor: '#06060F', borderRadius: 8, padding: 12, gap: 6, marginBottom: 10 },
  codeText: { fontSize: 12, fontFamily: 'monospace', color: '#00E676' },
  endpointNote: { fontSize: 11, color: '#444460' },
});