
import React from 'react';
import { useSpeech } from '@/contexts/SpeechContext';

const SpeakingIndicator = () => {
  const { isSpeaking } = useSpeech();

  if (!isSpeaking) return null;

  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50">
      <div className="bg-blindmate-darkBlue text-blindmate-white px-6 py-3 rounded-full shadow-lg flex items-center space-x-2">
        <div className="flex space-x-1">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="h-3 w-3 bg-blindmate-white rounded-full animate-pulse-slow"
              style={{ animationDelay: `${i * 0.2}s` }}
            />
          ))}
        </div>
        <span className="font-medium">Speaking...</span>
      </div>
    </div>
  );
};

export default SpeakingIndicator;
