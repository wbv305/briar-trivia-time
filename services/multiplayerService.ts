import { GameEvent } from '../types';

// Using BroadcastChannel to simulate multiplayer across tabs
const CHANNEL_NAME = 'trivia_time_game_channel';

class MultiplayerService {
  private channel: BroadcastChannel;
  private listeners: ((event: GameEvent) => void)[] = [];

  constructor() {
    this.channel = new BroadcastChannel(CHANNEL_NAME);
    this.channel.onmessage = (msg) => {
      this.notifyListeners(msg.data as GameEvent);
    };
  }

  // Send an event to other tabs
  broadcast(event: GameEvent) {
    this.channel.postMessage(event);
  }

  subscribe(callback: (event: GameEvent) => void) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  private notifyListeners(event: GameEvent) {
    this.listeners.forEach(l => l(event));
  }
}

export const multiplayer = new MultiplayerService();
