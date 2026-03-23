import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Animated, Platform, Dimensions
} from 'react-native';
import { Svg, Rect, Path, Circle, Text as SvgText, Line, G } from 'react-native-svg';
import { onAlertReceived } from '../services/HttpServerService';
import { AlertMessage } from '../services/AlertService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MAP_WIDTH = SCREEN_WIDTH - 40;
const MAP_HEIGHT = MAP_WIDTH * 0.75;

// ─── Building Zones ───────────────────────────────────────────────────────────
const ZONES = [
  { id: 'A', label: 'Zone A', x: 0.05, y: 0.05, w: 0.25, h: 0.35, color: '#1E2A3A', border: '#2979FF' },
  { id: 'B', label: 'Zone B', x: 0.35, y: 0.05, w: 0.3,  h: 0.35, color: '#1E2A3A', border: '#2979FF' },
  { id: 'C', label: 'Zone C', x: 0.70, y: 0.05, w: 0.25, h: 0.35, color: '#1E2A3A', border: '#2979FF' },
  { id: 'D', label: 'Zone D', x: 0.05, y: 0.55, w: 0.25, h: 0.35, color: '#1E2A3A', border: '#2979FF' },
  { id: 'E', label: 'Zone E', x: 0.35, y: 0.55, w: 0.3,  h: 0.35, color: '#1E2A3A', border: '#2979FF' },
  { id: 'F', label: 'Zone F', x: 0.70, y: 0.55, w: 0.25, h: 0.35, color: '#1E2A3A', border: '#2979FF' },
];

// ─── Exit Points ──────────────────────────────────────────────────────────────
const EXITS = [
  { id: 'EXIT1', x: 0.5,  y: 0.0,  label: 'EXIT 1' },
  { id: 'EXIT2', x: 0.0,  y: 0.5,  label: 'EXIT 2' },
  { id: 'EXIT3', x: 1.0,  y: 0.5,  label: 'EXIT 3' },
  { id: 'EXIT4', x: 0.5,  y: 1.0,  label: 'EXIT 4' },
];

// ─── Evacuation Routes per alert type ────────────────────────────────────────
const ROUTES = {
  NEAR_EXIT: {
    path: 'M 50% 50% L 50% 5%',
    points: [
      { x: 0.5, y: 0.5 },
      { x: 0.5, y: 0.4 },
      { x: 0.5, y: 0.05 },
    ],
    exitId: 'EXIT1',
    color: '#00E676',
    label: 'Route to EXIT 1',
  },
  MOVE_TO: {
    points: [
      { x: 0.5, y: 0.5 },
      { x: 0.3, y: 0.5 },
      { x: 0.1, y: 0.5 },
      { x: 0.0, y: 0.5 },
    ],
    exitId: 'EXIT2',
    color: '#2979FF',
    label: 'Route to Zone B → EXIT 2',
  },
  TRAPPED: {
    points: [{ x: 0.5, y: 0.5 }],
    exitId: null,
    color: '#FF1744',
    label: 'Stay in place — Help Coming',
  },
};

