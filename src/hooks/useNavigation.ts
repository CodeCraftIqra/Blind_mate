import { useState, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { Location, NavigationStep } from '@/types/navigation-types';
import { generateSimulatedDirections } from '@/utils/maps-utils';

export const useNavigation = (speak: (text: string, callback?: () => void) => void) => {
  // State for location and navigation
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
  const [destination, setDestination] = useState<Location | null>(null);
  const [destinationQuery, setDestinationQuery] = useState<string>('');
  const [navigationSteps, setNavigationSteps] = useState<NavigationStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [isLoadingDirections, setIsLoadingDirections] = useState<boolean>(false);
  const [mapsLoaded, setMapsLoaded] = useState<boolean>(false);
  const [travelMode, setTravelMode] = useState<google.maps.TravelMode | string>('WALKING');
  const [mapsApiKey, setMapsApiKey] = useState<string>("");

  const googleMapRef = useRef<google.maps.Map | null>(null);
  const directionsRendererRef = useRef<google.maps.DirectionsRenderer | null>(null);
  
  // Update travel mode when Google Maps API is loaded
  useEffect(() => {
    if (mapsLoaded && window.google) {
      setTravelMode(google.maps.TravelMode.WALKING);
    }
  }, [mapsLoaded]);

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
            getDirections(currentLocation, destLocation, travelMode as google.maps.TravelMode);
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

  const getDirections = (origin: Location, dest: Location, mode: google.maps.TravelMode) => {
    if (!window.google || !directionsRendererRef.current) {
      console.error("Google Maps not loaded or directionsRenderer not initialized");
      return;
    }
    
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

  const finishLoadingDirections = (
    destination: string, 
    steps: NavigationStep[], 
    totalDistance: string, 
    totalDuration: string,
    mode: google.maps.TravelMode | string
  ) => {
    setIsLoadingDirections(false);
    setIsNavigating(true);
    setCurrentStepIndex(0);
    
    // Provide concise but useful information
    let transportMode = "walking";
    
    if (window.google) {
      transportMode = mode === google.maps.TravelMode.DRIVING
        ? "driving"
        : mode === google.maps.TravelMode.WALKING
          ? "walking"
          : "transit";
    }
    
    speak(`Directions to ${destination} found. Total distance: ${totalDistance}, estimated time by ${transportMode}: ${totalDuration}. Say "open in Google Maps" to navigate with Google Maps app.`, () => {
      // Speak the first instruction after a moment
      setTimeout(() => {
        speak(`First step: ${steps[0].instruction}.`);
      }, 1000);
    });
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
    speak("Navigation stopped. Where would you like to go?");
    
    // Reset the map to just show current location
    if (currentLocation && googleMapRef.current && directionsRendererRef.current) {
      directionsRendererRef.current.setDirections({ routes: [] } as google.maps.DirectionsResult);
      googleMapRef.current.setCenter({ lat: currentLocation.lat, lng: currentLocation.lng });
      googleMapRef.current.setZoom(15);
    }
  };
  
  const setMapRefs = (map: google.maps.Map, directionsRenderer: google.maps.DirectionsRenderer) => {
    googleMapRef.current = map;
    directionsRendererRef.current = directionsRenderer;
  };

  return {
    currentLocation,
    setCurrentLocation,
    destination,
    setDestination,
    destinationQuery,
    setDestinationQuery,
    navigationSteps,
    setNavigationSteps,
    currentStepIndex,
    setCurrentStepIndex,
    isNavigating,
    setIsNavigating,
    isLoadingDirections,
    setIsLoadingDirections,
    mapsLoaded,
    setMapsLoaded,
    travelMode,
    setTravelMode,
    mapsApiKey,
    setMapsApiKey,
    googleMapRef,
    directionsRendererRef,
    getCurrentLocation,
    handleDestinationQuery,
    getDirections,
    goToNextStep,
    goToPreviousStep,
    repeatCurrentStep,
    stopNavigation,
    setMapRefs
  };
};
