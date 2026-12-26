import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { socket, wakeServer } from '../lib/socket.js';

const SLOW_AFTER_MS = 3_000;
const GIVE_UP_AFTER_MS = 90_000;

const Ctx = createContext(null);

export function GameProvider({ children }) {
  const [roomCode, setRoomCode] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [mySocketId, setMySocketId] = useState(null);
  const [revealData, setRevealData] = useState(null);
  const [gameOver, setGameOver] = useState(null);
  const [error, setError] = useState(null);
  const [connecting, setConnecting] = useState(false); // waiting to enter a room
  const [serverWaking, setServerWaking] = useState(false);
  const pendingEntry = useRef(null); // create/join request to send once connected
  const entryTimers = useRef([]);

  const finishEntry = useCallback(() => {
    entryTimers.current.forEach(clearTimeout);
    entryTimers.current = [];
    pendingEntry.current = null;
    setConnecting(false);
    setServerWaking(false);
  }, []);

  useEffect(() => {
    wakeServer();

    socket.on('connect', () => {
      setMySocketId(socket.id);
      if (pendingEntry.current) {
        const { event, payload } = pendingEntry.current;
        pendingEntry.current = null;
        socket.emit(event, payload);
      }
    });
    socket.on('disconnect', () => setMySocketId(null));

    socket.on('room_created', ({ roomCode: code, state }) => {
      finishEntry();
      setRoomCode(code);
      setGameState(state);
    });

    socket.on('room_joined', ({ state }) => {
      finishEntry();
      setRoomCode(state.code);
      setGameState(state);
    });

    socket.on('state_update', ({ state }) => setGameState(state));
    socket.on('game_started', ({ state }) => setGameState(state));
    socket.on('turn_started', ({ state }) => {
      setGameState(state);
      setRevealData(null);
    });

    socket.on('revealed', ({ year, outcomes, card, state }) => {
      setGameState(state);
      setRevealData({ year, outcomes, card });
    });

    socket.on('game_over', ({ winner, reason, state }) => {
      setGameState(state);
      setGameOver({ ...(winner || {}), reason });
    });

    socket.on('player_left', ({ name }) => {
      setError(`${name} left the game`);
      setTimeout(() => setError(null), 3000);
    });

    socket.on('error', ({ message }) => {
      finishEntry();
      setError(message);
      setTimeout(() => setError(null), 3000);
    });

    return () => {
      socket.removeAllListeners();
      entryTimers.current.forEach(clearTimeout);
    };
  }, []);

  const enterRoom = useCallback((event, payload) => {
    finishEntry();
    setError(null);
    setConnecting(true);
    entryTimers.current = [
      setTimeout(() => setServerWaking(true), SLOW_AFTER_MS),
      setTimeout(() => {
        finishEntry();
        socket.disconnect();
        setError("Couldn't reach the game server. Please try again.");
      }, GIVE_UP_AFTER_MS),
    ];
    if (socket.connected) {
      socket.emit(event, payload);
    } else {
      pendingEntry.current = { event, payload };
      socket.connect();
    }
  }, [finishEntry]);

  const createRoom = useCallback((playerName, spotifyId) => {
    enterRoom('create_room', { playerName, spotifyId });
  }, [enterRoom]);

  const joinRoom = useCallback((code, playerName, spotifyId) => {
    enterRoom('join_room', { roomCode: code, playerName, spotifyId });
  }, [enterRoom]);

  const setPlaylist = useCallback((tracks, playlistName) => {
    socket.emit('set_playlist', { roomCode, tracks, playlistName });
  }, [roomCode]);

  const startGame = useCallback(() => {
    socket.emit('start_game', { roomCode });
  }, [roomCode]);

  const lockPlacement = useCallback((position, guess = {}) => {
    socket.emit('lock_placement', {
      roomCode,
      position,
      name: guess.name,
      artist: guess.artist,
    });
  }, [roomCode]);

  const skipCard = useCallback(() => {
    socket.emit('skip_card', { roomCode });
  }, [roomCode]);

  const placeChallenge = useCallback((position) => {
    socket.emit('place_challenge', { roomCode, position });
  }, [roomCode]);

  const passChallenge = useCallback(() => {
    socket.emit('pass_challenge', { roomCode });
  }, [roomCode]);

  const nextTurn = useCallback(() => {
    socket.emit('next_turn', { roomCode });
  }, [roomCode]);

  const myPlayer = gameState?.players.find((p) => p.id === mySocketId);
  const isMyTurn = gameState?.currentPlayerId === mySocketId;
  const isHost = gameState?.hostId === mySocketId;

  return (
    <Ctx.Provider
      value={{
        roomCode,
        gameState,
        mySocketId,
        myPlayer,
        isMyTurn,
        isHost,
        revealData,
        gameOver,
        error,
        connecting,
        serverWaking,
        createRoom,
        joinRoom,
        setPlaylist,
        startGame,
        lockPlacement,
        skipCard,
        placeChallenge,
        passChallenge,
        nextTurn,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useGame() {
  return useContext(Ctx);
}
