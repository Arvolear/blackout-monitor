#include <Arduino.h>
#include <HTTPClient.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>

#include "config.h"

constexpr uint8_t LED = 8;
constexpr uint32_t BEAT_INTERVAL_MS = 15'000;
constexpr uint32_t CONNECT_TIMEOUT_MS = 60'000;
constexpr uint8_t MAX_FAILURES = 40;

uint8_t failures = 0;
uint8_t reconnects = 0;
int lastError = 0;

void blink(uint8_t times, uint16_t ms) {
  for (uint8_t i = 0; i < times; i++) {
    digitalWrite(LED, LOW);
    delay(ms);
    digitalWrite(LED, HIGH);
    delay(ms);
  }
}

void connect() {
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  WiFi.setTxPower(WIFI_POWER_8_5dBm);

  uint32_t start = millis();
  while (WiFi.status() != WL_CONNECTED) {
    if (millis() - start > CONNECT_TIMEOUT_MS) ESP.restart();
    blink(1, 250);
  }
  Serial.printf("Connected to %s, IP %s\n", WIFI_SSID, WiFi.localIP().toString().c_str());
}

String report() {
  if (!failures) return "";
  return "missed=" + String(failures) + " error=" + String(lastError) + " reconnects=" + String(reconnects) +
         " rssi=" + String(WiFi.RSSI());
}

int beat() {
  WiFiClientSecure client;
  client.setInsecure();

  HTTPClient http;
  http.begin(client, BEAT_URL);
  http.addHeader("Authorization", "Bearer " BEAT_TOKEN);
  int code = http.POST(report());
  http.end();

  Serial.printf("Beat: %d\n", code);
  return code;
}

void setup() {
  Serial.begin(115200);
  pinMode(LED, OUTPUT);
  digitalWrite(LED, HIGH);
  WiFi.mode(WIFI_STA);
  connect();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    reconnects++;
    connect();
  }

  int code = beat();
  if (code == 204) {
    failures = 0;
    reconnects = 0;
    blink(1, 50);
  } else {
    lastError = code;
    if (++failures >= MAX_FAILURES) ESP.restart();
    blink(5, 100);
  }

  delay(BEAT_INTERVAL_MS);
}
