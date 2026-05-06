export type Role = "waiting" | "imposter" | "crewmate";

export type GamePhase = "lobby" | "playing";

export type EventType = "reactor" | "lights" | "meeting" | "dead_body";

export type Player = {
  id: string;
  name: string;
  role: Role;
  connected: boolean;
  created_at: string;
};

export type Task = {
  id: string;
  title: string;
  location: string;
  completed: boolean;
  created_at: string;
};

export type GameEvent = {
  id: string;
  type: EventType;
  triggered_by: string | null;
  created_at: string;
  ended_at: string | null;
};

export type GameState = {
  id: number;
  phase: GamePhase;
  imposter_count: number;
  updated_at: string;
};

export type EventSettingsRow = {
  id: number;
  reactor_duration: number;
  lights_duration: number;
  meeting_duration: number;
  dead_body_duration: number;
  sabotage_cooldown: number;
};

export type EventSettings = {
  reactorDuration: number;
  lightsDuration: number;
  meetingDuration: number;
  deadBodyDuration: number;
  sabotageCooldown: number;
};

export const DEFAULT_EVENT_SETTINGS: EventSettings = {
  reactorDuration: 60,
  lightsDuration: 15,
  meetingDuration: 10,
  deadBodyDuration: 10,
  sabotageCooldown: 30,
};

export function rowToSettings(row: EventSettingsRow): EventSettings {
  return {
    reactorDuration: row.reactor_duration,
    lightsDuration: row.lights_duration,
    meetingDuration: row.meeting_duration,
    deadBodyDuration: row.dead_body_duration,
    sabotageCooldown: row.sabotage_cooldown,
  };
}

export function settingsToRow(s: EventSettings): Omit<EventSettingsRow, 'id'> {
  return {
    reactor_duration: s.reactorDuration,
    lights_duration: s.lightsDuration,
    meeting_duration: s.meetingDuration,
    dead_body_duration: s.deadBodyDuration,
    sabotage_cooldown: s.sabotageCooldown,
  };
}

export function getEventDuration(type: EventType, settings: EventSettings): number {
  switch (type) {
    case 'reactor':
      return settings.reactorDuration;
    case 'lights':
      return settings.lightsDuration;
    case 'meeting':
      return settings.meetingDuration;
    case 'dead_body':
      return settings.deadBodyDuration;
    default:
      return 10;
  }
}
