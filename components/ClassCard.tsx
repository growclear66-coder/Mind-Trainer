import React from 'react';
import { ClassConfig } from '../types';

interface ClassCardProps {
  config: ClassConfig;
  onClick: () => void;
}

export const ClassCard: React.FC<ClassCardProps> = ({ config, onClick }) => {
  return (
    <button
      onClick={onClick}
      className={`relative overflow-hidden group p-4 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 bg-white border border-gray-100 flex flex-col items-center justify-center h-32 w-full text-center`}
    >
      <div className={`absolute top-0 left-0 w-full h-2 ${config.color}`} />
      <div className="text-4xl mb-2 group-hover:scale-110 transition-transform duration-300">{config.icon}</div>
      <div className="font-bold text-gray-700 text-lg">Class {config.grade}</div>
      <div className="text-xs text-gray-400 mt-1 line-clamp-1">{config.description}</div>
    </button>
  );
};