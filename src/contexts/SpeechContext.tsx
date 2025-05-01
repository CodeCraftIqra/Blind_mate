
import React, { createContext, useContext, useEffect, useState } from 'react';
import { toast } from 'sonner';

interface SpeechContextType {
  isListening: boolean;
  isSpeaking: boolean;
  startListening: () => void;
  stopListening: () => void;
  speak: (text: string, callback?: () => void) => void;
  stopSpeaking: () => void;
  recognized: string;
  resetRecognized: () => void;
}

const SpeechContext = createContext<SpeechContextType | undefined>(undefined);

export const useSpeech = () => {
  const context = useContext(SpeechContext);
  if (!context) {
    throw new Error('useSpeech must be used within a SpeechProvider');
  }
  return context;
};

export const SpeechProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);
  const [speechSynthesis, setSpeechSynthesis] = useState<SpeechSynthesis | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [recognized, setRecognized] = useState('');
  const [utterance, setUtterance] = useState<SpeechSynthesisUtterance | null>(null);
  const [speakQueue, setSpeakQueue] = useState<Array<{text: string, callback?: () => void}>>([]);
  const [hasUserInteracted, setHasUserInteracted] = useState(false);

  // Initialize speech recognition and synthesis on component mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Web Speech API check
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        // Use our type-safe approach to get the correct constructor
        const SpeechRecognitionConstructor = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (SpeechRecognitionConstructor) {
          const recognitionInstance = new SpeechRecognitionConstructor();
          
          recognitionInstance.continuous = false;
          recognitionInstance.interimResults = false;
          recognitionInstance.lang = 'en-US';
          
          recognitionInstance.onresult = (event: SpeechRecognitionEvent) => {
            const transcript = event.results[0][0].transcript;
            setRecognized(transcript.toLowerCase().trim());
          };
          
          recognitionInstance.onerror = (event: SpeechRecognitionError) => {
            console.error('Speech recognition error', event);
            setIsListening(false);
            toast.error('Failed to recognize speech. Please try again.');
          };
          
          recognitionInstance.onend = () => {
            setIsListening(false);
          };
          
          setRecognition(recognitionInstance);
        }
      } else {
        toast.error('Speech recognition is not supported in this browser.');
      }
      
      if ('speechSynthesis' in window) {
        setSpeechSynthesis(window.speechSynthesis);
      } else {
        toast.error('Text-to-speech is not supported in this browser.');
      }
      
      // Add event listener for any user interaction
      const setInteracted = () => setHasUserInteracted(true);
      window.addEventListener('click', setInteracted);
      window.addEventListener('keydown', setInteracted);
      window.addEventListener('touchstart', setInteracted);
      
      return () => {
        window.removeEventListener('click', setInteracted);
        window.removeEventListener('keydown', setInteracted);
        window.removeEventListener('touchstart', setInteracted);
        stopListening();
        stopSpeaking();
      };
    }
  }, []);

  // Process speak queue when user interacts or when queue changes
  useEffect(() => {
    if (hasUserInteracted && speakQueue.length > 0 && !isSpeaking && speechSynthesis) {
      const { text, callback } = speakQueue[0];
      const newSpeakQueue = [...speakQueue];
      newSpeakQueue.shift();
      setSpeakQueue(newSpeakQueue);
      
      const newUtterance = new SpeechSynthesisUtterance(text);
      
      newUtterance.onend = () => {
        setIsSpeaking(false);
        if (callback) {
          callback();
        }
      };
      
      newUtterance.onerror = (event) => {
        console.error('Speech synthesis error', event);
        setIsSpeaking(false);
        toast.error('Failed to speak. Please try again.');
      };
      
      // Use a slightly lower pitch for a more natural sound
      newUtterance.pitch = 0.9;
      // Use a moderate rate
      newUtterance.rate = 0.9;
      
      setUtterance(newUtterance);
      setIsSpeaking(true);
      speechSynthesis.speak(newUtterance);
    }
  }, [hasUserInteracted, speakQueue, isSpeaking, speechSynthesis]);

  const startListening = () => {
    if (recognition && !isListening) {
      try {
        recognition.start();
        setIsListening(true);
        setRecognized('');
      } catch (error) {
        console.error('Error starting speech recognition:', error);
        toast.error('Failed to start speech recognition.');
      }
    }
  };

  const stopListening = () => {
    if (recognition && isListening) {
      try {
        recognition.stop();
        setIsListening(false);
      } catch (error) {
        console.error('Error stopping speech recognition:', error);
      }
    }
  };

  const speak = (text: string, callback?: () => void) => {
    // Add to queue
    setSpeakQueue(prev => [...prev, { text, callback }]);
    
    // If this is the first interaction and there's no speech ongoing, try to trigger user interaction notification
    if (!hasUserInteracted && !isSpeaking) {
      toast.info('Please tap anywhere on the screen to enable voice features', {
        duration: 5000
      });
    }
  };

  const stopSpeaking = () => {
    if (speechSynthesis) {
      speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const resetRecognized = () => {
    setRecognized('');
  };

  const value = {
    isListening,
    isSpeaking,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    recognized,
    resetRecognized,
  };

  return <SpeechContext.Provider value={value}>{children}</SpeechContext.Provider>;
};
