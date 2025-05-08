
import React from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface ApiKeyInputProps {
  mapsApiKey: string;
  setMapsApiKey: (key: string) => void;
}

const ApiKeyInput = ({ mapsApiKey, setMapsApiKey }: ApiKeyInputProps) => {
  return (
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
  );
};

export default ApiKeyInput;
