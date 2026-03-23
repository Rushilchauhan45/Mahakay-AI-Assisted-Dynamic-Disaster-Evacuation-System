<div align="center">

# 🚨 MAHAKAY
### AI-Assisted Dynamic Disaster Evacuation System

**Intelligent Wearable-Based Real-Time Evacuation Guidance**

[![Made with React Native](https://img.shields.io/badge/Made%20with-React%20Native-61DAFB?style=for-the-badge&logo=react)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-55.0-000020?style=for-the-badge&logo=expo)](https://expo.dev/)
[![ESP32](https://img.shields.io/badge/Hardware-ESP32-E7352C?style=for-the-badge)](https://www.espressif.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)
[![Give Star](https://img.shields.io/badge/⭐-Give%20a%20Star-yellow?style=for-the-badge)](https://github.com/your-username/MahakayApp)

<br/>

> **Traditional exit signs are static. Mahakay is not.**
> Real-time evacuation guidance via wearable vibration — no screen, no panic, no confusion.

</div>

---

## 📖 Table of Contents

- [What is Mahakay?](#-what-is-mahakay)
- [How the System Works](#-how-the-system-works)
- [ESP32 → App Flow](#-esp32--app-flow)
- [Alert Types](#-alert-types)
- [App Features](#-app-features)
- [Project Structure](#-project-structure)
- [APK Build Guide](#-apk-build-guide-step-by-step)
- [ESP32 Code Setup](#-esp32-code-setup)
- [Smart Band Setup](#-smart-band-setup)
- [Tech Stack](#-tech-stack)
- [Made By](#-made-by)

---

## 🔥 What is Mahakay?

**Mahakay** is an AI-assisted, wearable-based real-time disaster evacuation system. During emergencies like fire, earthquake, or flood — traditional exit signs fail. They are static, cannot adapt, and are useless in smoke or darkness.

Mahakay solves this by:
- Detecting hazards via sensors + computer vision on an **ESP32 / Edge Server**
- Calculating the **safest evacuation route** using Dijkstra's algorithm
- Sending a **direct HTTP request** to the victim's phone
- Triggering **vibration patterns on their smart band** — no screen needed, panic-friendly

```
ESP32 detects fire
    └──► HTTP POST to Phone
              └──► Android App receives alert
                        └──► Notification fires
                                  └──► Smart Band vibrates
                                            └──► Person escapes safely
```

---

## ⚙️ How the System Works

```
┌─────────────────────────────────────────────────────────┐
│                    BUILDING                             │
│                                                         │
│  [Smoke Sensor] ──┐                                     │
│  [Temp Sensor]  ──┼──► [ESP32 / Edge Server]           │
│  [Vibration]    ──┘         │                           │
│  [IP Camera]   ─────────────┘                           │
│                             │                           │
│                    Dijkstra Algorithm                   │
│                    (Safe Path Calculation)              │
│                             │                           │
│                    HTTP POST to Phone IP:8080           │
└─────────────────────────────────────────────────────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │  Android Phone  │
                    │  (Mahakay App)  │
                    │  Port 8080 TCP  │
                    └────────┬────────┘
                             │ Bluetooth
                             ▼
                    ┌─────────────────┐
                    │   Smart Band    │
                    │ Vibrates 1/4/20x│
                    └─────────────────┘
```

### Step-by-Step Flow

1. **Sensor detects hazard** — smoke, heat, or vibration triggers ESP32
2. **ESP32 processes** — identifies hazard zone, calculates safe path
3. **HTTP POST sent** — ESP32 sends alert to `http://PHONE_IP:8080/alert`
4. **Phone receives** — Mahakay app running in background on port 8080
5. **Alert categorized** — NEAR_EXIT / MOVE_TO / TRAPPED
6. **Notification fired** — high-priority, lockscreen visible
7. **Band vibrates** — Bluetooth mirrors notification to smart band
8. **Person guided** — feels vibration pattern, follows evacuation route

---

## 📡 ESP32 → App Flow

### Endpoint

```
POST http://<PHONE_IP>:8080/alert
Content-Type: application/json
```

### Request Body — 3 Types

```json
// Type 1 — Person is near an exit
{ "type": "NEAR_EXIT" }

// Type 2 — Person needs to move to a specific zone
{ "type": "MOVE_TO", "zone": "B" }

// Type 3 — Person is trapped, send SOS
{ "type": "TRAPPED" }
```

### Response

```json
// Success
{ "status": 200, "message": "Alert received" }

// Error
{ "status": 400, "message": "Unknown alert type" }
```

### Finding Phone IP

Open Mahakay App → **Control Tab** → Phone IP is displayed as:
```
192.168.x.x:8080
```

---

## 🔔 Alert Types

| Alert | Vibration | Notification Count | Meaning |
|-------|-----------|-------------------|---------|
| `NEAR_EXIT` | 🟢 4x pulse | 4 times with delay | Exit sign is nearby — move now |
| `MOVE_TO` | 🔵 1x long | 1 time | Move towards Zone XYZ |
| `TRAPPED` | 🔴 20x rapid | 20 times loop | Trapped — rescue team coming |

### Haptic Language

```
4 pulses  →  EXIT IS NEAR — move towards green sign
1 pulse   →  DIRECTION — follow the arrow to Zone B
20 pulses →  SOS — stay in place, help is coming
```

---

## 📱 App Features

| Feature | Description |
|---------|-------------|
| **HTTP TCP Server** | Real port 8080, accepts ESP32 POST requests |
| **Background Service** | Server runs even when phone is locked |
| **3 Alert Types** | NEAR_EXIT, MOVE_TO, TRAPPED |
| **Vibration Patterns** | 1x, 4x, 20x custom patterns |
| **Floor Map** | Dummy building map with route highlighting |
| **Alert Log** | History of all received alerts with timestamps |
| **Band Setup Guide** | Step-by-step guide to connect any smart band |
| **Manual Test Buttons** | Test all 3 alerts without ESP32 |
| **Auto-start on Boot** | App server starts automatically after phone restart |

---

## 📁 Project Structure

```
MahakayApp/
├── App.tsx                          # Root entry — init server + permissions
├── index.ts                         # App registry entry point
├── package.json
│
└── src/
    ├── navigation/
    │   └── AppNavigator.tsx         # Bottom tab navigation (4 tabs)
    │
    ├── screens/
    │   ├── DashboardScreen.tsx      # Control panel — server status + test buttons
    │   ├── MapScreen.tsx            # Floor map with evacuation route
    │   ├── LogScreen.tsx            # Alert history log
    │   └── BandSetupScreen.tsx      # Smart band connection guide
    │
    └── services/
        ├── AlertService.ts          # Notification + vibration logic
        └── HttpServerService.ts     # TCP server — receives ESP32 requests
```

---

## 🏗️ APK Build Guide (Step by Step)

### Prerequisites

Make sure you have these installed:

| Tool | Version | Download |
|------|---------|----------|
| Node.js | 18+ | [nodejs.org](https://nodejs.org) |
| Android Studio | Latest | [developer.android.com](https://developer.android.com/studio) |
| JDK | 17 | Comes with Android Studio |
| Git | Any | [git-scm.com](https://git-scm.com) |

---

### Step 1 — Clone the Repository

```bash
git clone https://github.com/your-username/MahakayApp.git
cd MahakayApp
```

---

### Step 2 — Install Dependencies

```bash
npm install
```

---

### Step 3 — Android Studio Setup

1. Open **Android Studio**
2. Go to `SDK Manager` → Install **Android SDK Platform 34**
3. Go to `AVD Manager` → Create a virtual device (Pixel 6, API 34)
4. Set environment variables:

**Windows:**
```powershell
setx ANDROID_HOME "%LOCALAPPDATA%\Android\Sdk"
setx PATH "%PATH%;%ANDROID_HOME%\platform-tools"
```

**Mac/Linux:**
```bash
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

---

### Step 4 — Build Development APK

```bash
npx expo run:android
```

This will:
- Generate `android/` folder automatically
- Build and install APK on connected device / emulator
- Start Metro bundler

> ⚠️ **First build takes 10-15 minutes** — subsequent builds are faster

---

### Step 5 — Build Release APK (for distribution)

```bash
# Generate release keystore (one time only)
cd android
./gradlew assembleRelease
```

APK will be at:
```
android/app/build/outputs/apk/release/app-release.apk
```

---

### Step 6 — Install on Phone

```bash
adb install android/app/build/outputs/apk/release/app-release.apk
```

Or transfer APK via USB and install manually.

---

### Alternative — EAS Cloud Build (No Android Studio needed)

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

Download APK from Expo dashboard and install directly.

---

## 🔌 ESP32 Code Setup

### Wiring

| Sensor | ESP32 Pin |
|--------|-----------|
| Smoke Sensor (MQ-2) | GPIO 34 |
| Temperature (DHT11) | GPIO 4 |
| Vibration Sensor | GPIO 35 |

---

### ESP32 Arduino Code

```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// ── WiFi Credentials ──────────────────────────────
const char* ssid     = "YOUR_WIFI_NAME";
const char* password = "YOUR_WIFI_PASSWORD";

// ── Phone IP (check in Mahakay app → Control tab) ─
const char* phoneIP = "192.168.1.100";
const int   port    = 8080;

// ── Sensor Pins ───────────────────────────────────
const int SMOKE_PIN     = 34;
const int TEMP_PIN      = 4;
const int VIBRATION_PIN = 35;

// ── Thresholds ────────────────────────────────────
const int SMOKE_THRESHOLD     = 400;
const int VIBRATION_THRESHOLD = 100;

void setup() {
  Serial.begin(115200);
  pinMode(SMOKE_PIN, INPUT);
  pinMode(VIBRATION_PIN, INPUT);

  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nConnected! IP: " + WiFi.localIP().toString());
}

// ── Send Alert to Phone ───────────────────────────
void sendAlert(String type, String zone = "") {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  String url = "http://" + String(phoneIP) + ":" + String(port) + "/alert";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");

  StaticJsonDocument<200> doc;
  doc["type"] = type;
  if (zone != "") doc["zone"] = zone;

  String body;
  serializeJson(doc, body);

  int responseCode = http.POST(body);
  Serial.println("Alert sent: " + type + " | Response: " + responseCode);
  http.end();
}

void loop() {
  int smokeVal     = analogRead(SMOKE_PIN);
  int vibrationVal = analogRead(VIBRATION_PIN);

  Serial.println("Smoke: " + String(smokeVal) + " | Vibration: " + String(vibrationVal));

  // Fire detected
  if (smokeVal > SMOKE_THRESHOLD) {
    Serial.println("🔥 FIRE DETECTED — Sending NEAR_EXIT alert");
    sendAlert("NEAR_EXIT");
    delay(10000); // 10 sec cooldown
  }

  // Earthquake detected
  else if (vibrationVal > VIBRATION_THRESHOLD) {
    Serial.println("🌍 EARTHQUAKE — Sending MOVE_TO alert");
    sendAlert("MOVE_TO", "B");
    delay(10000);
  }

  // Manual SOS test (uncomment to test)
  // sendAlert("TRAPPED");

  delay(2000);
}
```

---

### Required Arduino Libraries

Install from Arduino IDE → Library Manager:

```
WiFi           (built-in ESP32)
HTTPClient     (built-in ESP32)
ArduinoJson    by Benoit Blanchon  v6.x
```

---

### Testing Without ESP32

Use **Postman** or **curl** to simulate:

```bash
# Test NEAR_EXIT
curl -X POST http://PHONE_IP:8080/alert \
  -H "Content-Type: application/json" \
  -d '{"type":"NEAR_EXIT"}'

# Test MOVE_TO
curl -X POST http://PHONE_IP:8080/alert \
  -H "Content-Type: application/json" \
  -d '{"type":"MOVE_TO","zone":"B"}'

# Test TRAPPED
curl -X POST http://PHONE_IP:8080/alert \
  -H "Content-Type: application/json" \
  -d '{"type":"TRAPPED"}'
```

---

## ⌚ Smart Band Setup

Mahakay uses Android's **notification mirroring** system — no special SDK needed. Any Bluetooth-connected band that mirrors phone notifications will automatically vibrate.

### Supported Bands

| Band | Companion App |
|------|--------------|
| Mi Band / Xiaomi Smart Band | Mi Fitness |
| Noise ColorFit / Pulse | NoiseFit |
| boAt Wave / Storm | boAt Crest |
| Samsung Galaxy Fit / Watch | Samsung Health |
| Amazfit Bip / GTR | Zepp App |
| OnePlus Band | OnePlus Health |
| Fitbit | Fitbit App |

### Setup Steps

1. Connect band via **Bluetooth** in phone settings
2. Open companion app → Enable **notification sync**
3. Open Mahakay App → **Band Setup tab**
4. Grant **Notification Access** permission
5. Done — band will vibrate on every alert ✅

---

## 🛠️ Tech Stack

### Mobile App
| Technology | Purpose |
|-----------|---------|
| React Native + Expo | Cross-platform mobile app |
| TypeScript | Type-safe code |
| react-native-tcp-socket | Real TCP HTTP server on phone |
| expo-notifications | High-priority notifications |
| expo-background-fetch | Background server keep-alive |
| expo-task-manager | Background task management |
| react-native-svg | Floor map rendering |
| @react-navigation | Tab navigation |

### Hardware
| Component | Purpose |
|-----------|---------|
| ESP32 | WiFi-enabled microcontroller |
| MQ-2 Smoke Sensor | Fire detection |
| DHT11 | Temperature monitoring |
| Vibration Sensor | Earthquake detection |
| IP Camera (future) | Computer vision hazard detection |

### Algorithm
| Algorithm | Purpose |
|-----------|---------|
| Dijkstra's Algorithm | Shortest safe evacuation path |
| Dynamic Graph Weights | Real-time risk zone updates |

---

## 🚀 Future Roadmap

- [ ] Custom **Suraksha Setu** LoRa band — zero internet, mesh network
- [ ] Multi-floor building support
- [ ] AI-based crowd flow distribution (stampede prevention)
- [ ] City-level disaster coordination dashboard
- [ ] Offline Dijkstra with pre-cached building graphs
- [ ] iOS support

---

## ⭐ Give a Star

If this project helped you or you find it interesting, please consider giving it a star on GitHub!

[![Star on GitHub](https://img.shields.io/github/stars/your-username/MahakayApp?style=social)](https://github.com/your-username/MahakayApp)

Every star motivates us to keep building. 🙏

---

## 👨‍💻 Made By

<div align="center">

### Rushil Chauhan

**App Developer**

[![Email](https://img.shields.io/badge/Email-chauhanrushil45%40gmail.com-red?style=for-the-badge&logo=gmail)](mailto:chauhanrushil45@gmail.com)

</div>

---

<div align="center">

**Built with ❤️ for Disaster Management & Emergency Response**

*Mahakay — Because every second counts in an emergency*

</div>