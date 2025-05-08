
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpeech } from '@/contexts/SpeechContext';
import { Button } from '@/components/ui/button';
import VoiceActionButton from '@/components/VoiceActionButton';
import ListeningIndicator from '@/components/ListeningIndicator';
import SpeakingIndicator from '@/components/SpeakingIndicator';
import { toast } from 'sonner';
import { MapPin, Navigation, Route, Map, Mic, MicOff } from 'lucide-react';

// Import custom components
import MapDisplay from '@/components/navigation/MapDisplay';
import ApiKeyInput from '@/components/navigation/ApiKeyInput';
import ExampleCommands from '@/components/navigation/ExampleCommands';
import NavigationControls from '@/components/navigation/NavigationControls';

// Import custom hooks and utilities
import { useNavigation } from '@/hooks/useNavigation';
import { initializeGoogleMaps } from '@/utils/maps-utils';
import { TransportMode } from '@/types/navigation-types';

const NavigationAssistance = () => {
  const { speak, startListening, stopListening, isListening, recognized, resetRecognized, stopSpeaking } = useSpeech();
  const navigate = useNavigate();
  const [continuousListening, setContinuousListening] = useState<boolean>(false);

  const navigation = useNavigation(speak);
  const [transportModes, setTransportModes] = useState<TransportMode[]>([]);
  
  // Initialize Google Maps
  useEffect(() => {
    if (navigation.mapsApiKey) {
      initializeGoogleMaps(navigation.mapsApiKey, navigation.setMapsLoaded);
    }
  }, [navigation.mapsApiKey]);

  // Set up transport modes once maps are loaded
  useEffect(() => {
    if (navigation.mapsLoaded && window.google) {
      setTransportModes([
        { mode: google.maps.TravelMode.WALKING, label: "Walking", icon: <Route className="h-5 w-5" /> },
        { mode: google.maps.TravelMode.DRIVING, label: "Driving", icon: <Navigation className="h-5 w-5" /> },
        { mode: google.maps.TravelMode.TRANSIT, label: "Transit", icon: <Map className="h-5 w-5" /> },
      ]);
    }
  }, [navigation.mapsLoaded]);

  // Get user's current location and initialize map on component mount
  useEffect(() => {
    // Speak only a brief welcome message
    speak("Navigation assistance ready. Where would you like to go?");
    navigation.getCurrentLocation();
  }, []);

  // Process recognized speech
  useEffect(() => {
    if (!recognized) return;

    console.log("Voice command recognized:", recognized);

    if (recognized.includes('go back') || recognized.includes('home')) {
      speak("Going back to home screen", () => {
        navigate('/');
      });
    } else if (recognized.includes('stop navigation')) {
      navigation.stopNavigation();
    } else if (recognized.includes('next step') || recognized.includes('next direction')) {
      navigation.goToNextStep();
    } else if (recognized.includes('previous step') || recognized.includes('previous direction')) {
      navigation.goToPreviousStep();
    } else if (recognized.includes('repeat') || recognized.includes('say again')) {
      navigation.repeatCurrentStep();
    } else if (recognized.includes('walking') || recognized.includes('by foot') || recognized.includes('on foot')) {
      if (window.google && navigation.destination && navigation.currentLocation) {
        navigation.setTravelMode(google.maps.TravelMode.WALKING);
        navigation.getDirections(navigation.currentLocation, navigation.destination, google.maps.TravelMode.WALKING);
        speak("Switching to walking directions.");
      }
    } else if (recognized.includes('driving') || recognized.includes('by car') || recognized.includes('drive')) {
      if (window.google && navigation.destination && navigation.currentLocation) {
        navigation.setTravelMode(google.maps.TravelMode.DRIVING);
        navigation.getDirections(navigation.currentLocation, navigation.destination, google.maps.TravelMode.DRIVING);
        speak("Switching to driving directions.");
      }
    } else if (recognized.includes('transit') || recognized.includes('by bus') || recognized.includes('by train')) {
      if (window.google && navigation.destination && navigation.currentLocation) {
        navigation.setTravelMode(google.maps.TravelMode.TRANSIT);
        navigation.getDirections(navigation.currentLocation, navigation.destination, google.maps.TravelMode.TRANSIT);
        speak("Switching to public transit directions.");
      }
    } else if (recognized.includes('open in google maps') || recognized.includes('open google maps')) {
      import('@/utils/maps-utils').then(({ openInGoogleMaps }) => {
        openInGoogleMaps(navigation.currentLocation, navigation.destination, navigation.travelMode, speak);
      });
    } else if (!navigation.isNavigating && !navigation.isLoadingDirections) {
      // Capture destination if we're not already navigating
      navigation.handleDestinationQuery(recognized);
    }

    // Reset the recognized text
    resetRecognized();

    // If continuous listening is active, restart listening after processing the command
    if (continuousListening && navigation.isNavigating) {
      setTimeout(() => {
        startListening();
      }, 1000);
    }
  }, [recognized, navigate, navigation, continuousListening, startListening, resetRecognized, speak]);

  // Manage continuous listening when navigation starts or stops
  useEffect(() => {
    if (navigation.isNavigating) {
      // When navigation starts, enable continuous listening mode
      setContinuousListening(true);
      startListening();
      speak("Voice navigation activated. You can say commands like 'next step', 'open in Google Maps', or change transport mode by saying 'driving', 'walking', or 'transit'.");
    } else {
      // When navigation stops, disable continuous listening
      setContinuousListening(false);
      stopListening();
    }

    return () => {
      // Clean up when component unmounts
      stopListening();
    };
  }, [navigation.isNavigating, startListening, stopListening, speak]);

  // Toggle continuous listening on/off
  const toggleContinuousListening = () => {
    if (continuousListening) {
      setContinuousListening(false);
      stopListening();
      toast.info("Voice commands disabled");
    } else {
      setContinuousListening(true);
      startListening();
      toast.success("Voice commands enabled");
    }
  };

  return (
    <div className="min-h-screen bg-blindmate-white p-4">
      <div className="max-w-3xl mx-auto">
        <Button
          variant="outline"
          className="mb-6"
          onClick={() => navigate('/')}
        >
          <svg className="w-5 h-5 mr-2" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 19-7-7 7-7"></path><path d="M19 12H5"></path></svg>
          Back to Home
        </Button>

        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-blindmate-darkBlue mb-4">Navigation Assistance</h1>
          
          {!navigation.mapsApiKey ? (
            <ApiKeyInput 
              mapsApiKey={navigation.mapsApiKey} 
              setMapsApiKey={navigation.setMapsApiKey} 
            />
          ) : !navigation.isNavigating ? (
            <p className="text-lg text-blindmate-darkGray mb-4">
              Ask for directions to your destination using your voice
            </p>
          ) : (
            <div>
              <p className="text-lg text-blindmate-darkGray mb-4">
                Navigating to: <strong>{navigation.destinationQuery}</strong>
                <br />
                Step {navigation.currentStepIndex + 1} of {navigation.navigationSteps.length}
              </p>
              {/* Transport mode selector */}
              <div className="flex justify-center mb-4 gap-2">
                {transportModes.map((mode) => (
                  <Button
                    key={mode.label}
                    variant={navigation.travelMode === mode.mode ? "default" : "outline"}
                    onClick={() => {
                      if (navigation.currentLocation && navigation.destination) {
                        navigation.getDirections(navigation.currentLocation, navigation.destination, mode.mode);
                      }
                    }}
                    className="flex items-center"
                  >
                    {mode.icon}
                    <span className="ml-2">{mode.label}</span>
                  </Button>
                ))}
              </div>
              
              {/* Voice command status indicator */}
              <div className="flex items-center justify-center mb-4">
                <Button 
                  variant={continuousListening ? "default" : "outline"}
                  className="flex items-center" 
                  onClick={toggleContinuousListening}
                >
                  {continuousListening ? (
                    <>
                      <Mic className="mr-2 h-5 w-5" />
                      Voice Commands Active
                    </>
                  ) : (
                    <>
                      <MicOff className="mr-2 h-5 w-5" />
                      Voice Commands Inactive
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Google Map Container */}
        <MapDisplay 
          currentLocation={navigation.currentLocation}
          destination={navigation.destination}
          mapsLoaded={navigation.mapsLoaded}
          travelMode={navigation.travelMode}
          onMapInitialized={navigation.setMapRefs}
        />

        {!navigation.isNavigating ? (
          <ExampleCommands />
        ) : (
          <NavigationControls 
            navigationSteps={navigation.navigationSteps}
            currentStepIndex={navigation.currentStepIndex}
            currentLocation={navigation.currentLocation}
            destination={navigation.destination}
            travelMode={navigation.travelMode}
            speak={speak}
            goToNextStep={navigation.goToNextStep}
            goToPreviousStep={navigation.goToPreviousStep}
            transportModes={transportModes}
            setTravelMode={navigation.setTravelMode}
            onGetDirections={() => {
              if (navigation.currentLocation && navigation.destination && window.google) {
                navigation.getDirections(
                  navigation.currentLocation, 
                  navigation.destination, 
                  navigation.travelMode as any // Fix for TS2345 error by casting to any
                );
              }
            }}
            onStopNavigation={navigation.stopNavigation}
            continuousListening={continuousListening}
            toggleContinuousListening={toggleContinuousListening}
          />
        )}

        <div className="flex justify-center mt-8 space-x-4">
          {!navigation.isNavigating ? (
            <div className="text-center">
              <p className="text-blindmate-darkGray mb-4">Tap the button and speak your destination</p>
              <VoiceActionButton className="mx-auto" />
            </div>
          ) : null}
        </div>

        {!navigation.currentLocation && (
          <div className="flex justify-center mt-8">
            <Button 
              className="flex items-center" 
              onClick={navigation.getCurrentLocation}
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
