import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Users, VenetianMask, ClipboardList, AlertTriangle } from 'lucide-react-native';

import { usePlayer } from './src/hooks/usePlayer';
import { useGameState } from './src/hooks/useGameState';
import { type EventSettings } from './src/lib/types';

import JoinScreen from './src/screens/JoinScreen';
import LobbyScreen from './src/screens/LobbyScreen';
import RoleScreen from './src/screens/RoleScreen';
import TasksScreen from './src/screens/TasksScreen';
import EventsScreen from './src/screens/EventsScreen';
import EventOverlay from './src/screens/EventOverlay';

const Tab = createBottomTabNavigator();

function GameTabs({
  playerId,
  myPlayer,
  players,
  tasks,
  gameState,
  latestEvent,
  clearEvent,
  endEvent,
  onLeave,
  eventSettings,
  lastSabotageEndedAt,
}: {
  playerId: string;
  myPlayer: ReturnType<typeof useGameState>['myPlayer'];
  players: ReturnType<typeof useGameState>['players'];
  tasks: ReturnType<typeof useGameState>['tasks'];
  gameState: ReturnType<typeof useGameState>['gameState'];
  latestEvent: ReturnType<typeof useGameState>['latestEvent'];
  clearEvent: ReturnType<typeof useGameState>['clearEvent'];
  endEvent: ReturnType<typeof useGameState>['endEvent'];
  onLeave: () => Promise<void>;
  eventSettings: EventSettings;
  lastSabotageEndedAt: string | null;
}) {
  const isPlaying = gameState.phase === 'playing';

  return (
    <>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: '#0d0d1a',
            borderTopColor: '#16213e',
            height: 70,
            paddingBottom: 10,
          },
          tabBarActiveTintColor: '#e94560',
          tabBarInactiveTintColor: '#555',
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '700',
            letterSpacing: 1,
          },
        }}
      >
        {!isPlaying ? (
          <Tab.Screen
            name="Lobby"
            options={{
              tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
            }}
          >
            {() => (
              <LobbyScreen
                players={players}
                gameState={gameState}
                myPlayer={myPlayer}
                onLeave={onLeave}
              />
            )}
          </Tab.Screen>
        ) : (
          <Tab.Screen
            name="Role"
            options={{
              tabBarIcon: ({ color, size }) => <VenetianMask color={color} size={size} />,
            }}
          >
            {() =>
              myPlayer ? (
                <RoleScreen
                  myPlayer={myPlayer}
                  players={players}
                  imposterCount={gameState.imposter_count}
                />
              ) : (
                <View style={styles.loading}>
                  <ActivityIndicator color="#e94560" />
                </View>
              )
            }
          </Tab.Screen>
        )}

        <Tab.Screen
          name="Tasks"
          options={{
            tabBarIcon: ({ color, size }) => <ClipboardList color={color} size={size} />,
          }}
        >
          {() => <TasksScreen tasks={tasks} />}
        </Tab.Screen>

        <Tab.Screen
          name="Events"
          options={{
            tabBarIcon: ({ color, size }) => <AlertTriangle color={color} size={size} />,
          }}
        >
          {() => (
            <EventsScreen
              playerId={playerId}
              playerRole={myPlayer?.role ?? 'waiting'}
              eventSettings={eventSettings}
              lastSabotageEndedAt={lastSabotageEndedAt}
            />
          )}
        </Tab.Screen>
      </Tab.Navigator>

      <EventOverlay
        event={latestEvent}
        onDismiss={clearEvent}
        endEvent={endEvent}
        eventSettings={eventSettings}
      />
    </>
  );
}

export default function App() {
  const { playerId, loading, joinGame, leaveGame } = usePlayer();
  const {
    players,
    tasks,
    latestEvent,
    gameState,
    myPlayer,
    clearEvent,
    endEvent,
    lastSabotageEndedAt,
    eventSettings,
  } = useGameState(playerId);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#e94560" />
        <StatusBar style="light" />
      </View>
    );
  }

  if (!playerId) {
    return (
      <SafeAreaProvider>
        <JoinScreen onJoin={joinGame} />
        <StatusBar style="light" />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <GameTabs
          playerId={playerId}
          myPlayer={myPlayer}
          players={players}
          tasks={tasks}
          gameState={gameState}
          latestEvent={latestEvent}
          clearEvent={clearEvent}
          endEvent={endEvent}
          onLeave={leaveGame}
          eventSettings={eventSettings}
          lastSabotageEndedAt={lastSabotageEndedAt}
        />
      </NavigationContainer>
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
