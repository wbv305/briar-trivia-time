
export type ViewState = 
  | 'HOME' 
  | 'PROFILES' 
  | 'TRIVIA_MENU' 
  | 'HOST_NAME_ENTRY'
  | 'HOST_SETUP' 
  | 'SOLO_SETUP' 
  | 'SOLO_DURATION'
  | 'LOBBY' 
  | 'JOIN_GAME' 
  | 'GAME_PLAY_HOST'
  | 'GAME_PLAY_CLIENT'
  | 'GAME_PLAY_SOLO';

export type ProfileColor = 
  | 'Pink' | 'Red' | 'Orange' | 'Yellow' 
  | 'Light Green' | 'Dark Green' | 'Light Blue' 
  | 'Dark Blue' | 'Light Purple' | 'Dark Purple' 
  | 'White' | 'Black';

export type Soundtrack = 
  | 'Bell Tower' | 'Chimes' | 'Harp' 
  | 'Piano Riff' | 'Ripples' | 'Twinkle';

export interface UserProfile {
  id: string;
  name: string;
  color: ProfileColor;
  soundtrack: Soundtrack;
}

export type Topic = 'Organelles' | 'Sequences';

export interface Question {
  id: string;
  text: string;
  answer: string;
  options: string[]; // 4 choices
  type: Topic;
}

export interface Player {
  id: string;
  name: string;
  profileId: string; // Links to local profile for visual/audio preference
  score: number;
  hasAnsweredCurrent: boolean;
  isCorrectCurrent: boolean;
  color: ProfileColor;
  soundtrack: Soundtrack;
}

export interface GameState {
  roomCode: string;
  topic: Topic;
  questionCount: number; // 5, 10, 15, 20
  players: Player[];
  currentQuestionIndex: number;
  currentQuestion: Question | null;
  status: 'WAITING' | 'PLAYING' | 'SHOWING_ANSWER' | 'FINISHED';
  winnerId: string | null;
  startTime: number;
}

// Multiplayer Events
export type GameEvent = 
  | { type: 'PLAYER_JOIN'; payload: Player; roomCode: string }
  | { type: 'START_GAME'; payload: { questions: Question[], totalQuestions: number, players: Player[] }; roomCode: string }
  | { type: 'NEXT_QUESTION'; payload: { question: Question, index: number }; roomCode: string }
  | { type: 'PLAYER_ANSWER'; payload: { playerId: string, answer: string }; roomCode: string } 
  | { type: 'ANSWER_RESULT'; payload: { playerId: string, correct: boolean, score: number }; roomCode: string } 
  | { type: 'SHOW_ANSWER'; payload: { correctAnswer: string }; roomCode: string }
  | { type: 'GAME_OVER'; payload: { winnerId: string | null }; roomCode: string };
