
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpeech } from '@/contexts/SpeechContext';
import { Button } from '@/components/ui/button';
import VoiceActionButton from '@/components/VoiceActionButton';
import ListeningIndicator from '@/components/ListeningIndicator';
import SpeakingIndicator from '@/components/SpeakingIndicator';

const NavigationAssistance = () => {
  const { speak, startListening, recognized } = useSpeech();
  const navigate = useNavigate();

  useEffect(() => {
    speak("Navigation Assistance. Where would you like to go? To go back to the home screen, say 'go back' or 'home'.");
  }, []);

  useEffect(() => {
    if (!recognized) return;

    if (recognized.includes('go back') || recognized.includes('home')) {
      speak("Going back to home screen", () => {
        navigate('/');
      });
    } else if (recognized) {
      // Simulated response for the prototype
      speak(`I'll help you navigate to ${recognized}. In a future version, I'll connect to maps and provide real-time navigation assistance.`);
    }
  }, [recognized, navigate]);

  return (
    <div className="min-h-screen bg-blindmate-white p-4">
      <div className="max-w-3xl mx-auto">
        <Button
          variant="outline"
          className="mb-6"
          onClick={() => navigate('/')}
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Back to Home
        </Button>

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-blindmate-darkBlue mb-4">Navigation Assistance</h1>
          <p className="text-lg text-blindmate-darkGray mb-4">
            Ask for directions to your destination using your voice
          </p>
        </div>

        <div className="bg-blindmate-lightGray p-6 rounded-lg mb-8">
          <h2 className="text-xl font-semibold text-blindmate-darkBlue mb-4">Example commands:</h2>
          <ul className="space-y-2 text-blindmate-darkGray">
            <li>"Take me to the nearest pharmacy"</li>
            <li>"How do I get to Central Park?"</li>
            <li>"Navigate to 123 Main Street"</li>
            <li>"Take me home"</li>
          </ul>
        </div>

        <div className="flex justify-center mt-12">
          <div className="text-center">
            <p className="text-blindmate-darkGray mb-4">Tap the button and speak your destination</p>
            <VoiceActionButton className="mx-auto" />
          </div>
        </div>
      </div>

      <ListeningIndicator />
      <SpeakingIndicator />
    </div>
  );
};

export default NavigationAssistance;
