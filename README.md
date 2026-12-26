# Hitster

A real-time multiplayer music game for 2 to 8 players. Hear a song, guess where it belongs on your timeline, and challenge your friends when you think they got it wrong.

**[Watch the 38-second demo](https://hitster-one-flame.vercel.app/hitster-demo.mp4)** · **[Play it live](https://hitster-one-flame.vercel.app)** (requires Spotify Premium)

[![Two players' screens side by side, showing the year of a song being revealed](docs/demo-preview.png)](https://hitster-one-flame.vercel.app/hitster-demo.mp4)

The demo uses a sample playlist and has no sound.

## How to play

1. One player creates a room, and the others join with a 4-character code.
2. The host picks one of their Spotify playlists, and everyone gets a first card.
3. On your turn, a mystery song plays. Drag it to the right place on your timeline and lock it in.
4. The other players have 12 seconds to challenge you by picking a different spot.
5. The year is revealed, and everyone who placed the song correctly wins the card.

The first player to collect 10 cards wins.

Everyone starts with 2 tokens. Skipping a song or challenging another player costs one, and naming both the song and the artist earns one.

## Technical highlights

- **Real-time play:** Socket.IO keeps every player's screen in sync, from joining the room to the final reveal.
- **Rules run on the server:** the server handles turns, tokens, the challenge timer and scoring. A song's name and year are sent to players only at the reveal.
- **Correct release years:** Spotify gives the year of the album, which is wrong for remasters and "greatest hits" collections. The server looks up each song in MusicBrainz and uses the earliest year it finds.
- **Spotify login without a secret:** sign-in uses the PKCE flow, so no client secret is needed, and songs play on each player's own Spotify device.
- **Handles a sleeping server:** the page wakes the server as soon as it opens, tells players when they need to wait, and lets them try again if it doesn't respond.

## Built with

| Part | Technologies |
| --- | --- |
| Client | React, Vite, Tailwind CSS, dnd-kit |
| Server | Node.js, Express, Socket.IO |
| APIs | Spotify Web API, MusicBrainz |
| Hosting | Vercel (client), Render (server) |

Developed with Claude Code.

## Run it locally

You need Node.js 18 or later, a Spotify Premium account, and an app in the [Spotify developer dashboard](https://developer.spotify.com/dashboard) with `http://127.0.0.1:5173/callback` as a redirect URI.

[`.env.example`](.env.example) lists the settings. Put the client ones in `client/.env` and the server ones in `server/.env`, then start each part in its own terminal:

```bash
cd server
npm install
npm run dev
```

```bash
cd client
npm install
npm run dev
```

Open http://127.0.0.1:5173. Before you start a game, open Spotify on your device so it can play the songs.

---

A personal project inspired by the Hitster card game, and not affiliated with its makers or with Spotify.
