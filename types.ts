export type ClassLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type AppMode = 'HOME' | 'CLASS_SELECTION' | 'GAME' | 'RESULTS';

export type GameType = 'PRACTICE' | 'MOCK_TEST';

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: string;
  explanation?: string; 
}

export interface GameState {
  currentClass: ClassLevel | null;
  mode: AppMode;
  gameType: GameType; 
  questions: Question[];
  currentIndex: number;
  score: number;
  isLoading: boolean;
  userAnswers: Record<number, string>; // index -> selected option
  hiddenOptions: Record<number, string[]>; // index -> options removed by hint
  timeRemaining: number; 
  testDuration: number;
}

export interface ClassConfig {
  grade: ClassLevel;
  color: string;
  icon: string;
  description: string;
}