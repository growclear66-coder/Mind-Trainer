import React, { useState, useEffect } from 'react';
import { BookOpen, Trophy, ArrowRight, Home, Clock, RefreshCw, CheckCircle, XCircle, Brain, Lightbulb, PlayCircle, CheckSquare } from 'lucide-react';
import { GameState, ClassLevel, AppMode, GameType, Question } from './types';
import { CLASSES, MOCK_TEST_COUNT, PRACTICE_BATCH_COUNT } from './constants';
import { generateQuestions } from './services/geminiService';
import { Button } from './components/Button';
import { ClassCard } from './components/ClassCard';
import { Loader } from './components/Loader';
import { ConfettiEffect } from './components/Confetti';
import { BannerAd, InterstitialAd, RewardedAdModal } from './components/AdComponents';

const App: React.FC = () => {
  // State Machine
  const [state, setState] = useState<GameState>({
    currentClass: null,
    mode: 'HOME',
    gameType: 'PRACTICE',
    questions: [],
    currentIndex: 0,
    score: 0,
    isLoading: false,
    userAnswers: {},
    hiddenOptions: {},
    timeRemaining: 0,
    testDuration: 0,
  });

  // UI Selection State (for Select -> Submit flow)
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  // Ad States
  const [showInterstitial, setShowInterstitial] = useState(false);
  const [showRewarded, setShowRewarded] = useState(false);

  // Derived
  const currentQuestion = state.questions[state.currentIndex];
  const isLastQuestion = state.currentIndex === state.questions.length - 1;
  const hasSubmitted = !!state.userAnswers[state.currentIndex];

  // --- ACTIONS ---

  // 1. Select Mode (Practice vs Mock) -> Goes to Class Selection
  const selectGameType = (type: GameType) => {
    setState(prev => ({
      ...prev,
      gameType: type,
      mode: 'CLASS_SELECTION'
    }));
  };

  // 2. Select Class -> Triggers Ad -> Starts Game
  const selectClass = async (grade: ClassLevel) => {
    // Show Interstitial Ad before starting
    setShowInterstitial(true);
    
    setState(prev => ({ ...prev, currentClass: grade, isLoading: true }));
    
    try {
      const isMock = state.gameType === 'MOCK_TEST';
      const count = isMock ? (grade <= 5 ? 10 : 20) : PRACTICE_BATCH_COUNT;
      
      const questions = await generateQuestions(grade, count, isMock);
      
      // Calculate time for mock test
      // Class 1-5: 10 mins (600s), Class 6-10: 20 mins (1200s)
      const duration = grade <= 5 ? 600 : 1200;

      setState(prev => ({
        ...prev,
        questions,
        currentIndex: 0,
        score: 0,
        userAnswers: {},
        hiddenOptions: {},
        timeRemaining: isMock ? duration : 0,
        testDuration: isMock ? duration : 0,
        isLoading: false,
      }));
      // Reset local selection state
      setSelectedOption(null);

    } catch (e) {
      console.error(e);
      setState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const onInterstitialClose = () => {
    setShowInterstitial(false);
    setState(prev => ({ ...prev, mode: 'GAME' }));
  };

  const goHome = () => {
    setState(prev => ({
      ...prev,
      mode: 'HOME',
      currentClass: null,
      questions: [],
      currentIndex: 0,
      score: 0,
      userAnswers: {},
    }));
    setSelectedOption(null);
  };

  // --- GAME LOGIC ---

  const handleOptionSelect = (option: string) => {
    if (hasSubmitted) return;
    setSelectedOption(option);
  };

  const submitAnswer = () => {
    if (!selectedOption || hasSubmitted) return;

    const isCorrect = selectedOption === currentQuestion.correctAnswer;
    
    setState(prev => ({
      ...prev,
      score: isCorrect ? prev.score + 1 : prev.score,
      userAnswers: {
        ...prev.userAnswers,
        [prev.currentIndex]: selectedOption
      }
    }));
  };

  const nextQuestion = () => {
    setSelectedOption(null); // Reset selection for next question

    if (state.currentIndex < state.questions.length - 1) {
      setState(prev => ({ ...prev, currentIndex: prev.currentIndex + 1 }));
    } else {
      if (state.gameType === 'PRACTICE') {
        loadMorePractice();
      } else {
        finishGame();
      }
    }
  };

  const loadMorePractice = async () => {
     if (!state.currentClass) return;
     setState(prev => ({ ...prev, isLoading: true }));
     const newQuestions = await generateQuestions(state.currentClass, PRACTICE_BATCH_COUNT, false);
     setState(prev => ({
       ...prev,
       questions: [...prev.questions, ...newQuestions],
       currentIndex: prev.currentIndex + 1,
       isLoading: false,
     }));
  };

  const finishGame = () => {
    // Show Interstitial after Mock Test
    if (state.gameType === 'MOCK_TEST') setShowInterstitial(true);
    setState(prev => ({ ...prev, mode: 'RESULTS' }));
  };

  const useHint = () => {
    setShowRewarded(true);
  };

  const onHintReward = () => {
    setShowRewarded(false);
    
    // Logic: Hide 2 wrong answers
    const currentQ = state.questions[state.currentIndex];
    const wrongOptions = currentQ.options.filter(o => o !== currentQ.correctAnswer);
    // Shuffle wrong options and take 2
    const toHide = wrongOptions.sort(() => Math.random() - 0.5).slice(0, 2);
    
    setState(prev => ({
      ...prev,
      hiddenOptions: {
        ...prev.hiddenOptions,
        [prev.currentIndex]: toHide
      }
    }));
  };

  // --- TIMER ---
  useEffect(() => {
    let timer: any;
    if (state.mode === 'GAME' && state.gameType === 'MOCK_TEST' && state.timeRemaining > 0 && !state.isLoading && !showInterstitial) {
      timer = setInterval(() => {
        setState(prev => {
          if (prev.timeRemaining <= 1) {
             clearInterval(timer);
             // Auto Submit if time runs out
             return { ...prev, timeRemaining: 0, mode: 'RESULTS' };
          }
          return { ...prev, timeRemaining: prev.timeRemaining - 1 };
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [state.mode, state.gameType, state.timeRemaining, state.isLoading, showInterstitial]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // --- RENDERERS ---

  const renderHome = () => (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 space-y-8 animate-fade-in">
      <div className="text-center space-y-2">
        <div className="bg-white p-4 rounded-full inline-block shadow-lg mb-4">
          <Brain className="w-16 h-16 text-indigo-600" />
        </div>
        <h1 className="text-5xl font-extrabold text-indigo-900 tracking-tight">
          Mind Trainer
        </h1>
        <p className="text-xl text-indigo-600 font-medium">Master Mixed Math!</p>
      </div>

      <div className="w-full max-w-md space-y-4">
        <button 
          onClick={() => selectGameType('PRACTICE')}
          className="w-full group relative flex items-center p-6 bg-white rounded-3xl shadow-xl hover:shadow-2xl transition-all border-b-4 border-blue-100 hover:border-blue-200 active:scale-98"
        >
          <div className="bg-blue-100 p-4 rounded-2xl mr-5 group-hover:bg-blue-200 transition-colors">
            <BookOpen className="w-10 h-10 text-blue-600" />
          </div>
          <div className="text-left">
            <h3 className="text-2xl font-bold text-gray-800">Practice Mode</h3>
            <p className="text-gray-500 font-medium">Unlimited • No Timer</p>
          </div>
          <PlayCircle className="ml-auto w-8 h-8 text-blue-300 group-hover:text-blue-500 transition-colors" />
        </button>

        <button 
          onClick={() => selectGameType('MOCK_TEST')}
          className="w-full group relative flex items-center p-6 bg-white rounded-3xl shadow-xl hover:shadow-2xl transition-all border-b-4 border-purple-100 hover:border-purple-200 active:scale-98"
        >
          <div className="bg-purple-100 p-4 rounded-2xl mr-5 group-hover:bg-purple-200 transition-colors">
            <Trophy className="w-10 h-10 text-purple-600" />
          </div>
          <div className="text-left">
            <h3 className="text-2xl font-bold text-gray-800">Mock Test</h3>
            <p className="text-gray-500 font-medium">Timed Challenge</p>
          </div>
          <ArrowRight className="ml-auto w-8 h-8 text-purple-300 group-hover:text-purple-500 transition-colors" />
        </button>
      </div>
      
      <BannerAd />
    </div>
  );

  const renderClassSelection = () => (
    <div className="pb-20 pt-4 px-4 animate-fade-in max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <button onClick={goHome} className="p-2 hover:bg-white/50 rounded-full transition-colors">
          <ArrowRight className="w-6 h-6 rotate-180 text-gray-700" />
        </button>
        <h2 className="text-2xl font-bold text-gray-800">
          Select Your Class
        </h2>
        <div className="w-8" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
        {CLASSES.map((cls) => (
          <ClassCard 
            key={cls.grade} 
            config={cls} 
            onClick={() => selectClass(cls.grade)} 
          />
        ))}
      </div>
    </div>
  );

  const renderGame = () => {
    if (state.isLoading && state.questions.length === 0) return <Loader text="Preparing your questions..." />;
    if (!currentQuestion) return <div />;

    const isCorrect = state.userAnswers[state.currentIndex] === currentQuestion.correctAnswer;

    return (
      <div className="max-w-2xl mx-auto px-4 h-full flex flex-col pb-24 pt-4">
        {/* Header */}
        <div className="flex justify-between items-center mb-6 bg-white/60 backdrop-blur-sm p-2 rounded-2xl">
          <Button variant="secondary" size="sm" onClick={goHome} className="bg-white/80">
            <XCircle className="w-5 h-5" />
          </Button>
          
          {state.gameType === 'MOCK_TEST' ? (
             <div className={`flex items-center gap-2 font-mono text-xl font-bold px-4 py-2 rounded-xl border-2 ${state.timeRemaining < 60 ? 'text-red-600 border-red-200 bg-red-50' : 'text-indigo-700 border-indigo-100 bg-indigo-50'}`}>
                <Clock className="w-5 h-5" />
                {formatTime(state.timeRemaining)}
             </div>
          ) : (
            <div className="font-bold text-indigo-900 bg-indigo-100 px-4 py-2 rounded-xl">
               Score: {state.score}
            </div>
          )}
        </div>

        {/* Question Card */}
        <div className="bg-white rounded-[2rem] shadow-xl border-b-8 border-gray-100 p-6 md:p-10 mb-6 flex-grow flex flex-col justify-center min-h-[400px] relative overflow-hidden">
           {/* Hint Button */}
           {!hasSubmitted && state.gameType === 'PRACTICE' && (
             <button 
                onClick={useHint}
                disabled={state.hiddenOptions[state.currentIndex]?.length > 0}
                className="absolute top-4 right-4 text-yellow-500 hover:text-yellow-600 transition-transform hover:scale-110 disabled:opacity-50 disabled:scale-100"
             >
               <Lightbulb className={`w-8 h-8 ${state.hiddenOptions[state.currentIndex]?.length > 0 ? 'fill-yellow-100' : 'fill-yellow-400'}`} />
             </button>
           )}

           <div className="mb-8">
             <span className="inline-block bg-gray-100 text-gray-500 font-bold px-3 py-1 rounded-lg text-sm mb-4">
               Question {state.currentIndex + 1}
             </span>
             <h3 className="text-2xl md:text-4xl font-extrabold text-gray-800 leading-tight">
               {currentQuestion.text}
             </h3>
           </div>

           <div className="grid grid-cols-1 gap-3">
             {currentQuestion.options.map((option, idx) => {
               const isSelected = selectedOption === option; // Currently selected by user
               const isSubmittedSelected = state.userAnswers[state.currentIndex] === option; // Final answer stored
               const isCorrectOption = option === currentQuestion.correctAnswer;
               const isHidden = state.hiddenOptions[state.currentIndex]?.includes(option);
               
               if (isHidden) return null;

               let btnStyle = "bg-white border-2 border-gray-200 text-gray-700 shadow-sm";
               let icon = null;
               
               if (hasSubmitted) {
                 // Result Phase
                 if (isCorrectOption) {
                    btnStyle = "bg-green-100 border-green-500 text-green-900 font-bold ring-2 ring-green-200";
                    icon = <CheckCircle className="w-6 h-6 text-green-600" />;
                 }
                 else if (isSubmittedSelected && !isCorrectOption) {
                    btnStyle = "bg-red-50 border-red-400 text-red-900 opacity-70";
                    icon = <XCircle className="w-6 h-6 text-red-500" />;
                 }
                 else btnStyle = "bg-gray-50 border-gray-100 text-gray-400 opacity-60";
               } else {
                 // Selection Phase
                 if (isSelected) {
                    btnStyle = "bg-indigo-50 border-indigo-500 text-indigo-900 font-bold ring-2 ring-indigo-200";
                 } else {
                    btnStyle += " hover:bg-indigo-50 hover:shadow-md cursor-pointer transform hover:-translate-y-0.5 active:scale-[0.98] transition-all";
                 }
               }

               return (
                 <button
                   key={idx}
                   onClick={() => handleOptionSelect(option)}
                   disabled={hasSubmitted}
                   className={`p-5 rounded-2xl text-xl font-bold text-left flex justify-between items-center transition-all duration-200 ${btnStyle}`}
                 >
                   <span>{option}</span>
                   {icon}
                 </button>
               );
             })}
           </div>
        </div>

        {/* Action Buttons: Submit or Next */}
        <div className="h-24">
           {!hasSubmitted ? (
             <Button 
                fullWidth 
                size="lg" 
                onClick={submitAnswer}
                disabled={!selectedOption}
                className="h-16 text-xl shadow-xl shadow-indigo-200 transition-all"
                variant={selectedOption ? 'primary' : 'secondary'}
             >
               Submit Answer
               <CheckSquare className="ml-2 w-6 h-6" />
             </Button>
           ) : (
             <div className="animate-slide-up">
                <Button 
                   fullWidth 
                   size="lg" 
                   onClick={nextQuestion}
                   className="h-16 text-xl shadow-xl shadow-indigo-200"
                >
                  {(state.gameType === 'PRACTICE' && isLastQuestion) ? 'Load More Questions' : (isLastQuestion ? 'Finish Test' : 'Next Question')}
                  <ArrowRight className="ml-2 w-6 h-6" />
                </Button>
             </div>
           )}
        </div>
        
        {state.gameType === 'PRACTICE' && <BannerAd />}
      </div>
    );
  };

  const renderResults = () => {
    const total = state.questions.length;
    const percentage = Math.round((state.score / total) * 100);
    const passed = percentage >= 50;

    return (
      <div className="max-w-md mx-auto text-center px-4 animate-fade-in py-10 min-h-screen flex flex-col justify-center">
        {passed && <ConfettiEffect />}
        
        <div className="bg-white rounded-[2.5rem] p-8 shadow-2xl border-4 border-white/50 relative overflow-hidden">
          <div className={`absolute top-0 left-0 w-full h-32 ${passed ? 'bg-gradient-to-b from-green-100 to-white' : 'bg-gradient-to-b from-orange-100 to-white'}`} />
          
          <div className="relative z-10">
            <div className={`w-32 h-32 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg ${passed ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>
               <Trophy className="w-16 h-16" />
            </div>

            <h2 className="text-4xl font-extrabold text-gray-900 mb-2">
              {passed ? "Amazing Work!" : "Nice Try!"}
            </h2>
            <p className="text-gray-500 text-lg mb-8">
              Class {state.currentClass} • {state.gameType === 'MOCK_TEST' ? 'Mock Test' : 'Practice'}
            </p>

            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-gray-50 p-4 rounded-2xl">
                 <p className="text-sm text-gray-500 font-bold uppercase tracking-wider">Score</p>
                 <p className="text-3xl font-black text-indigo-600">{state.score}/{total}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-2xl">
                 <p className="text-sm text-gray-500 font-bold uppercase tracking-wider">Accuracy</p>
                 <p className={`text-3xl font-black ${passed ? 'text-green-500' : 'text-orange-500'}`}>{percentage}%</p>
              </div>
            </div>

            <div className="space-y-3">
              <Button fullWidth size="lg" onClick={() => selectClass(state.currentClass!)}>
                 <RefreshCw className="w-5 h-5 mr-2" />
                 Play Again
              </Button>
              <Button fullWidth variant="secondary" onClick={goHome}>
                 <Home className="w-5 h-5 mr-2" />
                 Main Menu
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F0F4F8] text-gray-800 font-sans overflow-hidden">
      
      {/* Background Decor */}
      <div className="fixed -top-40 -right-40 w-96 h-96 bg-blue-200/40 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed top-40 -left-20 w-72 h-72 bg-purple-200/40 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-[30rem] h-[30rem] bg-pink-200/30 rounded-full blur-3xl pointer-events-none" />

      {/* Ad Overlays */}
      {showInterstitial && <InterstitialAd onClose={onInterstitialClose} />}
      {showRewarded && <RewardedAdModal onReward={onHintReward} onCancel={() => setShowRewarded(false)} />}

      <div className="relative z-10 w-full h-full">
        {state.mode === 'HOME' && renderHome()}
        {state.mode === 'CLASS_SELECTION' && renderClassSelection()}
        {state.mode === 'GAME' && renderGame()}
        {state.mode === 'RESULTS' && renderResults()}
      </div>

      <style>{`
        .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; }
        .animate-slide-up { animation: slideUp 0.3s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default App;