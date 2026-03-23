import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Platform, RefreshControl
} from 'react-native';
import { Svg, Path, Circle } from 'react-native-svg';
import { getAlertLog, clearAlertLog, onAlertReceived } from '../services/HttpServerService';
import { AlertMessage } from '../services/AlertService';

// ─── Alert Type Config ────────────────────────────────────────────────────────
const ALERT_CONFIG = {
  NEAR_EXIT: {
    color: '#00E676',
    bg: '#0D1F16',
    border: '#00E67633',
    icon: 'exit',
    label: 'Near Exit',
    vibration: '4x pulse',
  },
  MOVE_TO: {
    color: '#2979FF',
    bg: '#0D1325',
    border: '#2979FF33',
    icon: 'move',
    label: 'Move To Zone',
    vibration: '1x pulse',
  },
  TRAPPED: {
    color: '#FF1744',
    bg: '#1F0D0D',
    border: '#FF174433',
    icon: 'sos',
    label: 'SOS Trapped',
    vibration: '20x pulse',
  },
};

// ─── Alert Icon ───────────────────────────────────────────────────────────────
function AlertIcon({ type, color }: { type: string; color: string }) {
  if (type === 'NEAR_EXIT') {
    return (
      <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <Path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"
          stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  }
  if (type === 'MOVE_TO') {
    return (
      <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <Path d="M5 12h14M12 5l7 7-7 7"
          stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  }
  return (
    <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <Path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
        stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M12 9v4M12 17h.01"
        stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  );
}

// ─── Single Log Card ──────────────────────────────────────────────────────────
function LogCard({ alert, index }: { alert: AlertMessage; index: number }) {
  const config = ALERT_CONFIG[alert.type];
  const date = new Date(alert.timestamp);
  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = date.toLocaleDateString([], { day: '2-digit', month: 'short' });

  return (
    <View style={[styles.logCard, { borderColor: config.border, backgroundColor: config.bg }]}>
      <View style={styles.logCardLeft}>
        <View style={[styles.logIconWrap, { backgroundColor: config.color + '22' }]}>
          <AlertIcon type={alert.type} color={config.color} />
        </View>
        <View style={styles.logCardContent}>
          <View style={styles.logCardHeader}>
            <Text style={[styles.logCardType, { color: config.color }]}>{config.label}</Text>
            <View style={[styles.vibrationBadge, { borderColor: config.color + '44' }]}>
              <Text style={[styles.vibrationText, { color: config.color }]}>{config.vibration}</Text>
            </View>
          </View>
          <Text style={styles.logCardMsg} numberOfLines={2}>{alert.message}</Text>
          {alert.zone ? (
            <Text style={styles.logCardZone}>Zone: {alert.zone}</Text>
          ) : null}
        </View>
      </View>
      <View style={styles.logCardTime}>
        <Text style={styles.logTimeStr}>{timeStr}</Text>
        <Text style={styles.logDateStr}>{dateStr}</Text>
      </View>
    </View>
  );
}

// ─── Stats Bar ────────────────────────────────────────────────────────────────
function StatsBar({ logs }: { logs: AlertMessage[] }) {
  const counts = {
    NEAR_EXIT: logs.filter(l => l.type === 'NEAR_EXIT').length,
    MOVE_TO:   logs.filter(l => l.type === 'MOVE_TO').length,
    TRAPPED:   logs.filter(l => l.type === 'TRAPPED').length,
  };

  return (
    <View style={styles.statsBar}>
      {Object.entries(counts).map(([type, count]) => {
        const config = ALERT_CONFIG[type as keyof typeof ALERT_CONFIG];
        return (
          <View key={type} style={styles.statItem}>
            <Text style={[styles.statCount, { color: config.color }]}>{count}</Text>
            <Text style={styles.statLabel}>{config.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function LogScreen() {
  const [logs, setLogs] = useState<AlertMessage[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadLogs();
    onAlertReceived(() => loadLogs());
  }, []);

  function loadLogs() {
    setLogs(getAlertLog());
  }

  function handleClear() {
    clearAlertLog();
    setLogs([]);
  }

  async function handleRefresh() {
    setRefreshing(true);
    loadLogs();
    setTimeout(() => setRefreshing(false), 600);
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#666680"
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>ALERT LOG</Text>
            <Text style={styles.headerSub}>Pull down to refresh</Text>
          </View>
          {logs.length > 0 && (
            <TouchableOpacity style={styles.clearBtn} onPress={handleClear}>
              <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <Path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"
                  stroke="#FF4444" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
              <Text style={styles.clearBtnText}>CLEAR</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Stats */}
        {logs.length > 0 && <StatsBar logs={logs} />}

        {/* Total count */}
        {logs.length > 0 && (
          <View style={styles.totalRow}>
            <Text style={styles.totalText}>{logs.length} alerts recorded</Text>
          </View>
        )}

        {/* Log List */}
        {logs.length > 0 ? (
          logs.map((log, i) => <LogCard key={`${log.timestamp}-${i}`} alert={log} index={i} />)
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconWrap}>
              <Svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                <Path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  stroke="#2E2E45" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                <Path d="M9 12h6M9 16h4" stroke="#2E2E45" strokeWidth="1.5" strokeLinecap="round" />
              </Svg>
            </View>
            <Text style={styles.emptyTitle}>No alerts yet</Text>
            <Text style={styles.emptySub}>Alerts will appear here when{'\n'}received from the server</Text>
            <View style={styles.emptyHint}>
              <Text style={styles.emptyHintText}>Go to Control tab to send a test alert</Text>
            </View>
          </View>
        )}

      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#06060F' },
  scroll: { padding: 20, paddingBottom: 40 },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, marginTop: Platform.OS === 'ios' ? 50 : 20 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', letterSpacing: 3 },
  headerSub: { fontSize: 11, color: '#666680', letterSpacing: 1, marginTop: 2 },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#FF444433', backgroundColor: '#1A0A0A' },
  clearBtnText: { fontSize: 11, fontWeight: '700', color: '#FF4444', letterSpacing: 1 },

  statsBar: { flexDirection: 'row', backgroundColor: '#0D0D1A', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#1E1E35', marginBottom: 12, justifyContent: 'space-around' },
  statItem: { alignItems: 'center', gap: 4 },
  statCount: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 10, color: '#666680', fontWeight: '600', letterSpacing: 0.5 },

  totalRow: { marginBottom: 12 },
  totalText: { fontSize: 11, color: '#444460', letterSpacing: 0.5 },

  logCard: { borderRadius: 12, padding: 14, borderWidth: 1, marginBottom: 10, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  logCardLeft: { flexDirection: 'row', alignItems: 'flex-start', flex: 1, gap: 12 },
  logIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  logCardContent: { flex: 1, gap: 4 },
  logCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  logCardType: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8 },
  vibrationBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20, borderWidth: 1 },
  vibrationText: { fontSize: 10, fontWeight: '600' },
  logCardMsg: { fontSize: 12, color: '#AAAACC', lineHeight: 17 },
  logCardZone: { fontSize: 11, color: '#666680' },
  logCardTime: { alignItems: 'flex-end', gap: 2, flexShrink: 0 },
  logTimeStr: { fontSize: 11, fontWeight: '600', color: '#666680' },
  logDateStr: { fontSize: 10, color: '#444460' },

  emptyState: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyIconWrap: { width: 80, height: 80, borderRadius: 20, backgroundColor: '#0D0D1A', borderWidth: 1, borderColor: '#1E1E35', alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#444460' },
  emptySub: { fontSize: 13, color: '#333350', textAlign: 'center', lineHeight: 20 },
  emptyHint: { marginTop: 8, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, backgroundColor: '#0D0D1A', borderWidth: 1, borderColor: '#1E1E35' },
  emptyHintText: { fontSize: 12, color: '#444460' },
});