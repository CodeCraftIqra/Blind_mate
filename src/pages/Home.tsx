
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpeech } from '@/contexts/SpeechContext';
import FeatureCard from '@/components/FeatureCard';
import VoiceActionButton from '@/components/VoiceActionButton';
import ListeningIndicator from '@/components/ListeningIndicator';
import SpeakingIndicator from '@/components/SpeakingIndicator';
import { Button } from '@/components/ui/button';

const Home = () => {
  const { speak, startListening, recognized, resetRecognized } = useSpeech();
  const navigate = useNavigate();
  const [activeFeature, setActiveFeature] = useState<string | null>(null);

  const features = [
    {
      id: 'navigation',
      title: 'Navigation Assistance',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498 4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 0 0-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0Z" />
        </svg>
      ),
      path: '/navigation',
      keywords: ['navigation', 'directions', 'map', 'navigate', 'guide', 'assistance', 'help me navigate', 'directions']
    },
    {
      id: 'medicine',
      title: 'Medicine Reminders',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10">
          <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" />
        </svg>
      ),
      path: '/medicine',
      keywords: ['medicine', 'reminder', 'medication', 'pill', 'drug', 'prescription', 'reminders', 'medicine reminder']
    },
    {
      id: 'currency',
      title: 'Currency Recognition',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 8.25H9m6 3H9m3 6-3-3h1.5a3 3 0 1 0 0-6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
        </svg>
      ),
      path: '/currency',
      keywords: ['currency', 'money', 'cash', 'rupees', 'notes', 'coins', 'recognition', 'identify']
    },
    {
      id: 'location',
      title: 'Live Location Sharing',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
        </svg>
      ),
      path: '/location',
      keywords: ['location', 'share', 'sharing', 'live', 'track', 'tracking', 'family', 'share location']
    }
  ];

  // Welcome message when component mounts
  useEffect(() => {
    const welcomeMessage = "Hi, I'm Blind-Mate. I'm here to help you. You can say: Navigation Assistance, Medicine Reminders, Currency Recognition, or Live Location Sharing.";
    speak(welcomeMessage, () => {
      setTimeout(() => {
        startListening();
      }, 500);
    });
  }, []);

  // Process speech recognition results
  useEffect(() => {
    if (!recognized) return;

    // Search for a matching feature
    let matchFound = false;
    for (const feature of features) {
      if (feature.keywords.some(keyword => recognized.includes(keyword.toLowerCase()))) {
        setActiveFeature(feature.id);
        
        // Confirm selection via voice
        speak(`Opening ${feature.title}`, () => {
          setTimeout(() => {
            navigate(feature.path);
          }, 1000);
        });
        
        matchFound = true;
        break;
      }
    }

    if (!matchFound) {
      speak("I didn't understand. Please say one of the options: Navigation Assistance, Medicine Reminders, Currency Recognition, or Live Location Sharing.", () => {
        resetRecognized();
        setTimeout(() => {
          startListening();
        }, 500);
      });
    }
  }, [recognized]);

  const handleFeatureClick = (feature: typeof features[0]) => {
    setActiveFeature(feature.id);
    speak(`Opening ${feature.title}`, () => {
      setTimeout(() => {
        navigate(feature.path);
      }, 1000);
    });
  };
  
  // Function to manually trigger welcome message
  const triggerWelcome = () => {
    const welcomeMessage = "Hi, I'm Blind-Mate. I'm here to help you. You can say: Navigation Assistance, Medicine Reminders, Currency Recognition, or Live Location Sharing.";
    speak(welcomeMessage, () => {
      setTimeout(() => {
        startListening();
      }, 500);
    });
  };

  return (
    <div className="min-h-screen bg-blindmate-white p-4 md:p-8">
      <header className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-blindmate-darkBlue mb-2">Blind-Mate</h1>
        <p className="text-lg text-blindmate-darkGray">Your voice-controlled assistant</p>
        <Button 
          variant="outline" 
          onClick={triggerWelcome}
          className="mt-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
          </svg>
          Start Voice Guide
        </Button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        {features.map((feature) => (
          <FeatureCard
            key={feature.id}
            title={feature.title}
            icon={feature.icon}
            isActive={activeFeature === feature.id}
            onClick={() => handleFeatureClick(feature)}
            className="h-48"
          />
        ))}
      </div>

      <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2">
        <VoiceActionButton />
      </div>

      <ListeningIndicator />
      <SpeakingIndicator />
    </div>
  );
};

export default Home;
