import { useEffect, useState, useCallback } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { supabase } from '../lib/supabase';
import {
  type Player,
  type Task,
  type GameEvent,
  type GameState,
  type EventSettings,
  type EventSettingsRow,
  DEFAULT_EVENT_SETTINGS,
  rowToSettings,
  getEventDuration,
} from '../lib/types';

async function endEventById(eventId: string) {
  await supabase
    .from('events')
    .update({ ended_at: new Date().toISOString() })
    .eq('id', eventId)
    .is('ended_at', null);
}

export function useGameState(playerId: string | null) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [latestEvent, setLatestEvent] = useState<GameEvent | null>(null);
  const [lastSabotageEndedAt, setLastSabotageEndedAt] = useState<string | null>(null);
  const [eventSettings, setEventSettings] = useState<EventSettings>(DEFAULT_EVENT_SETTINGS);
  const [gameState, setGameState] = useState<GameState>({
    id: 1,
    phase: 'lobby',
    imposter_count: 1,
    updated_at: new Date().toISOString(),
  });
  const [myPlayer, setMyPlayer] = useState<Player | null>(null);

  const fetchAll = useCallback(async () => {
    const [playersRes, tasksRes, gameRes, settingsRes, latestEventRes, lastEndedSabotageRes] =
      await Promise.all([
        supabase.from('players').select('*').eq('connected', true).order('created_at'),
        supabase.from('tasks').select('*').order('created_at'),
        supabase.from('game_state').select('*').eq('id', 1).single(),
        supabase.from('event_settings').select('*').eq('id', 1).single(),
        supabase
          .from('events')
          .select('*')
          .is('ended_at', null)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('events')
          .select('ended_at')
          .in('type', ['reactor', 'lights'])
          .not('ended_at', 'is', null)
          .order('ended_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

    if (playersRes.data) setPlayers(playersRes.data as Player[]);
    if (tasksRes.data) setTasks(tasksRes.data as Task[]);
    if (gameRes.data) setGameState(gameRes.data as GameState);

    const settings = settingsRes.data
      ? rowToSettings(settingsRes.data as EventSettingsRow)
      : DEFAULT_EVENT_SETTINGS;
    if (settingsRes.data) setEventSettings(settings);

    if (latestEventRes.data) {
      const evt = latestEventRes.data as GameEvent;
      const duration = getEventDuration(evt.type, settings);
      const elapsed = (Date.now() - new Date(evt.created_at).getTime()) / 1000;
      if (elapsed < duration) {
        setLatestEvent(evt);
      } else {
        setLatestEvent(null);
        void endEventById(evt.id);
      }
    } else {
      setLatestEvent(null);
    }

    setLastSabotageEndedAt(lastEndedSabotageRes.data?.ended_at ?? null);
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    const handleAppState = (next: AppStateStatus) => {
      if (next === 'active') void fetchAll();
    };

    const sub = AppState.addEventListener('change', handleAppState);

    return () => sub.remove();
  }, [fetchAll]);

  useEffect(() => {
    if (!playerId) return;

    const found = players.find((p) => p.id === playerId);

    if (found) setMyPlayer(found);
  }, [playerId, players]);

  useEffect(() => {
    const channel = supabase
      .channel('game-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'players' },
        () => {
          void fetchPlayers();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        () => {
          void fetchTasks();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_state' },
        () => {
          void fetchGameState();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'event_settings' },
        () => {
          void fetchEventSettings();
        },
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'events' },
        (payload) => {
          setLatestEvent(payload.new as GameEvent);
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'events' },
        (payload) => {
          const updated = payload.new as GameEvent;
          if (updated.ended_at) {
            setLatestEvent((prev) => {
              if (prev && prev.id === updated.id) return null;
              return prev;
            });
            if (updated.type === 'reactor' || updated.type === 'lights') {
              setLastSabotageEndedAt((prev) => {
                if (!prev || new Date(updated.ended_at!).getTime() > new Date(prev).getTime()) {
                  return updated.ended_at;
                }
                return prev;
              });
            }
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  async function fetchPlayers() {
    const { data } = await supabase
      .from('players')
      .select('*')
      .eq('connected', true)
      .order('created_at');

    if (data) setPlayers(data as Player[]);
  }

  async function fetchTasks() {
    const { data } = await supabase.from('tasks').select('*').order('created_at');

    if (data) setTasks(data as Task[]);
  }

  async function fetchGameState() {
    const { data } = await supabase
      .from('game_state')
      .select('*')
      .eq('id', 1)
      .single();

    if (data) setGameState(data as GameState);
  }

  async function fetchEventSettings() {
    const { data } = await supabase
      .from('event_settings')
      .select('*')
      .eq('id', 1)
      .single();

    if (data) setEventSettings(rowToSettings(data as EventSettingsRow));
  }

  function clearEvent() {
    setLatestEvent(null);
  }

  async function endEvent(eventId: string) {
    await endEventById(eventId);
  }

  return {
    players,
    tasks,
    latestEvent,
    gameState,
    myPlayer,
    clearEvent,
    endEvent,
    lastSabotageEndedAt,
    eventSettings,
    refetch: fetchAll,
  };
}
