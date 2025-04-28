
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpeech } from '@/contexts/SpeechContext';
import { Button } from '@/components/ui/button';
import VoiceActionButton from '@/components/VoiceActionButton';
import ListeningIndicator from '@/components/ListeningIndicator';
import SpeakingIndicator from '@/components/SpeakingIndicator';

const CurrencyRecognition = () => {
  const { speak, startListening, recognized } = useSpeech();
  const navigate = useNavigate();
  const [cameraActive, setCameraActive] = useState(false);

  useEffect(() => {
    speak("Currency Recognition. Say 'start scanning' to activate the camera and identify currency notes or coins. To go back to the home screen, say 'go back' or 'home'.");
  }, []);

  useEffect(() => {
    if (!recognized) return;

    if (recognized.includes('go back') || recognized.includes('home')) {
      speak("Going back to home screen", () => {
        navigate('/');
      });
    } else if (recognized.includes('start scanning') || recognized.includes('scan')) {
      startScanning();
    }
  }, [recognized]);

  const startScanning = () => {
    setCameraActive(true);
    speak("Starting camera. In the full version, I would now identify Indian currency notes and coins and tell you their value.");
    
    // Simulate currency detection
    setTimeout(() => {
      const currencies = ["10 rupee note", "50 rupee note", "100 rupee note", "500 rupee note", "5 rupee coin"];
      const randomCurrency = currencies[Math.floor(Math.random() * currencies.length)];
      
      speak(`I detected a ${randomCurrency} in your hand. To scan another note, say 'scan again'.`);
      setCameraActive(false);
    }, 3000);
  };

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
          <h1 className="text-3xl font-bold text-blindmate-darkBlue mb-4">Currency Recognition</h1>
          <p className="text-lg text-blindmate-darkGray mb-4">
            Identify Indian currency notes and coins using your camera
          </p>
        </div>

        {cameraActive ? (
          <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden mb-8">
            <div className="absolute inset-0 flex items-center justify-center text-white">
              <div className="text-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 mx-auto mb-4 animate-pulse text-blindmate-lightBlue">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                </svg>
                <p className="text-lg font-medium">Scanning...</p>
                <p className="text-sm text-gray-300">Hold the currency note or coin steady</p>
              </div>
            </div>
          </div>
        ) : (
          <Button 
            className="w-full bg-blindmate-blue hover:bg-blindmate-darkBlue text-lg py-6 mb-8"
            onClick={startScanning}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 mr-2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
            </svg>
            Start Scanning
          </Button>
        )}

        <div className="bg-blindmate-lightGray p-6 rounded-lg">
          <h2 className="text-xl font-semibold text-blindmate-darkBlue mb-4">How to use:</h2>
          <ol className="space-y-2 text-blindmate-darkGray list-decimal pl-5">
            <li>Say "start scanning" or tap the scan button</li>
            <li>Hold the currency note or coin steadily in front of the camera</li>
            <li>The app will identify the denomination and speak it out loud</li>
            <li>To scan another note, say "scan again"</li>
          </ol>
        </div>

        <div className="flex justify-center mt-12">
          <VoiceActionButton className="mx-auto" />
        </div>
      </div>

      <ListeningIndicator />
      <SpeakingIndicator />
    </div>
  );
};

export default CurrencyRecognition;
