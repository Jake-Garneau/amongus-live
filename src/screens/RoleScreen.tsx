import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
} from "react-native";
import { RotateCcw } from "lucide-react-native";
import { supabase } from "../lib/supabase";
import { type Player } from "../lib/types";

type Props = {
  myPlayer: Player;
  players: Player[];
  imposterCount: number;
};

export default function RoleScreen({
  myPlayer,
  players,
  imposterCount,
}: Props) {
  const isImposter = myPlayer.role === "imposter";
  const { width } = useWindowDimensions();
  const roleFontSize = Math.min(width * 0.11, 48);
  const teammates = players.filter(
    (p) => p.role === "imposter" && p.id !== myPlayer.id,
  );

  async function restartGame() {
    await supabase
      .from("players")
      .update({ role: "crewmate" })
      .eq("connected", true);

    const shuffled = [...players].sort(() => Math.random() - 0.5);
    const imposters = shuffled.slice(0, imposterCount);

    for (const imp of imposters) {
      await supabase
        .from("players")
        .update({ role: "imposter" })
        .eq("id", imp.id);
    }
  }

  async function backToLobby() {
    await supabase
      .from("players")
      .update({ role: "waiting" })
      .eq("connected", true);
    await supabase
      .from("game_state")
      .update({ phase: "lobby", updated_at: new Date().toISOString() })
      .eq("id", 1);
    await supabase.from("tasks").update({ completed: false }).neq("id", "");
    await supabase.from("events").delete().neq("id", "");
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isImposter ? "#8B0000" : "#1a1a2e" },
      ]}
    >
      <Text style={styles.label}>YOUR ROLE</Text>
      <Text
        style={[
          styles.role,
          { color: isImposter ? "#ff4444" : "#4ecca3", fontSize: roleFontSize },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {isImposter ? "IMPOSTER" : "CREWMATE"}
      </Text>
      <Text style={styles.name}>{myPlayer.name}</Text>
      <Text style={styles.hint}>
        {isImposter
          ? "Sabotage and eliminate crewmates without getting caught."
          : "Complete tasks and find the imposters."}
      </Text>

      {isImposter && teammates.length > 0 && (
        <View style={styles.teammateSection}>
          <Text style={styles.teammateLabel}>
            YOUR TEAMMATE{teammates.length > 1 ? "S" : ""}
          </Text>
          {teammates.map((t) => (
            <Text key={t.id} style={styles.teammateName}>
              {t.name}
            </Text>
          ))}
        </View>
      )}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.rerollBtn} onPress={restartGame}>
          <RotateCcw color="#fff" size={18} />
          <Text style={styles.rerollText}>REROLL ROLES</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.lobbyBtn} onPress={backToLobby}>
          <Text style={styles.lobbyText}>BACK TO LOBBY</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  label: {
    fontSize: 14,
    color: "#aaa",
    letterSpacing: 4,
    marginBottom: 12,
  },
  role: {
    fontWeight: "900",
    letterSpacing: 6,
  },
  name: {
    fontSize: 20,
    color: "#fff",
    marginTop: 24,
    fontWeight: "600",
  },
  hint: {
    fontSize: 14,
    color: "#888",
    marginTop: 16,
    textAlign: "center",
    maxWidth: 280,
    lineHeight: 22,
  },
  teammateSection: {
    marginTop: 24,
    alignItems: "center",
    backgroundColor: "rgba(255, 68, 68, 0.15)",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 68, 68, 0.3)",
  },
  teammateLabel: {
    fontSize: 12,
    color: "#ff8888",
    letterSpacing: 3,
    marginBottom: 8,
    fontWeight: "700",
  },
  teammateName: {
    fontSize: 18,
    color: "#ff4444",
    fontWeight: "800",
    marginTop: 4,
  },
  actions: {
    marginTop: 48,
    width: "100%",
    maxWidth: 280,
    gap: 12,
  },
  rerollBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#e94560",
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
  },
  rerollText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 2,
  },
  lobbyBtn: {
    alignItems: "center",
    backgroundColor: "#16213e",
    paddingVertical: 14,
    borderRadius: 12,
  },
  lobbyText: {
    color: "#aaa",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 2,
  },
});
