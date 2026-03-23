import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Animated, StatusBar, Platform
} from 'react-native';
import { Svg, Circle, Path, Rect, G } from 'react-native-svg';
import {
  startServer, stopServer, isServerRunning,
  getPhoneIP, triggerManualAlert, onAlertReceived, onServerStatus
} from '../services/HttpServerService';
import { requestNotificationPermission, clearAllNotifications } from '../services/AlertService';
import { AlertMessage } from '../services/AlertService';

function PulseRing({ color, active }: { color: string; active: boolean }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) { anim.setValue(0); return; }
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 400, useNativeDriver: true }),
      ])
    ).start();
  }, [active]);
  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] });
  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] });
  return (
    <Animated.View style={[styles.pulseRing, { borderColor: color, transform: [{ scale }], opacity }]} />
  );
}

function AlertButton({ label, sublabel, color, bgColor, icon, onPress, loading }: {
  label: string; sublabel: string; color: string; bgColor: string;
  icon: React.ReactNode; onPress: () => void; loading: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  function handlePress() {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.95, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 120, useNativeDriver: true }),
    ]).start();
    onPress();
  }
  return (
    <Animated.View style={{ transform: [{ scale }], flex: 1 }}>
      <TouchableOpacity
        style={[styles.alertBtn, { backgroundColor: bgColor, borderColor: color }]}
        onPress={handlePress} activeOpacity={0.85}
      >
        <View style={[styles.alertIconWrap, { backgroundColor: color + '22' }]}>{icon}</View>
        <Text style={[styles.alertBtnLabel, { color }]}>{label}</Text>
        <Text style={styles.alertBtnSub}>{sublabel}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function DashboardScreen() {
  const [serverOn, setServerOn] = useState(false);
  const [phoneIP, setPhoneIP] = useState('Loading...');
  const [lastAlert, setLastAlert] = useState<AlertMessage | null>(null);
  const [loading, setLoading] = useState(false);
  const [permGranted, setPermGranted] = useState(false);
  const statusAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    init();
    onServerStatus(setServerOn);
    onAlertReceived((alert) => setLastAlert(alert));
  }, []);

  useEffect(() => {
    Animated.timing(statusAnim, { toValue: serverOn ? 1 : 0, duration: 400, useNativeDriver: false }).start();
  }, [serverOn]);

  async function init() {
    const granted = await requestNotificationPermission();
    setPermGranted(granted);
    const ip = await getPhoneIP();
    setPhoneIP(ip);
  }

  function toggleServer() {
    if (serverOn) { stopServer(); } else { startServer((alert) => setLastAlert(alert)); }
  }

  async function handleAlert(type: 'NEAR_EXIT' | 'MOVE_TO' | 'TRAPPED') {
    setLoading(true);
    await triggerManualAlert(type, 'B');
    setLoading(false);
  }

  const statusColor = statusAnim.interpolate({ inputRange: [0, 1], outputRange: ['#FF4444', '#00E676'] });

  const alertColors = {
    NEAR_EXIT: { color: '#00E676', bg: '#0D1F16', label: 'Near Exit', sub: '4x vibration' },
    MOVE_TO:   { color: '#2979FF', bg: '#0D1325', label: 'Move To Zone', sub: '1x vibration' },
    TRAPPED:   { color: '#FF1744', bg: '#1F0D0D', label: 'SOS Trapped', sub: '20x vibration' },
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#06060F" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>MAHAKAY</Text>
            <Text style={styles.headerSub}>Emergency Evacuation System</Text>
          </View>
          <View style={styles.headerBadge}>
            <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <Path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
                stroke="#FF4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardRow}>
            <View style={styles.serverStatusLeft}>
              <View style={{ position: 'relative', width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                <PulseRing color={serverOn ? '#00E676' : '#FF4444'} active={serverOn} />
                <Animated.View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              </View>
              <View style={{ marginLeft: 14 }}>
                <Text style={styles.serverTitle}>HTTP Server</Text>
                <Animated.Text style={[styles.serverStatus, { color: statusColor }]}>
                  {serverOn ? 'ACTIVE — Listening' : 'OFFLINE'}
                </Animated.Text>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.toggleBtn, { borderColor: serverOn ? '#00E676' : '#FF4444' }]}
              onPress={toggleServer}
            >
              <Text style={[styles.toggleBtnText, { color: serverOn ? '#00E676' : '#FF4444' }]}>
                {serverOn ? 'STOP' : 'START'}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.divider} />
          <View style={styles.ipRow}>
            <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <Circle cx="12" cy="12" r="10" stroke="#666680" strokeWidth="1.5" />
              <Path d="M12 8v4l3 3" stroke="#666680" strokeWidth="1.5" strokeLinecap="round" />
            </Svg>
            <Text style={styles.ipLabel}>Phone IP (Port 8080)</Text>
            <Text style={styles.ipValue}>{phoneIP}:8080</Text>
          </View>
          <View style={styles.ipRow}>
            <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
                stroke={permGranted ? '#00E676' : '#FF4444'} strokeWidth="1.5" strokeLinecap="round" />
            </Svg>
            <Text style={styles.ipLabel}>Notification Permission</Text>
            <Text style={[styles.ipValue, { color: permGranted ? '#00E676' : '#FF4444' }]}>
              {permGranted ? 'GRANTED' : 'DENIED'}
            </Text>
          </View>
        </View>

        {lastAlert && (
          <View style={[styles.lastAlertBanner, { borderColor: alertColors[lastAlert.type].color, backgroundColor: alertColors[lastAlert.type].bg }]}>
            <Text style={[styles.lastAlertType, { color: alertColors[lastAlert.type].color }]}>
              {lastAlert.type.replace('_', ' ')}
            </Text>
            <Text style={styles.lastAlertMsg}>{lastAlert.message}</Text>
            <Text style={styles.lastAlertTime}>{new Date(lastAlert.timestamp).toLocaleTimeString()}</Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>TRIGGER TEST ALERT</Text>
        <View style={styles.alertBtnRow}>
          <AlertButton label={alertColors.NEAR_EXIT.label} sublabel={alertColors.NEAR_EXIT.sub}
            color={alertColors.NEAR_EXIT.color} bgColor={alertColors.NEAR_EXIT.bg} loading={loading}
            onPress={() => handleAlert('NEAR_EXIT')}
            icon={<Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <Path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="#00E676" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>} />
          <AlertButton label={alertColors.MOVE_TO.label} sublabel={alertColors.MOVE_TO.sub}
            color={alertColors.MOVE_TO.color} bgColor={alertColors.MOVE_TO.bg} loading={loading}
            onPress={() => handleAlert('MOVE_TO')}
            icon={<Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <Path d="M5 12h14M12 5l7 7-7 7" stroke="#2979FF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>} />
          <AlertButton label={alertColors.TRAPPED.label} sublabel={alertColors.TRAPPED.sub}
            color={alertColors.TRAPPED.color} bgColor={alertColors.TRAPPED.bg} loading={loading}
            onPress={() => handleAlert('TRAPPED')}
            icon={<Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <Path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="#FF1744" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <Path d="M12 9v4M12 17h.01" stroke="#FF1744" strokeWidth="1.8" strokeLinecap="round" />
            </Svg>} />
        </View>

        <TouchableOpacity style={styles.clearBtn} onPress={clearAllNotifications}>
          <Text style={styles.clearBtnText}>CLEAR ALL NOTIFICATIONS</Text>
        </TouchableOpacity>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>HOW TO TEST</Text>
          <Text style={styles.infoText}>1. START the server above</Text>
          <Text style={styles.infoText}>2. Share IP with Python edge server</Text>
          <Text style={styles.infoText}>3. Or tap any button above to test manually</Text>
          <Text style={styles.infoText}>4. Band mirrors notification via Bluetooth</Text>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#06060F' },
  scroll: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, marginTop: Platform.OS === 'ios' ? 50 : 20 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: '#FFFFFF', letterSpacing: 3 },
  headerSub: { fontSize: 11, color: '#666680', letterSpacing: 1, marginTop: 2 },
  headerBadge: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#1A0A0A', borderWidth: 1, borderColor: '#FF444433', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#0D0D1A', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#1E1E35', marginBottom: 16 },
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  serverStatusLeft: { flexDirection: 'row', alignItems: 'center' },
  pulseRing: { position: 'absolute', width: 48, height: 48, borderRadius: 24, borderWidth: 2 },
  statusDot: { width: 14, height: 14, borderRadius: 7 },
  serverTitle: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  serverStatus: { fontSize: 12, fontWeight: '600', marginTop: 2, letterSpacing: 0.5 },
  toggleBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5 },
  toggleBtnText: { fontSize: 13, fontWeight: '700', letterSpacing: 1 },
  divider: { height: 1, backgroundColor: '#1E1E35', marginVertical: 14 },
  ipRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  ipLabel: { fontSize: 12, color: '#666680', flex: 1 },
  ipValue: { fontSize: 12, fontWeight: '600', color: '#AAAACC' },
  lastAlertBanner: { borderRadius: 12, padding: 14, borderWidth: 1, marginBottom: 16 },
  lastAlertType: { fontSize: 12, fontWeight: '700', letterSpacing: 1.5, marginBottom: 4 },
  lastAlertMsg: { fontSize: 13, color: '#CCCCDD', lineHeight: 18 },
  lastAlertTime: { fontSize: 11, color: '#666680', marginTop: 6 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: '#666680', letterSpacing: 1.5, marginBottom: 12 },
  alertBtnRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  alertBtn: { borderRadius: 14, padding: 14, borderWidth: 1, alignItems: 'center', gap: 8 },
  alertIconWrap: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  alertBtnLabel: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  alertBtnSub: { fontSize: 10, color: '#666680', textAlign: 'center' },
  clearBtn: { backgroundColor: '#1A1A2A', borderRadius: 12, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: '#2E2E45', marginBottom: 16 },
  clearBtnText: { fontSize: 12, fontWeight: '700', color: '#666680', letterSpacing: 1 },
  infoCard: { backgroundColor: '#0D0D1A', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#1E1E35' },
  infoTitle: { fontSize: 11, fontWeight: '700', color: '#444460', letterSpacing: 1.5, marginBottom: 10 },
  infoText: { fontSize: 12, color: '#555570', lineHeight: 22 },
});