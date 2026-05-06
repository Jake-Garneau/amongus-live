import { Audio, InterruptionModeIOS, InterruptionModeAndroid } from 'expo-av';
import { type AVPlaybackSource } from 'expo-av';

const SOUND_FILES: Record<string, AVPlaybackSource> = {
  reactor: require('../../assets/sounds/alarm.wav'),
  lights: require('../../assets/sounds/buzz.wav'),
  meeting: require('../../assets/sounds/bell.wav'),
  dead_body: require('../../assets/sounds/siren.wav'),
};

let currentSound: Audio.Sound | null = null;
let audioModeSet = false;

async function ensureAudioMode() {
  if (audioModeSet) return;
  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      interruptionModeIOS: InterruptionModeIOS.DoNotMix,
      playsInSilentModeIOS: true,
      interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
      shouldDuckAndroid: false,
      playThroughEarpieceAndroid: false,
    });
    audioModeSet = true;
  } catch {
    // audio mode config failed, playback may still work
  }
}

export async function playSound(key: string): Promise<Audio.Sound | null> {
  await stopSound();

  const source = SOUND_FILES[key];

  if (!source) return null;

  try {
    await ensureAudioMode();
    const { sound } = await Audio.Sound.createAsync(source, {
      isLooping: true,
      shouldPlay: true,
      volume: 1.0,
    });

    currentSound = sound;

    return sound;
  } catch {
    return null;
  }
}

export async function stopSound(): Promise<void> {
  if (currentSound) {
    try {
      await currentSound.stopAsync();
      await currentSound.unloadAsync();
    } catch {
      // already unloaded
    }
    currentSound = null;
  }
}
