# Among Us Live

A real-time multiplayer social deduction game built with React Native, Expo, and Supabase. Play with friends in person - some are crewmates completing tasks, others are imposters causing sabotage.

## Features

- **Real-time gameplay** - Live sync across all devices via Supabase
- **Roles** - Random assignment as Crewmate or Imposter
- **Tasks** - Crewmates complete tasks to win
- **Sabotage Events** - Imposters trigger reactor meltdowns, lights out, and more
- **Customizable Settings** - Configure event durations and cooldowns
- **Cross-platform** - iOS, Android, and Web support

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- [Expo Go](https://expo.dev/go) app on your mobile device (for physical device testing)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Create a `.env` file in the project root:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Start the Development Server

```bash
npm start
```

Or use platform-specific commands:

```bash
npm run ios      # iOS simulator
npm run android  # Android emulator
npm run web      # Web browser
npm run tunnel   # Expo tunnel (for testing on different networks)
```

### 4. Play the Game

1. Open the app on your device(s)
2. Enter your name and join
3. Wait in the lobby until everyone joins
4. The host starts the game - roles are assigned secretly
5. **Crewmates**: Complete tasks and watch for suspicious behavior
6. **Imposters**: Sabotage systems and deceive crewmates

## Game Structure

```
src/
├── hooks/
│   ├── useGameState.ts    # Real-time game state management
│   └── usePlayer.ts       # Player session and ID management
├── screens/
│   ├── JoinScreen.tsx     # Name entry and join game
│   ├── LobbyScreen.tsx    # Waiting room, player list
│   ├── RoleScreen.tsx     # View your role and other players
│   ├── TasksScreen.tsx    # Task list for crewmates
│   ├── EventsScreen.tsx   # Trigger and manage events
│   └── EventOverlay.tsx   # Active event notifications
├── lib/
│   ├── types.ts           # TypeScript types
│   └── sounds.ts          # Audio utilities
└── supabase/
    └── config.ts          # Supabase client configuration
```

## Event Types

| Event | Description | Default Duration |
|-------|-------------|------------------|
| Reactor | Critical sabotage - must be fixed | 60s |
| Lights | Lights go out | 15s |
| Meeting | Emergency discussion | 10s |
| Dead Body | Report and investigate | 10s |

## Tech Stack

- **React Native** - Mobile UI framework
- **Expo** - Development platform and build tools
- **Supabase** - Real-time database and backend
- **React Navigation** - Tab-based navigation
- **Expo AV** - Audio playback for alerts

## Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start Expo development server |
| `npm run ios` | Run on iOS simulator |
| `npm run android` | Run on Android emulator |
| `npm run web` | Run in web browser |
| `npm run tunnel` | Start with tunnel mode for external devices |
| `npm run lint` | Run ESLint |

## Playing with Friends

1. **Same Network**: Connect devices to the same WiFi, use `npm start`
2. **Different Networks**: Use `npm run tunnel` and share the QR code/link
3. **One player** acts as the "host" - everyone joins the same game instance

## License

MIT
