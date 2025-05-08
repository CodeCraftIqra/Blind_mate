
import { Location } from "@/types/navigation-types";

export const getAddressFromCoordinates = async (lat: number, lng: number): Promise<string | null> => {
  try {
    if (!window.google || !window.google.maps) return null;
    
    const geocoder = new window.google.maps.Geocoder();
    
    return new Promise((resolve, reject) => {
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (status === "OK" && results && results[0]) {
          resolve(results[0].formatted_address);
        } else {
          reject(status);
        }
      });
    });
  } catch (error) {
    console.error("Error getting address:", error);
    return null;
  }
};

export const openInGoogleMaps = (currentLocation: Location | null, destination: Location | null, travelMode: google.maps.TravelMode | string, speak: (text: string, callback?: () => void) => void) => {
  if (!currentLocation || !destination) {
    speak("I need both your location and destination to open Google Maps.");
    return;
  }
  
  let url = `https://www.google.com/maps/dir/?api=1`;
  url += `&origin=${currentLocation.lat},${currentLocation.lng}`;
  url += `&destination=${destination.lat},${destination.lng}`;
  
  // Add travel mode
  let mode = "driving"; // default
  
  if (window.google) {
    if (travelMode === google.maps.TravelMode.WALKING) {
      mode = "walking";
    } else if (travelMode === google.maps.TravelMode.TRANSIT) {
      mode = "transit";
    } else if (travelMode === google.maps.TravelMode.DRIVING) {
      mode = "driving";
    }
  } else if (typeof travelMode === "string") {
    if (travelMode === "WALKING") {
      mode = "walking";
    } else if (travelMode === "TRANSIT") {
      mode = "transit";
    }
  }
  
  url += `&travelmode=${mode}`;
  
  speak("Opening Google Maps with directions.");
  window.open(url, '_blank');
};

export const initializeGoogleMaps = (mapsApiKey: string, setMapsLoaded: (loaded: boolean) => void) => {
  // Check if Google Maps API is already loaded
  if (window.google && window.google.maps) {
    console.log("Google Maps API already loaded");
    setMapsLoaded(true);
    return;
  }

  console.log("Loading Google Maps API with key:", mapsApiKey ? "Key provided" : "No key");
  
  // Create and load the Google Maps script
  const script = document.createElement('script');
  script.src = `https://maps.googleapis.com/maps/api/js?key=${mapsApiKey}&libraries=places`;
  script.async = true;
  script.defer = true;
  script.onload = () => {
    console.log("Google Maps API loaded successfully");
    setMapsLoaded(true);
  };
  script.onerror = (error) => {
    console.error("Error loading Google Maps API:", error);
  };
  document.head.appendChild(script);
};

export const generateSimulatedDirections = (destination: string): any[] => {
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
