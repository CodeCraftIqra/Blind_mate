
import React from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSpeech } from '@/contexts/SpeechContext';

interface VoiceActionButtonProps {
  className?: string;
  onClick?: () => void;
}

const VoiceActionButton: React.FC<VoiceActionButtonProps> = ({
  className,
  onClick,
}) => {
  const { isListening, startListening } = useSpeech();

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      startListening();
    }
  };

  return (
    <Button
      className={cn(
        'h-16 w-16 rounded-full shadow-lg',
        isListening ? 'bg-red-500 hover:bg-red-600' : 'bg-blindmate-blue hover:bg-blindmate-darkBlue',
        className
      )}
      onClick={handleClick}
      aria-label={isListening ? 'Listening' : 'Tap to speak'}
    >
      <div className="flex items-center justify-center">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="w-8 h-8"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"
          />
        </svg>
      </div>
    </Button>
  );
};

export default VoiceActionButton;
