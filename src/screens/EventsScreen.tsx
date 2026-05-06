import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
} from "react-native";
import {
  Radiation,
  Lightbulb,
  Bell,
  Skull,
  Settings,
  Minus,
  Plus,
} from "lucide-react-native";
import { supabase } from "../lib/supabase";
import {
  type EventType,
  type EventSettings,
  type Role,
  settingsToRow,
} from "../lib/types";
import { type LucideIcon } from "lucide-react-native";

type EventButton = {
  type: EventType;
  label: string;
  color: string;
  Icon: LucideIcon;
  isSabotage: boolean;
};

const EVENT_BUTTONS: EventButton[] = [
  {
    type: "reactor",
    label: "REACTOR\nSABOTAGE",
    color: "#ff6600",
    Icon: Radiation,
    isSabotage: true,
  },
  {
    type: "lights",
    label: "LIGHTS\nSABOTAGE",
    color: "#333",
    Icon: Lightbulb,
    isSabotage: true,
  },
  {
    type: "meeting",
    label: "EMERGENCY\nMEETING",
    color: "#e94560",
    Icon: Bell,
    isSabotage: false,
  },
  {
    type: "dead_body",
    label: "DEAD BODY\nFOUND",
    color: "#8B0000",
    Icon: Skull,
    isSabotage: false,
  },
];

type SettingRow = {
  key: keyof EventSettings;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
};

const SETTING_ROWS: SettingRow[] = [
  { key: "reactorDuration", label: "Reactor Duration", min: 5, max: 300, step: 5, unit: "s" },
  { key: "lightsDuration", label: "Lights Duration", min: 5, max: 300, step: 5, unit: "s" },
  { key: "meetingDuration", label: "Meeting Duration", min: 5, max: 300, step: 5, unit: "s" },
  { key: "deadBodyDuration", label: "Dead Body Duration", min: 5, max: 300, step: 5, unit: "s" },
  { key: "sabotageCooldown", label: "Sabotage Cooldown", min: 5, max: 120, step: 5, unit: "s" },
];

type Props = {
  playerId: string;
  playerRole: Role;
  eventSettings: EventSettings;
  lastSabotageEndedAt: string | null;
};

export default function EventsScreen({
  playerId,
  playerRole,
  eventSettings,
  lastSabotageEndedAt,
}: Props) {
  const [showSettings, setShowSettings] = useState(false);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [flashingButton, setFlashingButton] = useState<EventType | null>(null);
  const flashOpacity = useRef(new Animated.Value(0)).current;
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cooldownEndMs = lastSabotageEndedAt
    ? new Date(lastSabotageEndedAt).getTime() + eventSettings.sabotageCooldown * 1000
    : 0;

  useEffect(() => {
    const updateRemaining = () => {
      const left = Math.max(0, Math.ceil((cooldownEndMs - Date.now()) / 1000));
      setCooldownRemaining(left);
      return left;
    };

    if (updateRemaining() <= 0) return;

    const tick = setInterval(() => {
      if (updateRemaining() <= 0) clearInterval(tick);
    }, 250);

    return () => clearInterval(tick);
  }, [cooldownEndMs]);

  const showCooldownInButton = useCallback(
    (type: EventType) => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
      setFlashingButton(type);
      flashOpacity.setValue(1);
      Animated.timing(flashOpacity, {
        toValue: 0,
        duration: 1000,
        useNativeDriver: false,
      }).start();
      flashTimer.current = setTimeout(() => setFlashingButton(null), 1000);
    },
    [flashOpacity],
  );

  async function triggerEvent(type: EventType) {
    const btn = EVENT_BUTTONS.find((b) => b.type === type);
    if (!btn) return;

    if (btn.isSabotage) {
      if (playerRole !== "imposter") return;

      if (Date.now() < cooldownEndMs) {
        showCooldownInButton(type);
        return;
      }

      await supabase.from("events").insert({
        type,
        triggered_by: playerId,
      });
      return;
    }

    await supabase.from("events").insert({
      type,
      triggered_by: playerId,
    });
  }

  async function updateSetting(key: keyof EventSettings, delta: number) {
    const row = SETTING_ROWS.find((r) => r.key === key)!;
    const newVal = Math.max(
      row.min,
      Math.min(row.max, eventSettings[key] + delta),
    );
    const updated = { ...eventSettings, [key]: newVal };
    await supabase
      .from("event_settings")
      .update(settingsToRow(updated))
      .eq("id", 1);
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>EVENTS</Text>
          <Text style={styles.subtitle}>Trigger an event for all players</Text>
        </View>
        <TouchableOpacity
          style={styles.settingsBtn}
          onPress={() => setShowSettings((v) => !v)}
        >
          <Settings color="#fff" size={18} />
        </TouchableOpacity>
      </View>

      <View style={styles.grid}>
        {EVENT_BUTTONS.map((btn) => {
          const isFlashing = flashingButton === btn.type;

          return (
            <TouchableOpacity
              key={btn.type}
              style={[styles.eventBtn, { backgroundColor: btn.color }]}
              onPress={() => triggerEvent(btn.type)}
              activeOpacity={0.7}
            >
              {isFlashing ? (
                <Animated.View
                  style={[styles.cooldownOverlay, { opacity: flashOpacity }]}
                >
                  <Text style={styles.cooldownOverlayText}>
                    {Math.max(1, Math.ceil((cooldownEndMs - Date.now()) / 1000))}s
                  </Text>
                </Animated.View>
              ) : null}
              <btn.Icon color="#fff" size={48} strokeWidth={1.5} />
              <Text style={styles.eventLabel}>{btn.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {showSettings && (
        <View style={styles.settingsPanel}>
          {SETTING_ROWS.map((row) => (
            <View key={row.key} style={styles.settingRow}>
              <Text style={styles.settingLabel}>{row.label}</Text>
              <View style={styles.settingControls}>
                <TouchableOpacity
                  style={styles.settingBtnControl}
                  onPress={() => updateSetting(row.key, -row.step)}
                >
                  <Minus color="#fff" size={16} />
                </TouchableOpacity>
                <Text style={styles.settingValue}>
                  {eventSettings[row.key]}
                  {row.unit}
                </Text>
                <TouchableOpacity
                  style={styles.settingBtnControl}
                  onPress={() => updateSetting(row.key, row.step)}
                >
                  <Plus color="#fff" size={16} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1a1a2e",
  },
  contentContainer: {
    padding: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "900",
    color: "#e94560",
    letterSpacing: 4,
  },
  subtitle: {
    color: "#666",
    marginTop: 4,
    fontSize: 14,
  },
  settingsBtn: {
    backgroundColor: "#0f3460",
    padding: 12,
    borderRadius: 10,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 16,
  },
  eventBtn: {
    width: "47%",
    aspectRatio: 1,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    overflow: "hidden",
  },
  eventLabel: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 2,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 12,
  },
  cooldownOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    borderRadius: 20,
  },
  cooldownOverlayText: {
    color: "#e94560",
    fontSize: 36,
    fontWeight: "900",
    letterSpacing: 2,
  },
  settingsPanel: {
    marginTop: 28,
    backgroundColor: "#16213e",
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  settingLabel: {
    color: "#aaa",
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  settingControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  settingBtnControl: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#0f3460",
    justifyContent: "center",
    alignItems: "center",
  },
  settingValue: {
    color: "#e94560",
    fontSize: 16,
    fontWeight: "900",
    minWidth: 48,
    textAlign: "center",
  },
});
