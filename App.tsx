
import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, 
  Users, 
  Plus, 
  Play, 
  Check, 
  X,
  Trophy,
  Monitor,
  User
} from 'lucide-react';
import { 
  ViewState, 
  UserProfile, 
  Topic, 
  GameEvent, 
  Player, 
  Question 
} from './types';
import { COLORS, SOUNDTRACKS, COLOR_MAP, TOPICS, QUESTION_COUNTS } from './constants';
import { audioService } from './services/audioService';
import { generateQuestions } from './services/geminiService';
import { multiplayer } from './services/multiplayerService';

// --- Shared Components ---

const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }> = ({ className, variant = 'primary', ...props }) => {
  const baseStyle = "px-6 py-3 rounded-xl font-bold transition-all transform active:scale-95 shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "bg-indigo-600 text-white hover:bg-indigo-700",
    secondary: "bg-white text-gray-800 border-2 border-gray-200 hover:border-gray-300 hover:bg-gray-50",
    danger: "bg-red-500 text-white hover:bg-red-600"
  };
  
  return (
    <button className={`${baseStyle} ${variants[variant]} ${className || ''}`} {...props} />
  );
};

const BackButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button 
    onClick={onClick}
    className="absolute top-6 left-6 p-3 bg-white rounded-full shadow-lg hover:bg-gray-100 z-50 transition-colors"
  >
    <ArrowLeft className="w-6 h-6 text-gray-700" />
  </button>
);

// --- Extracted View Components to Fix Hook Rules ---

interface JoinGameProps {
  onBack: () => void;
  profiles: UserProfile[];
  setActiveProfileId: (id: string) => void;
  isHost: boolean;
  onReturnToHost: () => void;
  onJoinLocal: (player: Player) => void;
  prefillName?: string;
  setRoomCode: (code: string) => void;
}

