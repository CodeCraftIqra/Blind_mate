
// Types for our navigation data
export interface Location {
  lat: number;
  lng: number;
  address?: string;
}

export interface NavigationStep {
  instruction: string;
  distance: string;
  duration: string;
  maneuver?: string; // Optional maneuver property
}

export interface TransportMode {
  mode: google.maps.TravelMode;
  label: string;
  icon: React.ReactNode;
}
