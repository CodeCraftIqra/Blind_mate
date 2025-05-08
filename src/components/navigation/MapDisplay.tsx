
import React, { useRef, useEffect } from 'react';
import { Location } from '@/types/navigation-types';

interface MapDisplayProps {
  currentLocation: Location | null;
  destination: Location | null;
  mapsLoaded: boolean;
  travelMode: google.maps.TravelMode | string;
  onMapInitialized: (map: google.maps.Map, directionsRenderer: google.maps.DirectionsRenderer) => void;
}

const MapDisplay = ({ 
  currentLocation, 
  destination, 
  mapsLoaded,
  travelMode,
  onMapInitialized 
}: MapDisplayProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<google.maps.Map | null>(null);
  const directionsRendererRef = useRef<google.maps.DirectionsRenderer | null>(null);

  // Initialize map after location is found and maps API is loaded
  useEffect(() => {
    if (currentLocation && mapsLoaded && window.google && mapRef.current && !googleMapRef.current) {
      initializeMap();
    }
  }, [currentLocation, mapsLoaded]);

  // Update directions when destination changes
  useEffect(() => {
    if (destination && currentLocation && googleMapRef.current && directionsRendererRef.current && window.google) {
      updateMapWithDestination(destination);
      getDirections(currentLocation, destination, travelMode);
    }
  }, [destination, travelMode]);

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

    // Pass map and renderer to parent
    if (googleMapRef.current && directionsRendererRef.current) {
      onMapInitialized(googleMapRef.current, directionsRendererRef.current);
    }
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

  const getDirections = (origin: Location, dest: Location, mode: google.maps.TravelMode | string) => {
    if (!window.google || !directionsRendererRef.current) return;
    
    const directionsService = new window.google.maps.DirectionsService();
    let travelMode: google.maps.TravelMode;
    
    // Convert string mode to proper enum if needed
    if (typeof mode === 'string') {
      switch(mode) {
        case 'DRIVING':
          travelMode = google.maps.TravelMode.DRIVING;
          break;
        case 'TRANSIT':
          travelMode = google.maps.TravelMode.TRANSIT;
          break;
        default:
          travelMode = google.maps.TravelMode.WALKING;
      }
    } else {
      travelMode = mode;
    }
    
    directionsService.route(
      {
        origin: { lat: origin.lat, lng: origin.lng },
        destination: { lat: dest.lat, lng: dest.lng },
        travelMode: travelMode,
      },
      (response, status) => {
        if (status === "OK" && response) {
          directionsRendererRef.current?.setDirections(response);
        }
      }
    );
  };

  return (
    <div 
      ref={mapRef} 
      className="w-full h-64 rounded-lg mb-6 border border-gray-300 bg-gray-100"
      aria-label="Google Map showing your location and route"
    />
  );
};

export default MapDisplay;
