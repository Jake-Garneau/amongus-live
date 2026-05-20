import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
} from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { supabase } from '../lib/supabase';
import { type Player, type GameState } from '../lib/types';

type Props = {
  players: Player[];
  gameState: GameState;
  myPlayer: Player | null;
  onLeave: () => Promise<void>;
};

export default function LobbyScreen({ players, gameState, myPlayer, onLeave }: Props) {
  const [starting, setStarting] = useState(false);

  const connectedCount = players.length;
  const maxImposters = Math.max(1, Math.floor(connectedCount / 3));
  const imposterCount = gameState.imposter_count;

  useEffect(() => {
    if (gameState.imposter_count > maxImposters) {
      void supabase
        .from('game_state')
        .update({ imposter_count: maxImposters, updated_at: new Date().toISOString() })
        .eq('id', 1);
    }
  }, [gameState.imposter_count, maxImposters]);

  async function updateImposterCount(count: number) {
    const clamped = Math.max(1, Math.min(count, maxImposters));

    await supabase
      .from('game_state')
      .update({ imposter_count: clamped, updated_at: new Date().toISOString() })
      .eq('id', 1);
  }

  async function startGame() {
    if (connectedCount < 3) {
      Alert.alert('Not enough players', 'Need at least 3 players to start.');

      return;
    }

    setStarting(true);

    try {
      await supabase
        .from('players')
        .update({ role: 'crewmate' })
        .eq('connected', true);

      const shuffled = [...players].sort(() => Math.random() - 0.5);
      const count = gameState.imposter_count;
      const imposters = shuffled.slice(0, count);

      for (const imp of imposters) {
        await supabase
          .from('players')
          .update({ role: 'imposter' })
          .eq('id', imp.id);
      }

      await supabase
        .from('game_state')
        .update({ phase: 'playing', updated_at: new Date().toISOString() })
        .eq('id', 1);
    } catch {
      Alert.alert('Error', 'Failed to start game');
    } finally {
      setStarting(false);
    }
  }

  async function resetGame() {
    await supabase
      .from('players')
      .update({ role: 'waiting' })
      .eq('connected', true);
    await supabase
      .from('game_state')
      .update({ phase: 'lobby', updated_at: new Date().toISOString() })
      .eq('id', 1);
    await supabase.from('tasks').update({ completed: false }).neq('id', '');
    await supabase.from('events').delete().neq('id', '');
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>LOBBY</Text>
      <Text style={styles.playerCount}>
        {connectedCount} player{connectedCount !== 1 ? 's' : ''} connected
      </Text>

      <FlatList
        data={players}
        keyExtractor={(item) => item.id}
        style={styles.list}
        renderItem={({ item }) => (
          <View style={[styles.playerRow, item.id === myPlayer?.id && styles.myRow]}>
            <View style={styles.dot} />
            <Text style={styles.playerName}>
              {item.name}
              {item.id === myPlayer?.id ? ' (you)' : ''}
            </Text>
          </View>
        )}
      />

      <View style={styles.controls}>
        <Text style={styles.label}>Imposters</Text>
        <View style={styles.counterRow}>
          <TouchableOpacity
            style={styles.counterBtn}
            onPress={() => updateImposterCount(imposterCount - 1)}
          >
            <Minus color="#fff" size={24} />
          </TouchableOpacity>
          <Text style={styles.counterValue}>{imposterCount}</Text>
          <TouchableOpacity
            style={styles.counterBtn}
            onPress={() => updateImposterCount(imposterCount + 1)}
          >
            <Plus color="#fff" size={24} />
          </TouchableOpacity>
        </View>
        <Text style={styles.hint}>max {maxImposters} for {connectedCount} players</Text>
      </View>

      <TouchableOpacity
        style={[styles.startBtn, starting && styles.startBtnDisabled]}
        onPress={startGame}
        disabled={starting}
      >
        <Text style={styles.startBtnText}>
          {starting ? 'ASSIGNING ROLES...' : 'START GAME'}
        </Text>
      </TouchableOpacity>

      <View style={styles.bottomRow}>
        <TouchableOpacity style={styles.resetBtn} onPress={resetGame}>
          <Text style={styles.resetText}>RESET</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.leaveBtn} onPress={onLeave}>
          <Text style={styles.leaveText}>LEAVE</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    padding: 24,
    paddingTop: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#e94560',
    textAlign: 'center',
    letterSpacing: 6,
  },
  playerCount: {
    fontSize: 16,
    color: '#aaa',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  list: {
    maxHeight: 200,
    marginBottom: 16,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#16213e',
    marginBottom: 4,
    borderRadius: 8,
  },
  myRow: {
    borderColor: '#e94560',
    borderWidth: 1,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4ecca3',
    marginRight: 12,
  },
  playerName: {
    color: '#fff',
    fontSize: 16,
  },
  controls: {
    alignItems: 'center',
    marginVertical: 16,
  },
  label: {
    color: '#aaa',
    fontSize: 14,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  counterBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0f3460',
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterValue: {
    color: '#e94560',
    fontSize: 36,
    fontWeight: '900',
    marginHorizontal: 24,
  },
  hint: {
    color: '#555',
    fontSize: 12,
    marginTop: 4,
  },
  startBtn: {
    backgroundColor: '#4ecca3',
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  startBtnDisabled: {
    opacity: 0.5,
  },
  startBtnText: {
    color: '#1a1a2e',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 3,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  resetBtn: {
    flex: 1,
    backgroundColor: '#16213e',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginRight: 8,
  },
  resetText: {
    color: '#e94560',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
  },
  leaveBtn: {
    flex: 1,
    backgroundColor: '#16213e',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginLeft: 8,
  },
  leaveText: {
    color: '#aaa',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
  },
});
