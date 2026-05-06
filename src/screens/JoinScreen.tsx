import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

type Props = {
  onJoin: (name: string) => Promise<void>;
};

export default function JoinScreen({ onJoin }: Props) {
  const [name, setName] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  async function handleJoin() {
    const trimmed = name.trim();

    if (!trimmed) {
      setError('Enter a name');

      return;
    }
    setJoining(true);
    setError('');
    try {
      await onJoin(trimmed);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to join');
    } finally {
      setJoining(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>
        <Text style={styles.title}>AMONG US</Text>
        <Text style={styles.subtitle}>LIVE</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter your name"
          placeholderTextColor="#666"
          value={name}
          onChangeText={setName}
          maxLength={20}
          autoCapitalize="none"
          autoCorrect={false}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.button, joining && styles.buttonDisabled]}
          onPress={handleJoin}
          disabled={joining}
        >
          {joining ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.buttonText}>JOIN GAME</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 48,
    fontWeight: '900',
    color: '#e94560',
    letterSpacing: 4,
  },
  subtitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f3460',
    backgroundColor: '#e94560',
    paddingHorizontal: 20,
    paddingVertical: 4,
    marginBottom: 48,
    marginTop: 4,
    overflow: 'hidden',
    borderRadius: 4,
  },
  input: {
    width: '100%',
    maxWidth: 300,
    backgroundColor: '#16213e',
    borderWidth: 2,
    borderColor: '#0f3460',
    borderRadius: 12,
    padding: 16,
    fontSize: 18,
    color: '#fff',
    marginBottom: 16,
    textAlign: 'center',
  },
  error: {
    color: '#e94560',
    marginBottom: 12,
    fontSize: 14,
  },
  button: {
    backgroundColor: '#e94560',
    paddingHorizontal: 48,
    paddingVertical: 16,
    borderRadius: 12,
    minWidth: 200,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 2,
  },
});
