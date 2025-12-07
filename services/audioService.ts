import { Soundtrack } from '../types';
import { SOUND_URLS, WRONG_ANSWER_SOUND } from '../constants';

class AudioService {
  private audioCache: Record<string, HTMLAudioElement> = {};

  constructor() {
    // Preload sounds
    Object.values(SOUND_URLS).forEach(url => {
      this.audioCache[url] = new Audio(url);
    });
    this.audioCache['wrong'] = new Audio(WRONG_ANSWER_SOUND);
  }

  playTrack(track: Soundtrack) {
    const url = SOUND_URLS[track];
    if (url && this.audioCache[url]) {
      const audio = this.audioCache[url];
      audio.currentTime = 0;
      audio.play().catch(e => console.warn("Audio play blocked", e));
      
      // Stop after 3 seconds as per requirements
      setTimeout(() => {
        this.fadeOut(audio);
      }, 3000);
    }
  }

  playWrong() {
    const audio = this.audioCache['wrong'];
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(e => console.warn("Audio play blocked", e));
    }
  }

  private fadeOut(audio: HTMLAudioElement) {
    // Simple cut for now as per "play for three seconds"
    audio.pause();
    audio.currentTime = 0;
  }
}

export const audioService = new AudioService();
