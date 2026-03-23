import TcpSocket from 'react-native-tcp-socket';
import NetInfo from '@react-native-community/netinfo';
import { triggerAlert, parseHttpMessage, clearAllNotifications, AlertMessage } from './AlertService';

let server: any = null;
let serverRunning = false;
let alertLog: AlertMessage[] = [];
let onAlertCallback: ((alert: AlertMessage) => void) | null = null;
let onStatusCallback: ((status: boolean) => void) | null = null;

export const PORT = 8080;

export async function getPhoneIP(): Promise<string> {
  try {
    const state = await NetInfo.fetch();
    if (state.type === 'wifi' && state.details) {
      const details = state.details as any;
      return details.ipAddress || '—';
    }
    return 'Connect to WiFi';
  } catch {
    return 'Unknown';
  }
}

export function onAlertReceived(cb: (alert: AlertMessage) => void) {
  onAlertCallback = cb;
}

export function onServerStatus(cb: (status: boolean) => void) {
  onStatusCallback = cb;
}

export function getAlertLog(): AlertMessage[] {
  return [...alertLog].reverse();
}

export function clearAlertLog() {
  alertLog = [];
}

// ESP32 sends raw HTTP POST — extract JSON body
function parseHttpRequest(raw: string): string | null {
  try {
    const bodyStart = raw.indexOf('{');
    const bodyEnd = raw.lastIndexOf('}');
    if (bodyStart === -1 || bodyEnd === -1) return null;
    return raw.substring(bodyStart, bodyEnd + 1);
  } catch {
    return null;
  }
}

function buildHttpResponse(status: number, message: string): string {
  const body = JSON.stringify({ status, message });
  return [
    `HTTP/1.1 ${status} ${status === 200 ? 'OK' : 'Bad Request'}`,
    'Content-Type: application/json',
    `Content-Length: ${body.length}`,
    'Access-Control-Allow-Origin: *',
    'Connection: close',
    '',
    body,
  ].join('\r\n');
}

async function processAlert(body: string): Promise<boolean> {
  const alert = parseHttpMessage(body);
  if (!alert) return false;
  alertLog = [alert, ...alertLog].slice(0, 50);
  await triggerAlert(alert);
  if (onAlertCallback) onAlertCallback(alert);
  return true;
}

export function startServer(onMessage?: (alert: AlertMessage) => void) {
  if (serverRunning) return;
  if (onMessage) onAlertCallback = onMessage;

  server = TcpSocket.createServer((socket) => {
    let rawData = '';

    socket.on('data', async (data) => {
      rawData += data.toString();
      if (!rawData.includes('\r\n\r\n') && !rawData.includes('{')) return;

      try {
        const jsonBody = parseHttpRequest(rawData);
        if (!jsonBody) {
          socket.write(buildHttpResponse(400, 'Invalid request'));
          socket.destroy();
          rawData = '';
          return;
        }
        const success = await processAlert(jsonBody);
        socket.write(buildHttpResponse(success ? 200 : 400, success ? 'Alert received' : 'Unknown alert type'));
      } catch {
        socket.write(buildHttpResponse(500, 'Server error'));
      } finally {
        socket.destroy();
        rawData = '';
      }
    });

    socket.on('error', () => { socket.destroy(); rawData = ''; });

  }).listen({ port: PORT, host: '0.0.0.0' }, () => {
    console.log(`[Mahakay] TCP Server running on 0.0.0.0:${PORT}`);
    serverRunning = true;
    if (onStatusCallback) onStatusCallback(true);
  });

  server.on('error', (err: any) => {
    console.error('[Mahakay] Server error:', err);
    serverRunning = false;
    if (onStatusCallback) onStatusCallback(false);
  });
}

export function stopServer() {
  if (!serverRunning || !server) return;
  server.close(() => {
    serverRunning = false;
    if (onStatusCallback) onStatusCallback(false);
  });
  server = null;
}

export function isServerRunning(): boolean {
  return serverRunning;
}

export async function triggerManualAlert(
  type: 'NEAR_EXIT' | 'MOVE_TO' | 'TRAPPED',
  zone?: string
) {
  const messages = {
    NEAR_EXIT: `Exit is nearby! Move towards the green exit sign. Stay calm.`,
    MOVE_TO: `Move towards Zone ${zone || 'B'}. Follow the arrows on the floor.`,
    TRAPPED: `You are trapped! Stay in place. Rescue team is on the way.`,
  };
  const alert: AlertMessage = {
    type, zone: zone || '', message: messages[type], timestamp: Date.now(),
  };
  alertLog = [alert, ...alertLog].slice(0, 50);
  await triggerAlert(alert);
  if (onAlertCallback) onAlertCallback(alert);
}