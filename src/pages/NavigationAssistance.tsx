
import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpeech } from '@/contexts/SpeechContext';
import { Button } from '@/components/ui/button';
import VoiceActionButton from '@/components/VoiceActionButton';
import ListeningIndicator from '@/components/ListeningIndicator';
import SpeakingIndicator from '@/components/SpeakingIndicator';
import { toast } from 'sonner';
import { MapPin, Navigation, ArrowLeft, ArrowRight, Mic, MicOff, Repeat, StopCircle, Map, Route } from 'lucide-react';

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
  maneuver?: string; // Optional maneuver property
}

interface TransportMode {
  mode: google.maps.TravelMode;
  label: string;
  icon: React.ReactNode;
}

const NavigationAssistance = () => {
  const { speak, startListening, stopListening, isListening, recognized, resetRecognized, stopSpeaking } = useSpeech();
  const navigate = useNavigate();
  const mapRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<google.maps.Map | null>(null);
  const directionsRendererRef = useRef<google.maps.DirectionsRenderer | null>(null);

  // State for location and navigation
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
  const [destination, setDestination] = useState<Location | null>(null);
  const [destinationQuery, setDestinationQuery] = useState<string>('');
  const [navigationSteps, setNavigationSteps] = useState<NavigationStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [isLoadingDirections, setIsLoadingDirections] = useState<boolean>(false);
  const [mapsLoaded, setMapsLoaded] = useState<boolean>(false);
  const [continuousListening, setContinuousListening] = useState<boolean>(false);
  const [travelMode, setTravelMode] = useState<google.maps.TravelMode>(google.maps.TravelMode.WALKING);
  const [mapsApiKey, setMapsApiKey] = useState<string>("");
  
  const transportModes: TransportMode[] = [
    { mode: google.maps.TravelMode.WALKING, label: "Walking", icon: <Route className="h-5 w-5" /> },
    { mode: google.maps.TravelMode.DRIVING, label: "Driving", icon: <Navigation className="h-5 w-5" /> },
    { mode: google.maps.TravelMode.TRANSIT, label: "Transit", icon: <Map className="h-5 w-5" /> },
  ];

  // Initialize Google Maps
  useEffect(() => {
    const initializeGoogleMaps = () => {
      // Check if Google Maps API is already loaded
      if (window.google && window.google.maps) {
        setMapsLoaded(true);
        return;
      }

      // Create and load the Google Maps script
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${mapsApiKey}&libraries=places`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        setMapsLoaded(true);
      };
      document.head.appendChild(script);
    };

    if (mapsApiKey) {
      initializeGoogleMaps();
    }
    
    return () => {
      // Clean up if needed
      if (googleMapRef.current) {
        googleMapRef.current = null;
      }
      if (directionsRendererRef.current) {
        directionsRendererRef.current = null;
      }
    };
  }, [mapsApiKey]);

  // Get user's current location and initialize map on component mount
  useEffect(() => {
    // Speak only a brief welcome message
    speak("Navigation assistance ready. Where would you like to go?");
    getCurrentLocation();
  }, []);

  // Initialize map after location is found and maps API is loaded
  useEffect(() => {
    if (currentLocation && mapsLoaded && mapRef.current) {
      initializeMap();
    }
  }, [currentLocation, mapsLoaded]);

  // Process recognized speech
  useEffect(() => {
    if (!recognized) return;

    console.log("Voice command recognized:", recognized);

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
    } else if (recognized.includes('walking') || recognized.includes('by foot') || recognized.includes('on foot')) {
      setTravelMode(google.maps.TravelMode.WALKING);
      if (destination && currentLocation) {
        getDirections(currentLocation, destination, google.maps.TravelMode.WALKING);
      }
      speak("Switching to walking directions.");
    } else if (recognized.includes('driving') || recognized.includes('by car') || recognized.includes('drive')) {
      setTravelMode(google.maps.TravelMode.DRIVING);
      if (destination && currentLocation) {
        getDirections(currentLocation, destination, google.maps.TravelMode.DRIVING);
      }
      speak("Switching to driving directions.");
    } else if (recognized.includes('transit') || recognized.includes('by bus') || recognized.includes('by train')) {
      setTravelMode(google.maps.TravelMode.TRANSIT);
      if (destination && currentLocation) {
        getDirections(currentLocation, destination, google.maps.TravelMode.TRANSIT);
      }
      speak("Switching to public transit directions.");
    } else if (recognized.includes('open in google maps') || recognized.includes('open google maps')) {
      openInGoogleMaps();
    } else if (!isNavigating && !isLoadingDirections) {
      // Capture destination if we're not already navigating
      handleDestinationQuery(recognized);
    }

    // Reset the recognized text
    resetRecognized();

    // If continuous listening is active, restart listening after processing the command
    if (continuousListening && isNavigating) {
      setTimeout(() => {
        startListening();
      }, 1000);
    }
  }, [recognized, navigate]);

  // Manage continuous listening when navigation starts or stops
  useEffect(() => {
    if (isNavigating) {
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
  }, [isNavigating]);

  const initializeMap = () => {
    if (!window.google || !window.google.maps || !currentLocation || !mapRef.current) return;

    const mapOptions: google.maps.MapOptions = {
      center: { lat: currentLocation.lat, lng: currentLocation.lng },
      zoom: 15,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
    };

    const map = new window.google.maps.Map(mapRef.current, mapOptions);
    googleMapRef.current = map;

    // Add marker for current location
    new window.google.maps.Marker({
      position: { lat: currentLocation.lat, lng: currentLocation.lng },
      map,
      title: "Your current location",
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 10,
        fillColor: "#4285F4",
        fillOpacity: 1,
        strokeColor: "white",
        strokeWeight: 2,
      },
    });

    // Initialize directions renderer
    const directionsRenderer = new window.google.maps.DirectionsRenderer({
      map,
      suppressMarkers: false,
      polylineOptions: {
        strokeColor: '#0066ff',
        strokeWeight: 5,
        strokeOpacity: 0.7
      }
    });
    directionsRendererRef.current = directionsRenderer;

    // Get address from coordinates and speak it briefly
    getAddressFromCoordinates(currentLocation.lat, currentLocation.lng)
      .then(address => {
        if (address) {
          speak(`Ready for directions. Where would you like to go?`);
        }
      });
  };

  const updateMapWithDestination = (dest: Location) => {
    if (!googleMapRef.current) return;
    
    // Add marker for destination
    new window.google.maps.Marker({
      position: { lat: dest.lat, lng: dest.lng },
      map: googleMapRef.current,
      title: dest.address || "Your destination",
      animation: window.google.maps.Animation.DROP,
    });

    // Fit both points on the map
    if (currentLocation) {
      const bounds = new window.google.maps.LatLngBounds();
      bounds.extend({ lat: currentLocation.lat, lng: currentLocation.lng });
      bounds.extend({ lat: dest.lat, lng: dest.lng });
      googleMapRef.current.fitBounds(bounds);
    }
  };

  const getDirections = (origin: Location, dest: Location, mode: google.maps.TravelMode = travelMode) => {
    if (!window.google || !directionsRendererRef.current) return;
    
    setTravelMode(mode);
    const directionsService = new window.google.maps.DirectionsService();
    
    directionsService.route(
      {
        origin: { lat: origin.lat, lng: origin.lng },
        destination: { lat: dest.lat, lng: dest.lng },
        travelMode: mode,
      },
      (response, status) => {
        if (status === "OK" && response) {
          directionsRendererRef.current?.setDirections(response);
          
          // Convert Google Directions to our format
          const steps = response.routes[0].legs[0].steps.map((step) => ({
            instruction: step.instructions.replace(/<[^>]*>/g, ''), // Remove HTML tags
            distance: step.distance.text,
            duration: step.duration.text,
            maneuver: step.maneuver || "straight" // Provide a default value if maneuver is undefined
          }));
          
          // Add final step
          steps.push({
            instruction: `You have arrived at your destination, ${dest.address || 'the destination'}`,
            distance: '0 meters',
            duration: '0 minutes',
            maneuver: "arrive"
          });
          
          setNavigationSteps(steps);
          
          // Get overview info
          const route = response.routes[0];
          const leg = route.legs[0];
          const totalDistance = leg.distance?.text || "unknown distance";
          const totalDuration = leg.duration?.text || "unknown time";
          
          finishLoadingDirections(dest.address || 'your destination', steps, totalDistance, totalDuration, mode);
        } else {
          console.error('Directions request failed due to ' + status);
          // Fallback to simulated directions
          const simulatedDirections = generateSimulatedDirections(dest.address || 'destination');
          setNavigationSteps(simulatedDirections);
          finishLoadingDirections(dest.address || 'your destination', simulatedDirections, "5 km", "30 mins", mode);
        }
      }
    );
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      toast.info("Getting your location...");
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setCurrentLocation({ lat: latitude, lng: longitude });
          toast.success("Location found");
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

  const getAddressFromCoordinates = async (lat: number, lng: number): Promise<string | null> => {
    try {
      if (!window.google || !window.google.maps) return null;
      
      const geocoder = new window.google.maps.Geocoder();
      const response = await new Promise<google.maps.GeocoderResponse>((resolve, reject) => {
        geocoder.geocode({ location: { lat, lng } }, (results, status) => {
          if (status === "OK" && results && results[0]) {
            resolve(results);
          } else {
            reject(status);
          }
        });
      });
      
      return response[0].formatted_address;
    } catch (error) {
      console.error("Error getting address:", error);
      return null;
    }
  };

  const handleDestinationQuery = (query: string) => {
    setDestinationQuery(query);
    speak(`Looking for ${query}. Please wait.`);
    setIsLoadingDirections(true);
    
    // Use Google's Geocoding API to find the destination
    if (window.google && window.google.maps) {
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ address: query }, (results, status) => {
        if (status === "OK" && results && results[0]) {
          const location = results[0].geometry.location;
          const destLocation = {
            lat: location.lat(),
            lng: location.lng(),
            address: results[0].formatted_address
          };
          
          setDestination(destLocation);
          
          if (currentLocation) {
            updateMapWithDestination(destLocation);
            getDirections(currentLocation, destLocation, travelMode);
          } else {
            toast.error("Current location not available");
            speak("I couldn't get your current location. Please try again.");
            setIsLoadingDirections(false);
          }
        } else {
          toast.error(`Could not find location: ${query}`);
          speak(`I couldn't find ${query}. Please try a different destination.`);
          setIsLoadingDirections(false);
        }
      });
    } else {
      // Fallback if Google Maps API is not available
      setTimeout(() => {
        const simulatedDestination = {
          lat: (currentLocation?.lat || 0) + 0.01,
          lng: (currentLocation?.lng || 0) + 0.01,
          address: query
        };
        setDestination(simulatedDestination);
        
        if (currentLocation) {
          updateMapWithDestination(simulatedDestination);
          const simulatedDirections = generateSimulatedDirections(query);
          setNavigationSteps(simulatedDirections);
          finishLoadingDirections(query, simulatedDirections, "5 km", "30 mins", travelMode);
        } else {
          toast.error("Current location not available");
          speak("I couldn't get your current location. Please try again.");
          setIsLoadingDirections(false);
        }
      }, 2000);
    }
  };

  const finishLoadingDirections = (
    destination: string, 
    steps: NavigationStep[], 
    totalDistance: string, 
    totalDuration: string,
    mode: google.maps.TravelMode
  ) => {
    setIsLoadingDirections(false);
    setIsNavigating(true);
    setCurrentStepIndex(0);
    
    // Provide concise but useful information
    const transportMode = mode === google.maps.TravelMode.DRIVING
      ? "driving"
      : mode === google.maps.TravelMode.WALKING
        ? "walking"
        : "transit";
    
    speak(`Directions to ${destination} found. Total distance: ${totalDistance}, estimated time by ${transportMode}: ${totalDuration}. Say "open in Google Maps" to navigate with Google Maps app.`, () => {
      // Speak the first instruction after a moment
      setTimeout(() => {
        speak(`First step: ${steps[0].instruction}.`);
      }, 1000);
    });
  };

  const generateSimulatedDirections = (destination: string): NavigationStep[] => {
    // This simulates what would come from the Google Directions API
    return [
      { 
        instruction: "Head north on your current street", 
        distance: "100 meters", 
        duration: "2 minutes",
        maneuver: "straight" 
      },
      { 
        instruction: "Turn right onto Main Street", 
        distance: "200 meters", 
        duration: "3 minutes",
        maneuver: "turn-right" 
      },
      { 
        instruction: "Turn left at the traffic light", 
        distance: "150 meters", 
        duration: "2 minutes",
        maneuver: "turn-left" 
      },
      { 
        instruction: `Your destination ${destination} will be on your right`, 
        distance: "50 meters", 
        duration: "1 minute",
        maneuver: "straight" 
      },
      { 
        instruction: "You have arrived at your destination", 
        distance: "0 meters", 
        duration: "0 minutes",
        maneuver: "arrive"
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
    
    // Reset the map to just show current location
    if (currentLocation && googleMapRef.current && directionsRendererRef.current) {
      directionsRendererRef.current.setDirections({ routes: [] } as google.maps.DirectionsResult);
      googleMapRef.current.setCenter({ lat: currentLocation.lat, lng: currentLocation.lng });
      googleMapRef.current.setZoom(15);
    }
  };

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

  // Open directions in the native Google Maps app or website
  const openInGoogleMaps = () => {
    if (!currentLocation || !destination) {
      speak("I need both your location and destination to open Google Maps.");
      return;
    }
    
    let url = `https://www.google.com/maps/dir/?api=1`;
    url += `&origin=${currentLocation.lat},${currentLocation.lng}`;
    url += `&destination=${destination.lat},${destination.lng}`;
    
    // Add travel mode
    switch (travelMode) {
      case google.maps.TravelMode.DRIVING:
        url += `&travelmode=driving`;
        break;
      case google.maps.TravelMode.WALKING:
        url += `&travelmode=walking`;
        break;
      case google.maps.TravelMode.TRANSIT:
        url += `&travelmode=transit`;
        break;
      default:
        url += `&travelmode=driving`;
    }
    
    speak("Opening Google Maps with directions.");
    window.open(url, '_blank');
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

        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-blindmate-darkBlue mb-4">Navigation Assistance</h1>
          
          {!mapsApiKey ? (
            <div className="mb-6 p-4 bg-blindmate-lightGray rounded-lg">
              <h3 className="text-lg font-medium mb-2">Enter Google Maps API Key</h3>
              <p className="mb-4 text-blindmate-darkGray">To use the navigation feature, please enter your Google Maps API key:</p>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={mapsApiKey} 
                  onChange={(e) => setMapsApiKey(e.target.value)}
                  className="flex-1 px-3 py-2 border rounded-md"
                  placeholder="Enter your Google Maps API key"
                />
                <Button onClick={() => toast.success("API key saved")} disabled={!mapsApiKey}>
                  Save
                </Button>
              </div>
              <p className="mt-2 text-sm text-blindmate-darkGray">
                You can get a Google Maps API key from the <a href="https://console.cloud.google.com/google/maps-apis" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">Google Cloud Console</a>.
              </p>
            </div>
          ) : !isNavigating ? (
            <p className="text-lg text-blindmate-darkGray mb-4">
              Ask for directions to your destination using your voice
            </p>
          ) : (
            <div>
              <p className="text-lg text-blindmate-darkGray mb-4">
                Navigating to: <strong>{destinationQuery}</strong>
                <br />
                Step {currentStepIndex + 1} of {navigationSteps.length}
              </p>
              {/* Transport mode selector */}
              <div className="flex justify-center mb-4 gap-2">
                {transportModes.map((mode) => (
                  <Button
                    key={mode.label}
                    variant={travelMode === mode.mode ? "default" : "outline"}
                    onClick={() => {
                      if (currentLocation && destination) {
                        getDirections(currentLocation, destination, mode.mode);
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
        <div 
          ref={mapRef} 
          className="w-full h-64 rounded-lg mb-6 border border-gray-300 bg-gray-100"
          aria-label="Google Map showing your location and route"
        />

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
            <p className="text-md text-blindmate-darkGray mb-4">
              Estimated time: {navigationSteps[currentStepIndex]?.duration}
            </p>
            
            <Button 
              className="w-full mb-4" 
              onClick={openInGoogleMaps}
            >
              <Navigation className="mr-2 h-5 w-5" />
              Open in Google Maps
            </Button>
            
            <div className="flex flex-col mt-4 space-y-4">
              <h3 className="text-lg font-medium text-blindmate-darkBlue">Voice commands:</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center bg-white p-3 rounded-lg">
                  <ArrowRight className="h-5 w-5 mr-2 text-blindmate-darkBlue" />
                  <span>"Next step"</span>
                </div>
                <div className="flex items-center bg-white p-3 rounded-lg">
                  <ArrowLeft className="h-5 w-5 mr-2 text-blindmate-darkBlue" />
                  <span>"Previous step"</span>
                </div>
                <div className="flex items-center bg-white p-3 rounded-lg">
                  <Repeat className="h-5 w-5 mr-2 text-blindmate-darkBlue" />
                  <span>"Repeat"</span>
                </div>
                <div className="flex items-center bg-white p-3 rounded-lg">
                  <StopCircle className="h-5 w-5 mr-2 text-blindmate-darkBlue" />
                  <span>"Stop navigation"</span>
                </div>
                <div className="flex items-center bg-white p-3 rounded-lg col-span-2">
                  <Navigation className="h-5 w-5 mr-2 text-blindmate-darkBlue" />
                  <span>"Open in Google Maps"</span>
                </div>
              </div>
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
