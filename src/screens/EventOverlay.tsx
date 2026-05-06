import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Modal, TouchableOpacity, Vibration } from 'react-native';
import { X } from 'lucide-react-native';
import { type GameEvent, type EventSettings } from '../lib/types';
import { playSound, stopSound } from '../lib/sounds';

type Props = {
  event: GameEvent | null;
  onDismiss: () => void;
  endEvent: (eventId: string) => Promise<void>;
  eventSettings: EventSettings;
};

const EVENT_CONFIG: Record<
  string,
  { title: string; bg: string; flash?: boolean; blackout?: boolean; dismissable?: boolean }
> = {
  reactor: {
    title: 'REACTOR MELTDOWN',
    bg: '#8B0000',
    flash: true,
    dismissable: true,
  },
  lights: {
    title: 'LIGHTS SABOTAGED',
    bg: '#000',
    blackout: true,
  },
  meeting: {
    title: 'EMERGENCY MEETING',
    bg: '#e94560',
  },
  dead_body: {
    title: 'DEAD BODY FOUND',
    bg: '#8B0000',
  },
};

const VIBRATION_PATTERN = [0, 500, 200, 500];

function getDuration(type: string, settings: EventSettings): number {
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

export default function EventOverlay({ event, onDismiss, endEvent, eventSettings }: Props) {
  const [timeLeft, setTimeLeft] = useState(0);
  const [active, setActive] = useState(false);
  const flashAnim = useRef(new Animated.Value(1)).current;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!event) {
      setActive(false);

      return;
    }

    if (event.ended_at) {
      dismiss();

      return;
    }

    const config = EVENT_CONFIG[event.type];

    if (!config) return;

    const duration = getDuration(event.type, eventSettings);
    const eventStart = new Date(event.created_at).getTime();
    const remaining = duration - Math.floor((Date.now() - eventStart) / 1000);

    if (remaining <= 0) {
      void markEnded(event);
      onDismiss();

      return;
    }

    setTimeLeft(remaining);
    setActive(true);
    void playSound(event.type);

    Vibration.vibrate(VIBRATION_PATTERN, true);

    timerRef.current = setInterval(() => {
      const left = Math.max(
        0,
        duration - Math.floor((Date.now() - eventStart) / 1000),
      );
      setTimeLeft(left);
      if (left <= 0) {
        clearInterval(timerRef.current!);
        timerRef.current = null;
      }
    }, 500);

    if (config.flash) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(flashAnim, {
            toValue: 0.2,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(flashAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      void stopSound();
      Vibration.cancel();
      flashAnim.stopAnimation();
      flashAnim.setValue(1);
    };
  }, [event, flashAnim, eventSettings]);

  useEffect(() => {
    if (timeLeft === 0 && active && event) {
      void markEnded(event);
      dismiss();
    }
  }, [timeLeft, active]);

  async function markEnded(ev: GameEvent) {
    await endEvent(ev.id);
  }

  function cancelEvent() {
    if (event) {
      void endEvent(event.id);
    }
  }

  function dismiss() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    void stopSound();
    Vibration.cancel();
    flashAnim.stopAnimation();
    flashAnim.setValue(1);
    setActive(false);
    onDismiss();
  }

  if (!active || !event) return null;

  const config = EVENT_CONFIG[event.type];

  if (!config) return null;

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const formatted = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.overlayWrap}>
        <Animated.View
          style={[
            styles.flashLayer,
            {
              backgroundColor: config.flash ? '#ff0000' : config.bg,
              opacity: config.flash ? flashAnim : 1,
            },
          ]}
        />

        {config.blackout ? (
          <View style={styles.blackout}>
            <Text style={styles.blackoutTimer}>{formatted}</Text>
          </View>
        ) : (
          <View style={styles.content}>
            <Text style={styles.eventTitle}>{config.title}</Text>
            <Text style={styles.timer}>{formatted}</Text>
            {config.dismissable ? (
              <TouchableOpacity style={styles.stopBtn} onPress={cancelEvent}>
                <X color="#fff" size={20} />
                <Text style={styles.stopBtnText}>STOP REACTOR</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayWrap: {
    flex: 1,
    backgroundColor: '#000',
  },
  flashLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  eventTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 4,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 10,
  },
  timer: {
    fontSize: 72,
    fontWeight: '900',
    color: '#fff',
    marginTop: 24,
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 10,
  },
  stopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 48,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    gap: 10,
  },
  stopBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
  },
  blackout: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  blackoutTimer: {
    fontSize: 72,
    fontWeight: '900',
    color: '#222',
    fontVariant: ['tabular-nums'],
  },
});
