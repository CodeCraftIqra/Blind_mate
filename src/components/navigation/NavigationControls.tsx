
import React from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight, Navigation } from 'lucide-react';
import { NavigationStep, TransportMode } from '@/types/navigation-types';
import { openInGoogleMaps } from '@/utils/maps-utils';
import { Location } from '@/types/navigation-types';

interface NavigationControlsProps {
  navigationSteps: NavigationStep[];
  currentStepIndex: number;
  currentLocation: Location | null;
  destination: Location | null;
  travelMode: google.maps.TravelMode | string;
  speak: (text: string, callback?: () => void) => void;
  goToNextStep: () => void;
  goToPreviousStep: () => void;
  transportModes: TransportMode[];
  setTravelMode: (mode: google.maps.TravelMode | string) => void;
  onGetDirections: () => void;
  onStopNavigation: () => void;
  continuousListening: boolean;
  toggleContinuousListening: () => void;
}

const NavigationControls = ({
  navigationSteps,
  currentStepIndex,
  currentLocation,
  destination,
  travelMode,
  speak,
  goToNextStep,
  goToPreviousStep,
  transportModes,
  setTravelMode,
  onGetDirections,
  onStopNavigation,
  continuousListening,
  toggleContinuousListening
}: NavigationControlsProps) => {
  if (navigationSteps.length === 0) return null;
  
  const currentStep = navigationSteps[currentStepIndex];

  const handleOpenGoogleMaps = () => {
    openInGoogleMaps(currentLocation, destination, travelMode, speak);
  };
  
  return (
    <>
      <div className="bg-blindmate-lightGray p-6 rounded-lg mb-8">
        <h2 className="text-xl font-semibold text-blindmate-darkBlue mb-4">Current Direction:</h2>
        <p className="text-lg mb-4">
          {currentStep?.instruction}
        </p>
        <p className="text-md text-blindmate-darkGray mb-2">
          Distance: {currentStep?.distance}
        </p>
        <p className="text-md text-blindmate-darkGray mb-4">
          Estimated time: {currentStep?.duration}
        </p>
        
        <Button 
          className="w-full mb-4" 
          onClick={handleOpenGoogleMaps}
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
              <svg className="h-5 w-5 mr-2 text-blindmate-darkBlue" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 9a7 7 0 1 0 14 0a7 7 0 1 0-14 0"></path><path d="M14.02 17.89a9 9 0 1 0-9.24.11"></path><path d="M12 21v-5"></path><path d="m9 3 3 2 3-2"></path></svg>
              <span>"Repeat"</span>
            </div>
            <div className="flex items-center bg-white p-3 rounded-lg">
              <svg className="h-5 w-5 mr-2 text-blindmate-darkBlue" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><rect x="9" y="9" width="6" height="6"></rect></svg>
              <span>"Stop navigation"</span>
            </div>
            <div className="flex items-center bg-white p-3 rounded-lg col-span-2">
              <Navigation className="h-5 w-5 mr-2 text-blindmate-darkBlue" />
              <span>"Open in Google Maps"</span>
            </div>
          </div>
        </div>
      </div>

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
      
      <div className="flex justify-center mt-8 space-x-4">
        <Button 
          variant="destructive" 
          className="h-16 px-8 text-lg"
          onClick={onStopNavigation}
        >
          Stop Navigation
        </Button>
      </div>
    </>
  );
};

export default NavigationControls;