const JoinGame: React.FC<JoinGameProps> = ({ 
  onBack, 
  profiles, 
  setActiveProfileId,
  isHost,
  onReturnToHost,
  onJoinLocal,
  prefillName,
  setRoomCode
}) => {
  const [name, setName] = useState(prefillName || '');
  const [code, setCode] = useState('');
  const [joined, setJoined] = useState(false);

  const handleJoin = () => {
    // Sanitize code
    const cleanCode = code.replace(/\s/g, '');

    // Find profile by name
    const profile = profiles.find(p => p.name.trim().toLowerCase() === name.trim().toLowerCase());
    const effectiveProfile = profile || { 
        id: 'guest-' + Date.now(), 
        name: name, 
        color: 'Light Blue', // Default fallback
        soundtrack: 'Chimes'
    };

    const playerObj: Player = {
        id: effectiveProfile.id,
        name: effectiveProfile.name,
        profileId: effectiveProfile.id,
        score: 0,
        hasAnsweredCurrent: false,
        isCorrectCurrent: false,
        color: effectiveProfile.color as any,
        soundtrack: effectiveProfile.soundtrack as any
    };

    setRoomCode(cleanCode);
    multiplayer.broadcast({ type: 'PLAYER_JOIN', payload: playerObj, roomCode: cleanCode });
    onJoinLocal(playerObj); // Update local state for same-tab hosting
    setActiveProfileId(effectiveProfile.id);
    setJoined(true);
  };

  if (joined) {
    return (
        <div className="min-h-screen bg-indigo-900 flex flex-col items-center justify-center text-white relative">
            {/* Back to Host Screen Button for Host */}
            {isHost && (
              <button 
                onClick={onReturnToHost}
                className="absolute top-6 right-6 bg-white text-indigo-900 px-6 py-3 rounded-lg font-bold shadow-lg hover:bg-gray-100 transition-transform active:scale-95"
              >
                Back to Host Screen
              </button>
            )}

            <div className="animate-pulse text-2xl font-bold">Waiting for Host to Start Game...</div>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <BackButton onClick={onBack} />
      <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md">
        <h2 className="text-3xl font-bold mb-8 text-center text-gray-800">Join Game</h2>
        
        <div className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Your Name</label>
                <input 
                    className="w-full p-3 border rounded-xl"
                    placeholder="Enter your profile name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Game Code</label>
                <input 
                    className="w-full p-3 border rounded-xl font-mono text-lg tracking-widest"
                    placeholder="000 000"
                    value={code}
                    onChange={e => setCode(e.target.value)}
                />
            </div>
        </div>
        
        <div className="mt-8 flex justify-end">
            <Button onClick={handleJoin} disabled={!name || code.length < 3}>Join Game</Button>
        </div>
      </div>
    </div>
  );
};

interface NameEntryProps {
  onBack: () => void;
  profiles: UserProfile[];
  setProfiles: (p: UserProfile[]) => void;
  setActiveProfileId: (id: string) => void;
  onContinue: () => void;
  title: string;
}

const NameEntry: React.FC<NameEntryProps> = ({ onBack, profiles, setProfiles, setActiveProfileId, onContinue, title }) => {
  const [entryName, setEntryName] = useState('');
  
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <BackButton onClick={onBack} />
      <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md">
        <h2 className="text-3xl font-bold mb-8 text-center text-gray-800">{title}</h2>
        
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">Enter Name</label>
          <input 
              className="w-full p-3 border rounded-xl"
              value={entryName}
              onChange={e => setEntryName(e.target.value)}
              placeholder="Your Name"
          />
        </div>
        
        <div className="flex justify-end">
            <Button onClick={() => {
                // Match profile
                const p = profiles.find(pr => pr.name.toLowerCase() === entryName.toLowerCase());
                if (p) {
                    setActiveProfileId(p.id);
                } else {
                    const tempId = 'user-'+Date.now();
                    const newP: UserProfile = { 
                      id: tempId, 
                      name: entryName, 
                      color: 'Light Blue', 
                      soundtrack: 'Twinkle' 
                    };
                    setProfiles([...profiles, newP]);
                    setActiveProfileId(tempId);
                }
                onContinue();
            }} disabled={!entryName.trim()}>Continue</Button>
        </div>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  // Navigation State
  const [view, setView] = useState<ViewState>('HOME');
  const [gameMode, setGameMode] = useState<'SOLO' | 'HOST' | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Data State
  const [profiles, setProfiles] = useState<UserProfile[]>(() => {
    const saved = localStorage.getItem('trivia_profiles');
    return saved ? JSON.parse(saved) : [];
  });
  
  // Game Setup State
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<Topic>('Organelles');
  const [selectedQuestionCount, setSelectedQuestionCount] = useState<number>(5);
  const [roomCode, setRoomCode] = useState<string>('');
  
  // Gameplay State (Host & Client)
  const [players, setPlayers] = useState<Player[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [gameStatus, setGameStatus] = useState<'WAITING' | 'PLAYING' | 'SHOWING_ANSWER' | 'FINISHED'>('WAITING');
  const [currentAnswer, setCurrentAnswer] = useState(''); // Used for multiple choice selection
  const [answerLocked, setAnswerLocked] = useState(false);
  const [showingCorrectAnswer, setShowingCorrectAnswer] = useState<string | null>(null);
  const [winnerId, setWinnerId] = useState<string | null>(null);

  // Synchronous State Refs for robust multiplayer logic
  const answeredPlayerIds = useRef<Set<string>>(new Set());
  const roundResolved = useRef<boolean>(false);

  // Derived
  const activeProfile = profiles.find(p => p.id === activeProfileId);
  const currentQuestion = questions[currentQuestionIndex];
  // Helper to determine if I am the host (creator of the room)
  const isHost = gameMode === 'HOST';
  const isHostInstance = isHost && !!roomCode; 

  // Persist profiles
  useEffect(() => {
    localStorage.setItem('trivia_profiles', JSON.stringify(profiles));
  }, [profiles]);

  // Multiplayer Listeners
  useEffect(() => {
    const unsub = multiplayer.subscribe((event: GameEvent) => {
      // Filter events by room code to prevent crossover
      // Note: roomCode state must be set for both Host (during setup) and Client (during join)
      if (roomCode && event.roomCode !== roomCode) {
        return;
      }

      // Logic for Clients (and partially Host to keep sync UI)
      switch (event.type) {
        case 'PLAYER_JOIN':
          setPlayers(prev => {
            if (prev.find(p => p.id === event.payload.id)) return prev;
            return [...prev, event.payload];
          });
          break;
        case 'START_GAME':
          setQuestions(event.payload.questions);
          setPlayers(event.payload.players); // Sync complete player list (including host)
          setGameStatus('PLAYING');
          setCurrentQuestionIndex(0);
          answeredPlayerIds.current.clear();
          roundResolved.current = false;
          if (view === 'LOBBY' || view === 'JOIN_GAME') {
            setView(view === 'LOBBY' ? 'GAME_PLAY_HOST' : 'GAME_PLAY_CLIENT');
          }
          break;
        case 'PLAYER_ANSWER':
          // Only Host cares about receiving answers logic-wise, but we update UI for all
          setPlayers(prev => prev.map(p => 
             p.id === event.payload.playerId ? { ...p, hasAnsweredCurrent: true } : p
          ));
          if (view === 'GAME_PLAY_HOST') {
             // Track Answer Sync
             answeredPlayerIds.current.add(event.payload.playerId);
             handleHostCheckAnswer(event.payload.playerId, event.payload.answer);
          }
          break;
        case 'ANSWER_RESULT':
          // Update score and status
          setPlayers(prev => prev.map(p => 
            p.id === event.payload.playerId 
              ? { ...p, score: event.payload.score, isCorrectCurrent: event.payload.correct } 
              : p
          ));
          
          if (event.payload.correct) {
            // Play sound for the winner (locally if it's me, or generally if host)
            const player = players.find(p => p.id === event.payload.playerId); // Note: might be stale closure, but okay for ID lookup
            if (player) {
               audioService.playTrack(player.soundtrack);
            }
          } else {
             // If it's me who got it wrong
             if (activeProfileId === event.payload.playerId) {
               audioService.playWrong();
               setAnswerLocked(true);
             }
          }
          break;
        case 'SHOW_ANSWER':
          setGameStatus('SHOWING_ANSWER');
          setShowingCorrectAnswer(event.payload.correctAnswer);
          break;
        case 'NEXT_QUESTION':
          setGameStatus('PLAYING');
          setShowingCorrectAnswer(null);
          setCurrentQuestionIndex(event.payload.index);
          setAnswerLocked(false);
          setPlayers(prev => prev.map(p => ({ ...p, hasAnsweredCurrent: false, isCorrectCurrent: false })));
          setCurrentAnswer('');
          answeredPlayerIds.current.clear();
          roundResolved.current = false;
          break;
        case 'GAME_OVER':
          setGameStatus('FINISHED');
          setWinnerId(event.payload.winnerId);
          // Play winner sound
          const winner = players.find(p => p.id === event.payload.winnerId);
          if (winner) audioService.playTrack(winner.soundtrack);
          break;
      }
    });
    return unsub;
  }, [players, view, activeProfileId, roomCode]);


  // Host Logic: Check Answers
  const handleHostCheckAnswer = (playerId: string, answer: string) => {
    // Determine if correct
    const correct = currentQuestion?.answer.trim().toLowerCase() === answer.trim().toLowerCase();
    const player = players.find(p => p.id === playerId);
    
    // Safety check: ensure player exists (although they should)
    if (!player) return;

    if (correct) {
      // Correct Logic
      roundResolved.current = true; // Mark round as resolved so "all wrong" check doesn't fire
      const newScore = player.score + 1;
      
      // Broadcast to clients
      multiplayer.broadcast({ 
        type: 'ANSWER_RESULT', 
        payload: { playerId, correct: true, score: newScore },
        roomCode
      });

      // UPDATE LOCAL HOST STATE (Host doesn't receive own broadcasts)
      setPlayers(prev => prev.map(p => 
        p.id === playerId ? { ...p, score: newScore, isCorrectCurrent: true } : p
      ));
      
      // Wait 3 seconds then next question
      setTimeout(() => {
        handleNextQuestion(playerId); 
      }, 3000);

    } else {
      // Wrong Logic
      multiplayer.broadcast({ 
        type: 'ANSWER_RESULT', 
        payload: { playerId, correct: false, score: player.score },
        roomCode
      });

      // UPDATE LOCAL HOST STATE
      setPlayers(prev => prev.map(p => 
        p.id === playerId ? { ...p, isCorrectCurrent: false } : p
      ));
      
      // Check if everyone is wrong
      // Use Ref for synchronous tracking of who has answered this round
      const totalAnswered = answeredPlayerIds.current.size;
      const totalPlayers = players.length;
      
      if (!roundResolved.current && totalAnswered >= totalPlayers) {
         roundResolved.current = true; // Prevent double firing
         // Everyone answered, all wrong (since roundResolved wasn't true before)
         
         // Show answer then next
         multiplayer.broadcast({ 
             type: 'SHOW_ANSWER', 
             payload: { correctAnswer: currentQuestion?.answer || '' },
             roomCode 
         });
         
         // UPDATE LOCAL HOST STATE
         setGameStatus('SHOWING_ANSWER');
         setShowingCorrectAnswer(currentQuestion?.answer || '');

         setTimeout(() => {
           handleNextQuestion(null);
         }, 3000);
      }
    }
  };

  const handleNextQuestion = (roundWinnerId: string | null) => {
    const nextIndex = currentQuestionIndex + 1;
    if (nextIndex >= questions.length) {
       // Game Over
       // Calculate winner
       const sorted = [...players].sort((a,b) => b.score - a.score);
       // Find absolute winner
       let topPlayer = players[0];
       players.forEach(p => { if(p.score > topPlayer.score) topPlayer = p; });
       
       multiplayer.broadcast({ type: 'GAME_OVER', payload: { winnerId: topPlayer?.id }, roomCode });
       
       // UPDATE LOCAL HOST STATE
       setGameStatus('FINISHED');
       setWinnerId(topPlayer?.id);
    } else {
      multiplayer.broadcast({ 
          type: 'NEXT_QUESTION', 
          payload: { question: questions[nextIndex], index: nextIndex },
          roomCode
      });
      
      // UPDATE LOCAL HOST STATE
      setGameStatus('PLAYING');
      setShowingCorrectAnswer(null);
      setCurrentQuestionIndex(nextIndex);
      setAnswerLocked(false);
      setPlayers(prev => prev.map(p => ({ ...p, hasAnsweredCurrent: false, isCorrectCurrent: false })));
      setCurrentAnswer('');
      
      // Reset Host Refs
      answeredPlayerIds.current.clear();
      roundResolved.current = false;
    }
  };

  const submitAnswer = (selectedOption: string) => {
    if (!currentQuestion) return;

    const isSolo = view === 'GAME_PLAY_SOLO';
    setCurrentAnswer(selectedOption);

    if (isSolo) {
        // Solo Logic
        const correct = currentQuestion.answer.trim().toLowerCase() === selectedOption.trim().toLowerCase();
        const p = players[0];
        if (correct) {
            setPlayers([{...p, score: p.score + 1, isCorrectCurrent: true}]);
            audioService.playTrack(p.soundtrack);
            // Wait 3s then next
            setGameStatus('SHOWING_ANSWER'); // to block input
            setShowingCorrectAnswer(currentQuestion.answer || '');
            
            setTimeout(() => {
                if (currentQuestionIndex + 1 >= questions.length) {
                    setGameStatus('FINISHED');
                    setWinnerId(p.id);
                } else {
                    setCurrentQuestionIndex(prev => prev + 1);
                    setGameStatus('PLAYING');
                    setCurrentAnswer('');
                    setShowingCorrectAnswer(null);
                    setPlayers(prev => prev.map(pl => ({...pl, isCorrectCurrent: false})));
                }
            }, 3000);
        } else {
            // Wrong
            audioService.playWrong();
            setAnswerLocked(true);
            // Immediately show answer
            setShowingCorrectAnswer(currentQuestion.answer || '');
            
            setTimeout(() => {
                if (currentQuestionIndex + 1 >= questions.length) {
                    setGameStatus('FINISHED');
                    setWinnerId(p.id);
                } else {
                    setCurrentQuestionIndex(prev => prev + 1);
                    setGameStatus('PLAYING');
                    setAnswerLocked(false);
                    setCurrentAnswer('');
                    setShowingCorrectAnswer(null);
                    // Crucial: Reset player state so they can answer next Q
                    setPlayers(prev => prev.map(pl => ({...pl, isCorrectCurrent: false})));
                }
            }, 3000);
        }
    } else {
        // Multiplayer Logic
        if (activeProfileId) {
            if (isHostInstance) {
                // I am the HOST playing on the same instance. 
                // BroadcastChannel does NOT send back to sender, so I must handle my own answer manually.
                setAnswerLocked(true);
                answeredPlayerIds.current.add(activeProfileId); // Track local host answer
                handleHostCheckAnswer(activeProfileId, selectedOption);
            } else {
                // Client Logic
                // Send answer to host
                multiplayer.broadcast({ 
                    type: 'PLAYER_ANSWER', 
                    payload: { playerId: activeProfileId, answer: selectedOption },
                    roomCode
                });
                // Lock UI locally until host responds (host will send ANSWER_RESULT)
                setAnswerLocked(true); 
            }
        }
    }
  };

  // --- Views ---

  const renderHome = () => (
    <div className="flex flex-col items-center justify-center min-h-screen bg-blue-100 p-4">
      <h1 className="text-6xl font-extrabold text-purple-500 mb-12 drop-shadow-sm tracking-tight">Trivia Time</h1>
      <div className="flex flex-col gap-6 w-full max-w-md">
        <Button 
            onClick={() => setView('PROFILES')} 
            className="w-full text-xl py-6 bg-blue-600 text-white hover:bg-blue-700 shadow-xl"
        >
          <Users className="w-6 h-6" /> Profiles
        </Button>
        <Button 
            onClick={() => setView('TRIVIA_MENU')} 
            className="w-full text-xl py-6 bg-indigo-600 text-white hover:bg-indigo-700 shadow-xl"
        >
          <Play className="w-6 h-6 fill-current" /> Trivia Time
        </Button>
      </div>
    </div>
  );

  const renderProfiles = () => {
    const createProfile = () => {
      const newProfile: UserProfile = {
        id: Date.now().toString(),
        name: '',
        color: 'White',
        soundtrack: 'Bell Tower'
      };
      setProfiles([newProfile, ...profiles]);
    };

    const updateProfile = (id: string, field: keyof UserProfile, value: any) => {
      setProfiles(profiles.map(p => p.id === id ? { ...p, [field]: value } : p));
    };

    return (
      <div className="min-h-screen bg-gray-50 p-8 pt-20">
        <BackButton onClick={() => setView('HOME')} />
        <h2 className="text-4xl font-bold text-gray-800 mb-8 text-center">Profiles</h2>
        
        <div className="flex flex-col items-center gap-6">
          {profiles.length === 0 && (
             <div className="text-center text-gray-500 mb-4">No profiles yet. Create one to get started!</div>
          )}
          
          <Button onClick={createProfile} variant="secondary" className="mb-8">
            <Plus className="w-5 h-5" /> Create New Profile
          </Button>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-6xl">
            {profiles.map(profile => (
              <div key={profile.id} className={`p-6 rounded-2xl shadow-lg border-t-8 bg-white transition-all hover:shadow-xl ${profile.color ? COLOR_MAP[profile.color].split(' ')[0].replace('bg-', 'border-') : 'border-gray-200'}`}>
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Name</label>
                    <input 
                      type="text" 
                      value={profile.name}
                      onChange={(e) => updateProfile(profile.id, 'name', e.target.value)}
                      placeholder="Enter Name"
                      className="w-full mt-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Color</label>
                    <select 
                      value={profile.color}
                      onChange={(e) => updateProfile(profile.id, 'color', e.target.value)}
                      className="w-full mt-1 p-2 border border-gray-300 rounded-lg bg-white"
                    >
                      {COLORS.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Soundtrack</label>
                    <select 
                      value={profile.soundtrack}
                      onChange={(e) => updateProfile(profile.id, 'soundtrack', e.target.value)}
                      className="w-full mt-1 p-2 border border-gray-300 rounded-lg bg-white"
                    >
                      {SOUNDTRACKS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderTriviaMenu = () => (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <BackButton onClick={() => setView('HOME')} />
      <div className="grid gap-6 w-full max-w-md">
        <Button onClick={() => { 
            setActiveProfileId(null); 
            setGameMode('HOST');
            setView('HOST_NAME_ENTRY'); 
        }} className="py-6 text-xl">Host Game</Button>
        <Button onClick={() => { 
            setGameMode(null); 
            setView('JOIN_GAME'); 
        }} variant="secondary" className="py-6 text-xl">Join Game</Button>
        <Button onClick={() => { 
            setGameMode('SOLO');
            setView('SOLO_SETUP'); 
        }} variant="secondary" className="py-6 text-xl">Play Solo</Button>
      </div>
    </div>
  );

  const renderHostSetup = () => (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <BackButton onClick={() => setView('TRIVIA_MENU')} />
      <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-lg">
        <h2 className="text-3xl font-bold mb-8 text-center text-gray-800">Game Setup</h2>
        
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Select Topic</label>
          <select 
            value={selectedTopic} 
            onChange={(e) => setSelectedTopic(e.target.value as Topic)}
            className="w-full p-4 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-indigo-500 outline-none text-lg"
          >
            {TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div className="flex justify-end">
          <Button onClick={() => setView('SOLO_DURATION')}>Continue</Button>
        </div>
      </div>
    </div>
  );
  
  const renderDurationSelect = () => (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <BackButton onClick={() => setView('HOST_SETUP')} />
      <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-lg">
        <h2 className="text-3xl font-bold mb-8 text-center text-gray-800">Length</h2>
        
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">How many questions?</label>
          <select 
            value={selectedQuestionCount} 
            onChange={(e) => setSelectedQuestionCount(Number(e.target.value))}
            className="w-full p-4 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-indigo-500 outline-none text-lg"
          >
            {QUESTION_COUNTS.map(d => <option key={d} value={d}>{d} Questions</option>)}
          </select>
        </div>

        <div className="flex justify-end">
          <Button disabled={isLoading} onClick={async () => {
             setIsLoading(true);
             try {
                // Generate Code
                const code = Math.floor(100000 + Math.random() * 900000).toString();
                setRoomCode(code);
                
                if (gameMode === 'SOLO') {
                  // SOLO MODE START
                  const qs = await generateQuestions(selectedTopic, selectedQuestionCount);
                  setQuestions(qs);
                  // Setup solo player
                  const p = profiles.find(pr => pr.id === activeProfileId);
                  if (p) {
                      setPlayers([{
                          id: p.id,
                          name: p.name,
                          profileId: p.id,
                          score: 0,
                          hasAnsweredCurrent: false,
                          isCorrectCurrent: false,
                          color: p.color,
                          soundtrack: p.soundtrack
                      }]);
                  }
                  // FIX: Ensure game status is playing so inputs unlock
                  setGameStatus('PLAYING');
                  setCurrentQuestionIndex(0);
                  setView('GAME_PLAY_SOLO');
                } else {
                  // HOST MODE START
                  const qs = await generateQuestions(selectedTopic, selectedQuestionCount);
                  setQuestions(qs);
                  
                  // Initialize Host as a player immediately
                  const hostProfile = profiles.find(pr => pr.id === activeProfileId);
                  if (hostProfile) {
                      const hostPlayer: Player = {
                          id: hostProfile.id,
                          name: hostProfile.name,
                          profileId: hostProfile.id,
                          score: 0,
                          hasAnsweredCurrent: false,
                          isCorrectCurrent: false,
                          color: hostProfile.color,
                          soundtrack: hostProfile.soundtrack
                      };
                      setPlayers([hostPlayer]);
                  } else {
                      setPlayers([]); 
                  }
                  
                  answeredPlayerIds.current.clear(); // Clear ref
                  setView('LOBBY');
                }
             } catch (error) {
                console.error("Failed to generate game", error);
                alert("Failed to start game. Please try again.");
             } finally {
                setIsLoading(false);
             }

          }}>{isLoading ? "Generating..." : "Continue"}</Button>
        </div>
      </div>
    </div>
  );

  const renderLobby = () => (
    <div className="min-h-screen bg-indigo-900 text-white flex flex-col p-6 relative">
      <BackButton onClick={() => setView('TRIVIA_MENU')} />
      
      {/* Top Left Join Button: Only show if the current user (Host) is NOT in the player list, which shouldn't happen now, but good safety */}
      {!players.find(p => p.id === activeProfileId) && (
        <button 
            onClick={() => setView('JOIN_GAME')}
            className="absolute top-6 left-20 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg text-sm font-medium transition"
        >
            Join the Game
        </button>
      )}

      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="text-center mb-12">
          <p className="text-indigo-300 uppercase tracking-widest text-sm font-bold mb-4">Join at Trivia Time</p>
          <div className="text-8xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white to-indigo-200">
            {roomCode.split('').join(' ')}
          </div>
        </div>

        <div className="w-full max-w-4xl">
          <div className="flex flex-wrap justify-center gap-6">
             {players.length === 0 && (
               <div className="text-white/50 animate-pulse">Waiting for players to join...</div>
             )}
             {players.map(p => (
               <div key={p.id} className={`${COLOR_MAP[p.color].split(' ')[0]} text-white px-6 py-3 rounded-full font-bold shadow-lg transform animate-bounce`}>
                 {p.name}
               </div>
             ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end p-6">
        <Button 
            className="text-2xl px-12 py-6 shadow-indigo-500/50"
            disabled={players.length === 0}
            onClick={() => {
                multiplayer.broadcast({ 
                    type: 'START_GAME', 
                    payload: { questions, totalQuestions: questions.length, players }, // Pass synced players
                    roomCode
                });
                // FIX: Update host state locally as broadcast doesn't echo
                setGameStatus('PLAYING');
                setCurrentQuestionIndex(0);
                setView('GAME_PLAY_HOST');
                answeredPlayerIds.current.clear();
                roundResolved.current = false;
            }}
        >
          Start Game
        </Button>
      </div>
    </div>
  );

  const renderGame = () => {
    // Unified Game Render for Host, Client, and Solo
    const isHost = gameMode === 'HOST';
    const isClient = view === 'GAME_PLAY_CLIENT';
    const isSolo = view === 'GAME_PLAY_SOLO';
    
    // Determine my player state for visual feedback
    const myPlayer = players.find(p => p.id === activeProfileId);

    // Navigation buttons for Host toggling between Dashboard and Player View
    const renderHostNav = () => {
      if (isHost && view === 'GAME_PLAY_HOST') {
        return (
          <button 
            onClick={() => setView('GAME_PLAY_CLIENT')}
            className="absolute top-4 right-4 bg-indigo-100 text-indigo-700 px-4 py-2 rounded-lg font-semibold hover:bg-indigo-200 flex items-center gap-2 shadow-sm"
          >
            <User className="w-4 h-4" /> Back to Player Screen
          </button>
        );
      }
      if (isClient && isHostInstance) {
        return (
          <button 
            onClick={() => setView('GAME_PLAY_HOST')}
            className="absolute top-4 right-4 bg-indigo-900 text-white px-4 py-2 rounded-lg font-semibold hover:bg-indigo-800 flex items-center gap-2 shadow-sm"
          >
            <Monitor className="w-4 h-4" /> Back to Host Screen
          </button>
        );
      }
      return null;
    };

    if (gameStatus === 'FINISHED') {
        const winner = players.find(p => p.id === winnerId);
        
        return (
            <div className="min-h-screen bg-indigo-900 text-white flex flex-col items-center justify-center p-6 text-center relative">
                <BackButton onClick={() => setView('HOME')} />
                {renderHostNav()}
                <Trophy className="w-24 h-24 text-yellow-400 mb-6 animate-bounce" />
                <h1 className="text-5xl font-bold mb-4">Game Over!</h1>
                
                {isSolo ? (
                    <div className="text-2xl">
                        You scored {myPlayer?.score || 0} points!
                    </div>
                ) : (
                    <div className="text-2xl">
                        Winner: <span className="font-bold text-yellow-300">{winner?.name || 'Unknown'}</span> with {winner?.score} points!
                    </div>
                )}
            </div>
        );
    }

    // Current Question Display
    return (
        <div className="min-h-screen bg-gray-100 flex flex-col relative">
            {/* Header / HUD */}
            <div className="bg-white p-4 shadow-sm flex justify-between items-center pr-40"> {/* added padding-right for nav button */}
                <div className="font-bold text-gray-500">Q {currentQuestionIndex + 1} / {questions.length}</div>
                {isSolo && <div className="font-bold text-indigo-600">Score: {players[0]?.score}</div>}
            </div>
            
            {renderHostNav()}

            {/* Main Game Area */}
            <div className="flex-1 flex flex-col items-center justify-center p-4">
                {/* Question Card */}
                <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-3xl text-center mb-8">
                    <h3 className="text-2xl font-medium text-gray-800 leading-relaxed">
                        {currentQuestion?.text || "Loading question..."}
                    </h3>
                </div>

                {/* Feedback / Answer Reveal */}
                {(gameStatus === 'SHOWING_ANSWER' || showingCorrectAnswer) && (
                    <div className="mb-8 p-4 bg-yellow-100 text-yellow-800 rounded-lg border border-yellow-300 font-bold text-xl animate-pulse">
                        Correct Answer: {showingCorrectAnswer || currentQuestion?.answer}
                    </div>
                )}

                {/* Interaction Area */}
                {isHost && view === 'GAME_PLAY_HOST' ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 w-full max-w-4xl">
                        {players.map(p => (
                            <div key={p.id} className={`p-4 rounded-xl border-2 flex justify-between items-center ${p.isCorrectCurrent ? 'bg-green-100 border-green-500' : p.hasAnsweredCurrent ? 'bg-gray-100 border-gray-400' : 'bg-white border-gray-200'}`}>
                                <span className="font-bold text-gray-800">{p.name}</span>
                                {p.isCorrectCurrent && <Check className="text-green-600" />}
                                {p.hasAnsweredCurrent && !p.isCorrectCurrent && <X className="text-red-500" />}
                                <span className="text-sm bg-gray-200 px-2 py-1 rounded">{p.score} pts</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    // Client or Solo Answer Area (Multiple Choice)
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-3xl">
                        {currentQuestion?.options?.map((option, idx) => {
                           const isSelected = currentAnswer === option;
                           // Determine if this button should show as Correct (Green)
                           // 1. If global answer is revealed matches option
                           // 2. OR if MY local player status says I am correct (provides immediate feedback)
                           const isCorrect = showingCorrectAnswer === option 
                                          || (gameStatus === 'SHOWING_ANSWER' && option === currentQuestion?.answer)
                                          || (myPlayer?.isCorrectCurrent && option === currentQuestion?.answer);
                                          
                           const isWrongSelection = isSelected && answerLocked;
                           
                           let btnClass = "bg-white border-2 border-indigo-100 text-indigo-900 hover:border-indigo-500 hover:bg-indigo-50";
                           
                           if (isCorrect) {
                               btnClass = "bg-green-500 text-white border-green-600 shadow-md transform scale-105";
                           } else if (isWrongSelection && !myPlayer?.isCorrectCurrent) { // Only show red if NOT correct
                               btnClass = "bg-red-500 text-white border-red-600 opacity-80";
                           } else if (answerLocked || gameStatus !== 'PLAYING') {
                               btnClass = "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed";
                           } else if (activeProfile) {
                               // Custom Profile Color hover effect
                               btnClass = `bg-white border-2 border-gray-200 text-gray-800 ${COLOR_MAP[activeProfile.color].replace('bg-', 'hover:bg-').replace('text-white', '').replace('border-', 'hover:border-')}`;
                           }

                           return (
                               <button
                                   key={idx}
                                   disabled={answerLocked || gameStatus !== 'PLAYING'}
                                   onClick={() => submitAnswer(option)}
                                   className={`p-6 rounded-2xl font-bold text-lg transition-all duration-200 shadow-sm ${btnClass}`}
                               >
                                   {option}
                               </button>
                           );
                        })}
                        
                        {answerLocked && !isSolo && !showingCorrectAnswer && !myPlayer?.isCorrectCurrent && (
                           <div className="col-span-1 md:col-span-2 text-center text-red-500 font-medium mt-4">
                               Incorrect! Wait for the next round.
                           </div>
                        )}
                        {answerLocked && isSolo && !showingCorrectAnswer && !myPlayer?.isCorrectCurrent && (
                            <div className="col-span-1 md:col-span-2 text-center text-red-500 font-medium mt-4">
                                Incorrect!
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
  };

  // View Router
  switch (view) {
    case 'HOME': return renderHome();
    case 'PROFILES': return renderProfiles();
    case 'TRIVIA_MENU': return renderTriviaMenu();
    case 'HOST_NAME_ENTRY': return (
        <NameEntry 
          onBack={() => setView('TRIVIA_MENU')}
          profiles={profiles}
          setProfiles={setProfiles}
          setActiveProfileId={setActiveProfileId}
          onContinue={() => setView('HOST_SETUP')}
          title="Host Information"
        />
    );
    case 'HOST_SETUP': return renderHostSetup();
    case 'SOLO_SETUP': return (
        <NameEntry 
          onBack={() => setView('TRIVIA_MENU')}
          profiles={profiles}
          setProfiles={setProfiles}
          setActiveProfileId={setActiveProfileId}
          onContinue={() => setView('HOST_SETUP')}
          title="Play Solo"
        />
    );
    case 'SOLO_DURATION': return renderDurationSelect();
    case 'LOBBY': return renderLobby();
    case 'JOIN_GAME': return (
        <JoinGame 
            onBack={() => setView('TRIVIA_MENU')}
            profiles={profiles}
            setActiveProfileId={setActiveProfileId}
            isHost={isHostInstance}
            onReturnToHost={() => setView('LOBBY')}
            onJoinLocal={(player) => {
              setPlayers(prev => {
                if (prev.find(p => p.id === player.id)) return prev;
                return [...prev, player];
              });
            }}
            prefillName={activeProfile?.name}
            setRoomCode={setRoomCode}
        />
    );
    case 'GAME_PLAY_HOST':
    case 'GAME_PLAY_CLIENT':
    case 'GAME_PLAY_SOLO':
        return renderGame();
    default: return renderHome();
  }
}
