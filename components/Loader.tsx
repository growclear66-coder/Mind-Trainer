import React from 'react';
import { Loader2 } from 'lucide-react';

export const Loader: React.FC<{ text?: string }> = ({ text = "Thinking..." }) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 space-y-4">
      <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
      <p className="text-indigo-800 font-semibold animate-pulse">{text}</p>
    </div>
  );
};