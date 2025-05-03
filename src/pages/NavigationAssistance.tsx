
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpeech } from '@/contexts/SpeechContext';
import { Button } from '@/components/ui/button';
import VoiceActionButton from '@/components/VoiceActionButton';
import ListeningIndicator from '@/components/ListeningIndicator';
import SpeakingIndicator from '@/components/SpeakingIndicator';
import { toast } from 'sonner';
import { MapPin, Navigation, ArrowLeft, ArrowRight } from 'lucide-react';

// Types for our navigation data
interface Location {
  lat: number;
  lng: number;
  address?: string;
}

interface NavigationStep {
  instruction: string;
  distance: string;
  duration: string;
}

const NavigationAssistance = () => {
  const { speak, startListening, recognized, stopSpeaking } = useSpeech();
  const navigate = useNavigate();

  // State for location and navigation
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
  const [destination, setDestination] = useState<Location | null>(null);
  const [destinationQuery, setDestinationQuery] = useState<string>('');
  const [navigationSteps, setNavigationSteps] = useState<NavigationStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [isLoadingDirections, setIsLoadingDirections] = useState<boolean>(false);
  
  // Get user's current location on component mount
  useEffect(() => {
    speak("Navigation Assistance. Where would you like to go? To go back to the home screen, say 'go back' or 'home'.");
    getCurrentLocation();
  }, []);

  // Process recognized speech
  useEffect(() => {
    if (!recognized) return;

    if (recognized.includes('go back') || recognized.includes('home')) {
      speak("Going back to home screen", () => {
        navigate('/');
      });
    } else if (recognized.includes('stop navigation')) {
      stopNavigation();
    } else if (recognized.includes('next step') || recognized.includes('next direction')) {
      goToNextStep();
    } else if (recognized.includes('previous step') || recognized.includes('previous direction')) {
      goToPreviousStep();
    } else if (recognized.includes('repeat') || recognized.includes('say again')) {
      repeatCurrentStep();
    } else if (!isNavigating && !isLoadingDirections) {
      // Capture destination if we're not already navigating
      handleDestinationQuery(recognized);
    }
  }, [recognized, navigate]);

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      toast.info("Getting your location...");
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setCurrentLocation({ lat: latitude, lng: longitude });
          toast.success("Location found");
          speak("Your location has been found. Where would you like to go?");
        },
        (error) => {
          console.error("Error getting location:", error);
          toast.error("Could not get your location. Please check your device permissions.");
          speak("I couldn't get your location. Please check if location permissions are enabled on your device.");
        }
      );
    } else {
      toast.error("Geolocation is not supported by this browser.");
      speak("I'm sorry, but your browser doesn't support location services.");
    }
  };

  const handleDestinationQuery = (query: string) => {
    setDestinationQuery(query);
    speak(`Looking for directions to ${query}. Please wait.`);
    setIsLoadingDirections(true);
    
    // In a real implementation, you would call Google's Geocoding API here
    // For this demo, we'll simulate finding a destination
    setTimeout(() => {
      // Simulate getting destination coordinates (this would use Google Geocoding API)
      const simulatedDestination = {
        lat: (currentLocation?.lat || 0) + 0.01,
        lng: (currentLocation?.lng || 0) + 0.01,
        address: query
      };
      setDestination(simulatedDestination);
      
      // Simulate fetching directions (this would use Google Directions API)
      const simulatedDirections = generateSimulatedDirections(query);
      setNavigationSteps(simulatedDirections);
      
      setIsLoadingDirections(false);
      setIsNavigating(true);
      setCurrentStepIndex(0);
      
      speak(`I found directions to ${query}. ${simulatedDirections.length} steps total.`, () => {
        // Speak the first instruction after a moment
        setTimeout(() => {
          speak(`First step: ${simulatedDirections[0].instruction}. Distance: ${simulatedDirections[0].distance}.`);
        }, 1000);
      });
    }, 2000);
  };

  const generateSimulatedDirections = (destination: string): NavigationStep[] => {
    // This simulates what would come from the Google Directions API
    return [
      { 
        instruction: "Head north on your current street", 
        distance: "100 meters", 
        duration: "2 minutes" 
      },
      { 
        instruction: "Turn right onto Main Street", 
        distance: "200 meters", 
        duration: "3 minutes" 
      },
      { 
        instruction: "Turn left at the traffic light", 
        distance: "150 meters", 
        duration: "2 minutes" 
      },
      { 
        instruction: `Your destination ${destination} will be on your right`, 
        distance: "50 meters", 
        duration: "1 minute" 
      },
      { 
        instruction: "You have arrived at your destination", 
        distance: "0 meters", 
        duration: "0 minutes" 
      }
    ];
  };

  const goToNextStep = () => {
    if (currentStepIndex < navigationSteps.length - 1) {
      const nextIndex = currentStepIndex + 1;
      setCurrentStepIndex(nextIndex);
      const step = navigationSteps[nextIndex];
      speak(`${step.instruction}. Distance: ${step.distance}.`);
    } else {
      speak("You have reached the end of the navigation instructions.");
    }
  };

  const goToPreviousStep = () => {
    if (currentStepIndex > 0) {
      const prevIndex = currentStepIndex - 1;
      setCurrentStepIndex(prevIndex);
      const step = navigationSteps[prevIndex];
      speak(`${step.instruction}. Distance: ${step.distance}.`);
    } else {
      speak("This is the first navigation instruction.");
    }
  };

  const repeatCurrentStep = () => {
    if (navigationSteps.length > 0) {
      const step = navigationSteps[currentStepIndex];
      speak(`${step.instruction}. Distance: ${step.distance}.`);
    }
  };

  const stopNavigation = () => {
    setIsNavigating(false);
    setNavigationSteps([]);
    setDestination(null);
    setDestinationQuery('');
    stopSpeaking();
    speak("Navigation stopped. Where would you like to go?");
  };

  return (
    <div className="min-h-screen bg-blindmate-white p-4">
      <div className="max-w-3xl mx-auto">
        <Button
          variant="outline"
          className="mb-6"
          onClick={() => navigate('/')}
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Home
        </Button>

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-blindmate-darkBlue mb-4">Navigation Assistance</h1>
          
          {!isNavigating ? (
            <p className="text-lg text-blindmate-darkGray mb-4">
              Ask for directions to your destination using your voice
            </p>
          ) : (
            <p className="text-lg text-blindmate-darkGray mb-4">
              Navigating to: <strong>{destinationQuery}</strong>
              <br />
              Step {currentStepIndex + 1} of {navigationSteps.length}
            </p>
          )}
        </div>

        {!isNavigating ? (
          <div className="bg-blindmate-lightGray p-6 rounded-lg mb-8">
            <h2 className="text-xl font-semibold text-blindmate-darkBlue mb-4">Example commands:</h2>
            <ul className="space-y-2 text-blindmate-darkGray">
              <li>"Take me to the nearest pharmacy"</li>
              <li>"How do I get to Central Park?"</li>
              <li>"Navigate to 123 Main Street"</li>
              <li>"Take me home"</li>
            </ul>
          </div>
        ) : (
          <div className="bg-blindmate-lightGray p-6 rounded-lg mb-8">
            <h2 className="text-xl font-semibold text-blindmate-darkBlue mb-4">Current Direction:</h2>
            <p className="text-lg mb-4">
              {navigationSteps[currentStepIndex]?.instruction}
            </p>
            <p className="text-md text-blindmate-darkGray mb-2">
              Distance: {navigationSteps[currentStepIndex]?.distance}
            </p>
            <p className="text-md text-blindmate-darkGray">
              Estimated time: {navigationSteps[currentStepIndex]?.duration}
            </p>
            
            <div className="flex flex-col mt-8 space-y-4">
              <h3 className="text-lg font-medium text-blindmate-darkBlue">Voice commands:</h3>
              <ul className="space-y-2 text-blindmate-darkGray">
                <li>"Next step" - Hear the next direction</li>
                <li>"Previous step" - Hear the previous direction</li>
                <li>"Repeat" - Repeat the current direction</li>
                <li>"Stop navigation" - End navigation</li>
              </ul>
            </div>
          </div>
        )}

        {isNavigating && (
          <div className="flex justify-between space-x-4 mb-8">
            <Button 
              className="flex-1 h-16 text-lg" 
              variant="outline"
              onClick={goToPreviousStep}
            >
              <ArrowLeft className="mr-2" />
              Previous Step
            </Button>
            <Button 
              className="flex-1 h-16 text-lg"
              onClick={goToNextStep}
            >
              Next Step
              <ArrowRight className="ml-2" />
            </Button>
          </div>
        )}

        <div className="flex justify-center mt-8 space-x-4">
          {!isNavigating ? (
            <div className="text-center">
              <p className="text-blindmate-darkGray mb-4">Tap the button and speak your destination</p>
              <VoiceActionButton className="mx-auto" />
            </div>
          ) : (
            <Button 
              variant="destructive" 
              className="h-16 px-8 text-lg"
              onClick={stopNavigation}
            >
              Stop Navigation
            </Button>
          )}
        </div>

        {!currentLocation && (
          <div className="flex justify-center mt-8">
            <Button 
              className="flex items-center" 
              onClick={getCurrentLocation}
            >
              <MapPin className="mr-2" />
              Get My Location
            </Button>
          </div>
        )}
      </div>

      <ListeningIndicator />
      <SpeakingIndicator />
    </div>
  );
};

export default NavigationAssistance;