// ─── Animated Route Path ──────────────────────────────────────────────────────
function RouteArrow({
  points, color, mapW, mapH,
}: {
  points: { x: number; y: number }[];
  color: string;
  mapW: number;
  mapH: number;
}) {
  const dashAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(dashAnim, { toValue: 1, duration: 1000, useNativeDriver: true })
    ).start();
  }, []);

  if (points.length < 2) return null;

  const pathD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x * mapW} ${p.y * mapH}`)
    .join(' ');

  return (
    <G>
      {/* Base path */}
      <Path
        d={pathD}
        stroke={color}
        strokeWidth="3"
        strokeOpacity="0.3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Animated dashed path */}
      <Path
        d={pathD}
        stroke={color}
        strokeWidth="3"
        strokeDasharray="10 6"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Arrow at end */}
      {points.length >= 2 && (() => {
        const last = points[points.length - 1];
        const prev = points[points.length - 2];
        const angle = Math.atan2(
          (last.y - prev.y) * mapH,
          (last.x - prev.x) * mapW
        ) * (180 / Math.PI);
        return (
          <G
            x={last.x * mapW}
            y={last.y * mapH}
            rotation={angle}
            origin={`${last.x * mapW},${last.y * mapH}`}
          >
            <Path
              d={`M -8 -5 L 0 0 L -8 5`}
              stroke={color}
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
        );
      })()}
    </G>
  );
}

// ─── Person Marker ────────────────────────────────────────────────────────────
function PersonMarker({ x, y, mapW, mapH, alertType }: {
  x: number; y: number; mapW: number; mapH: number;
  alertType: string | null;
}) {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.3, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const color = alertType === 'TRAPPED' ? '#FF1744'
    : alertType === 'NEAR_EXIT' ? '#00E676'
    : alertType === 'MOVE_TO' ? '#2979FF'
    : '#FFFFFF';

  return (
    <G x={x * mapW} y={y * mapH}>
      <Circle r="14" fill={color + '22'} />
      <Circle r="8" fill={color} />
      <Circle r="3" fill="#FFFFFF" />
    </G>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function MapScreen() {
  const [activeAlert, setActiveAlert] = useState<AlertMessage | null>(null);
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const bannerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    onAlertReceived((alert) => {
      setActiveAlert(alert);
      if (alert.zone) setSelectedZone(alert.zone);
      Animated.sequence([
        Animated.timing(bannerAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start();
    });
  }, []);

  const route = activeAlert ? ROUTES[activeAlert.type] : null;

  const alertColors: Record<string, string> = {
    NEAR_EXIT: '#00E676',
    MOVE_TO: '#2979FF',
    TRAPPED: '#FF1744',
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>FLOOR MAP</Text>
          <Text style={styles.headerSub}>Building — Ground Floor</Text>
        </View>

        {/* Alert Banner */}
        {activeAlert && (
          <Animated.View style={[
            styles.alertBanner,
            {
              borderColor: alertColors[activeAlert.type],
              backgroundColor: alertColors[activeAlert.type] + '18',
              opacity: bannerAnim,
            }
          ]}>
            <View style={[styles.alertDot, { backgroundColor: alertColors[activeAlert.type] }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.alertBannerType, { color: alertColors[activeAlert.type] }]}>
                {activeAlert.type.replace('_', ' ')}
              </Text>
              <Text style={styles.alertBannerMsg}>{route?.label}</Text>
            </View>
          </Animated.View>
        )}

        {/* Map SVG */}
        <View style={styles.mapContainer}>
          <Svg width={MAP_WIDTH} height={MAP_HEIGHT} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}>

            {/* Background */}
            <Rect x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT} fill="#0D0D1A" rx="12" />

            {/* Grid lines */}
            {[0.33, 0.66].map((v, i) => (
              <G key={i}>
                <Line x1={v * MAP_WIDTH} y1="0" x2={v * MAP_WIDTH} y2={MAP_HEIGHT}
                  stroke="#1E1E35" strokeWidth="1" />
                <Line x1="0" y1={v * MAP_HEIGHT} x2={MAP_WIDTH} y2={v * MAP_HEIGHT}
                  stroke="#1E1E35" strokeWidth="1" />
              </G>
            ))}

            {/* Zones */}
            {ZONES.map(zone => {
              const isActive = selectedZone === zone.id;
              const isHazard = activeAlert?.type === 'TRAPPED' && zone.id === 'E';
              return (
                <G key={zone.id}>
                  <Rect
                    x={zone.x * MAP_WIDTH + 4}
                    y={zone.y * MAP_HEIGHT + 4}
                    width={zone.w * MAP_WIDTH - 8}
                    height={zone.h * MAP_HEIGHT - 8}
                    fill={isHazard ? '#FF174422' : isActive ? '#2979FF22' : zone.color}
                    stroke={isHazard ? '#FF1744' : isActive ? '#2979FF' : zone.border}
                    strokeWidth={isActive || isHazard ? 1.5 : 0.5}
                    rx="6"
                  />
                  <SvgText
                    x={(zone.x + zone.w / 2) * MAP_WIDTH}
                    y={(zone.y + zone.h / 2) * MAP_HEIGHT - 6}
                    textAnchor="middle"
                    fill={isHazard ? '#FF1744' : '#AAAACC'}
                    fontSize="13"
                    fontWeight="700"
                  >
                    {zone.label}
                  </SvgText>
                  {isHazard && (
                    <SvgText
                      x={(zone.x + zone.w / 2) * MAP_WIDTH}
                      y={(zone.y + zone.h / 2) * MAP_HEIGHT + 10}
                      textAnchor="middle"
                      fill="#FF1744"
                      fontSize="10"
                    >
                      HAZARD
                    </SvgText>
                  )}
                </G>
              );
            })}

            {/* Exits */}
            {EXITS.map(exit => {
              const isActive = route?.exitId === exit.id;
              const ex = exit.x * MAP_WIDTH;
              const ey = exit.y * MAP_HEIGHT;
              return (
                <G key={exit.id}>
                  <Rect
                    x={ex - 24}
                    y={ey - 12}
                    width={48}
                    height={24}
                    fill={isActive ? '#00E676' : '#0D2A1A'}
                    stroke={isActive ? '#00E676' : '#1A4A2A'}
                    strokeWidth="1"
                    rx="4"
                  />
                  <SvgText
                    x={ex}
                    y={ey + 4}
                    textAnchor="middle"
                    fill={isActive ? '#001A0D' : '#2A6A3A'}
                    fontSize="9"
                    fontWeight="700"
                  >
                    {exit.label}
                  </SvgText>
                </G>
              );
            })}

            {/* Evacuation Route */}
            {route && route.points.length >= 2 && (
              <RouteArrow
                points={route.points}
                color={route.color}
                mapW={MAP_WIDTH}
                mapH={MAP_HEIGHT}
              />
            )}

            {/* Person Marker — center of map */}
            <PersonMarker
              x={0.5} y={0.5}
              mapW={MAP_WIDTH}
              mapH={MAP_HEIGHT}
              alertType={activeAlert?.type || null}
            />

          </Svg>
        </View>

        {/* Legend */}
        <View style={styles.legend}>
          <Text style={styles.legendTitle}>MAP LEGEND</Text>
          <View style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: '#FFFFFF' }]} />
            <Text style={styles.legendText}>Your location</Text>
            <View style={[styles.legendDot, { backgroundColor: '#00E676' }]} />
            <Text style={styles.legendText}>Safe exit</Text>
          </View>
          <View style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: '#FF1744' }]} />
            <Text style={styles.legendText}>Hazard zone</Text>
            <View style={[styles.legendLine, { backgroundColor: '#2979FF' }]} />
            <Text style={styles.legendText}>Evacuation route</Text>
          </View>
        </View>

        {/* Zone Selector (manual demo) */}
        <Text style={styles.sectionTitle}>SIMULATE LOCATION</Text>
        <View style={styles.zoneRow}>
          {ZONES.map(zone => (
            <TouchableOpacity
              key={zone.id}
              style={[
                styles.zoneBtn,
                selectedZone === zone.id && styles.zoneBtnActive,
              ]}
              onPress={() => setSelectedZone(zone.id)}
            >
              <Text style={[
                styles.zoneBtnText,
                selectedZone === zone.id && styles.zoneBtnTextActive,
              ]}>
                {zone.id}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* No alert state */}
        {!activeAlert && (
          <View style={styles.noAlertCard}>
            <Text style={styles.noAlertIcon}>◎</Text>
            <Text style={styles.noAlertText}>No active alert</Text>
            <Text style={styles.noAlertSub}>Route will appear when alert is received</Text>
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

  header: { marginBottom: 16, marginTop: Platform.OS === 'ios' ? 50 : 20 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', letterSpacing: 3 },
  headerSub: { fontSize: 11, color: '#666680', letterSpacing: 1, marginTop: 2 },

  alertBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, padding: 14, borderWidth: 1, marginBottom: 16 },
  alertDot: { width: 10, height: 10, borderRadius: 5 },
  alertBannerType: { fontSize: 12, fontWeight: '700', letterSpacing: 1.5 },
  alertBannerMsg: { fontSize: 12, color: '#AAAACC', marginTop: 2 },

  mapContainer: { borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#1E1E35', marginBottom: 16 },

  legend: { backgroundColor: '#0D0D1A', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#1E1E35', marginBottom: 16 },
  legendTitle: { fontSize: 10, fontWeight: '700', color: '#444460', letterSpacing: 1.5, marginBottom: 10 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLine: { width: 18, height: 3, borderRadius: 2 },
  legendText: { fontSize: 11, color: '#666680', flex: 1 },

  sectionTitle: { fontSize: 11, fontWeight: '700', color: '#666680', letterSpacing: 1.5, marginBottom: 10 },
  zoneRow: { flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' },
  zoneBtn: { width: 44, height: 44, borderRadius: 10, borderWidth: 1, borderColor: '#1E1E35', backgroundColor: '#0D0D1A', alignItems: 'center', justifyContent: 'center' },
  zoneBtnActive: { borderColor: '#2979FF', backgroundColor: '#0D1325' },
  zoneBtnText: { fontSize: 13, fontWeight: '700', color: '#444460' },
  zoneBtnTextActive: { color: '#2979FF' },

  noAlertCard: { backgroundColor: '#0D0D1A', borderRadius: 12, padding: 24, borderWidth: 1, borderColor: '#1E1E35', alignItems: 'center' },
  noAlertIcon: { fontSize: 28, color: '#2E2E45', marginBottom: 8 },
  noAlertText: { fontSize: 14, fontWeight: '700', color: '#444460', marginBottom: 4 },
  noAlertSub: { fontSize: 12, color: '#333350', textAlign: 'center' },
});