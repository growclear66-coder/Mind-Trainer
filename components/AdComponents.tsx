import React, { useState, useEffect } from 'react';
import { X, Play, Info } from 'lucide-react';
import { Button } from './Button';

// 1. Bottom Banner Ad
export const BannerAd: React.FC = () => (
  <div className="w-full h-16 bg-gray-100 border-t border-gray-200 flex items-center justify-between px-4 fixed bottom-0 left-0 z-40">
    <div className="flex items-center gap-2">
      <div className="bg-yellow-400 text-xs font-bold px-1 rounded">AD</div>
      <span className="text-sm text-gray-500">Learn Coding for Kids!</span>
    </div>
    <Button size="sm" variant="outline" className="h-8 text-xs">Install</Button>
  </div>
);

// 2. Interstitial Ad (Full Screen)
interface InterstitialProps {
  onClose: () => void;
}

export const InterstitialAd: React.FC<InterstitialProps> = ({ onClose }) => {
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center text-white p-6 animate-fade-in">
      <div className="absolute top-4 right-4">
        {countdown > 0 ? (
          <span className="text-gray-400 text-sm">Skip in {countdown}s</span>
        ) : (
          <button onClick={onClose} className="bg-white/20 p-2 rounded-full hover:bg-white/40 transition">
            <X className="w-6 h-6" />
          </button>
        )}
      </div>
      
      <div className="text-center space-y-4">
        <h2 className="text-3xl font-bold text-yellow-400">Super Math Game!</h2>
        <div className="w-64 h-40 bg-gray-800 rounded-xl flex items-center justify-center border-2 border-gray-700">
          <Play className="w-16 h-16 text-gray-600" />
        </div>
        <p className="text-gray-300">Download now and become a genius.</p>
        <Button variant="primary" fullWidth onClick={() => {}}>Download</Button>
      </div>
      <p className="absolute bottom-10 text-xs text-gray-500">Advertisement</p>
    </div>
  );
};

// 3. Rewarded Ad Modal
interface RewardedProps {
  onReward: () => void;
  onCancel: () => void;
}

export const RewardedAdModal: React.FC<RewardedProps> = ({ onReward, onCancel }) => {
  const [watching, setWatching] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (watching) {
      const duration = 2000; // Simulated 2 sec video
      const interval = setInterval(() => {
        setProgress(old => {
          if (old >= 100) {
            clearInterval(interval);
            onReward();
            return 100;
          }
          return old + 5;
        });
      }, duration / 20);
      return () => clearInterval(interval);
    }
  }, [watching, onReward]);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-bounce-short">
        {!watching ? (
          <>
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-bold text-gray-800">Need a Hint?</h3>
              <button onClick={onCancel} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5"/></button>
            </div>
            <p className="text-gray-600 mb-6">Watch a short video to remove 2 incorrect answers.</p>
            <div className="space-y-3">
              <Button fullWidth variant="primary" onClick={() => setWatching(true)}>
                <Play className="w-4 h-4 mr-2" /> Watch Video
              </Button>
              <Button fullWidth variant="secondary" onClick={onCancel}>No thanks</Button>
            </div>
          </>
        ) : (
          <div className="text-center py-6">
            <p className="font-bold text-gray-800 mb-4">Watching Ad...</p>
            <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
              <div 
                className="bg-green-500 h-full transition-all duration-100 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};