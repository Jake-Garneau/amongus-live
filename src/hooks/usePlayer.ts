import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

const PLAYER_ID_KEY = 'amongus_player_id';
const PLAYER_NAME_KEY = 'amongus_player_name';

export function usePlayer() {
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void restorePlayer();
  }, []);

  async function restorePlayer() {
    try {
      const storedId = await AsyncStorage.getItem(PLAYER_ID_KEY);
      const storedName = await AsyncStorage.getItem(PLAYER_NAME_KEY);

      if (storedId && storedName) {
        const { data } = await supabase
          .from('players')
          .select('id')
          .eq('id', storedId)
          .single();

        if (data) {
          await supabase
            .from('players')
            .update({ connected: true, role: 'waiting' })
            .eq('id', storedId);
          setPlayerId(storedId);
          setPlayerName(storedName);
        } else {
          await AsyncStorage.removeItem(PLAYER_ID_KEY);
          await AsyncStorage.removeItem(PLAYER_NAME_KEY);
        }
      }
    } catch {
      // storage unavailable
    } finally {
      setLoading(false);
    }
  }

  const joinGame = useCallback(async (name: string) => {
    const { data, error } = await supabase
      .from('players')
      .insert({ name, role: 'waiting', connected: true })
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? 'Failed to join');

    const player = data as { id: string; name: string };

    await AsyncStorage.setItem(PLAYER_ID_KEY, player.id);
    await AsyncStorage.setItem(PLAYER_NAME_KEY, player.name);
    setPlayerId(player.id);
    setPlayerName(player.name);
  }, []);

  const leaveGame = useCallback(async () => {
    if (playerId) {
      await supabase
        .from('players')
        .update({ connected: false })
        .eq('id', playerId);
    }
    await AsyncStorage.removeItem(PLAYER_ID_KEY);
    await AsyncStorage.removeItem(PLAYER_NAME_KEY);
    setPlayerId(null);
    setPlayerName(null);
  }, [playerId]);

  return { playerId, playerName, loading, joinGame, leaveGame };
}
