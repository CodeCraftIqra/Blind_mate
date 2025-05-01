import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpeech } from '@/contexts/SpeechContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import VoiceActionButton from '@/components/VoiceActionButton';
import ListeningIndicator from '@/components/ListeningIndicator';
import SpeakingIndicator from '@/components/SpeakingIndicator';
import { toast } from 'sonner';

interface Contact {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

interface Location {
  latitude: number;
  longitude: number;
  timestamp: number;
  mapLink: string;
}

const LocationSharing = () => {
  const { speak, startListening, recognized, resetRecognized, isListening } = useSpeech();
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [listeningMode, setListeningMode] = useState<'none' | 'name' | 'relation' | 'phone' | 'sharing' | 'mapConfirmation'>('none');
  const [newContact, setNewContact] = useState<Partial<Contact>>({});
  const [isSharing, setIsSharing] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationDetails, setLocationDetails] = useState<string | null>(null);

  useEffect(() => {
    speak("Location Sharing. You can add family contacts or share your live location. To add a contact, say 'add contact'. To share your location, say 'share location'. To go back, say 'go back' or 'home'.");
  }, []);

  useEffect(() => {
    if (!recognized) return;

    if (recognized.includes('go back') || recognized.includes('home')) {
      speak("Going back to home screen", () => {
        navigate('/');
      });
      return;
    }

    if (recognized.includes('add contact') && listeningMode === 'none') {
      speak("What's the name of your contact?", () => {
        setListeningMode('name');
        resetRecognized();
        setTimeout(() => startListening(), 500);
      });
      return;
    }

    if (recognized.includes('share location') && listeningMode === 'none') {
      if (contacts.length === 0) {
        speak("You need to add contacts first before sharing your location. Say 'add contact' to add a family member.");
        setListeningMode('none');
        return;
      }
      
      fetchCurrentLocation();
      
      speak("With whom would you like to share your location? Say the name of the contact.", () => {
        setListeningMode('sharing');
        resetRecognized();
        setTimeout(() => startListening(), 500);
      });
      return;
    }

    if (recognized.includes('get my location')) {
      fetchCurrentLocation();
      return;
    }

    // Added a new case to handle map confirmation
    if (listeningMode === 'mapConfirmation') {
      if (recognized.includes('yes') || recognized.includes('open') || recognized.includes('sure') || recognized.includes('okay')) {
        speak("Opening Google Maps for you.", () => {
          openLocationInMaps();
          // After opening maps, get more detailed location information
          getDetailedLocationInfo();
        });
      } else if (recognized.includes('no') || recognized.includes("don't") || recognized.includes('not')) {
        speak("Okay, I won't open Google Maps. Your location is still captured and ready to share.");
      }
      setListeningMode('none');
      resetRecognized();
      return;
    }

    switch (listeningMode) {
      case 'name':
        setNewContact(prev => ({ ...prev, name: recognized }));
        speak(`What is your relation with ${recognized}?`, () => {
          setListeningMode('relation');
          resetRecognized();
          setTimeout(() => startListening(), 500);
        });
        break;
      case 'relation':
        setNewContact(prev => ({ ...prev, relation: recognized }));
        speak(`What is the phone number for ${newContact.name}?`, () => {
          setListeningMode('phone');
          resetRecognized();
          setTimeout(() => startListening(), 500);
        });
        break;
      case 'phone':
        setNewContact(prev => ({ ...prev, phone: recognized }));
        
        const newContactComplete = {
          id: Date.now().toString(),
          name: newContact.name || 'Unknown',
          relation: newContact.relation || 'Unknown',
          phone: recognized,
        };
        
        setContacts(prev => [...prev, newContactComplete]);
        
        speak(`Contact ${newContact.name} added successfully. Do you want to add another contact or share your location? Say 'add contact', 'share location' or 'go back'.`, () => {
          setListeningMode('none');
          resetRecognized();
          setNewContact({});
        });
        break;
      case 'sharing':
        // Find contact by name
        const contactName = recognized.toLowerCase();
        const contact = contacts.find(c => c.name.toLowerCase().includes(contactName));
        
        if (contact) {
          setSelectedContact(contact);
          setIsSharing(true);

          if (currentLocation) {
            const locationMessage = `Your current location is captured successfully. I've created a link to Google Maps at latitude ${currentLocation.latitude.toFixed(6)} and longitude ${currentLocation.longitude.toFixed(6)}. This location would be shared with ${contact.name}. Would you like me to open Google Maps for you?`;
            speak(locationMessage, () => {
              setListeningMode('mapConfirmation');
              resetRecognized();
              setTimeout(() => startListening(), 500);
            });
          } else {
            speak("Trying to get your current location.", () => {
              fetchCurrentLocation(() => {
                if (currentLocation) {
                  speak(`Your location has been captured successfully and is ready to share with ${contact.name}. Would you like me to open Google Maps for you?`, () => {
                    setListeningMode('mapConfirmation');
                    resetRecognized();
                    setTimeout(() => startListening(), 500);
                  });
                }
              });
            });
          }
        } else {
          speak(`I couldn't find a contact named ${recognized}. Please try again with one of these names: ${contacts.map(c => c.name).join(', ')}.`);
          setTimeout(() => startListening(), 500);
        }
        break;
      default:
        if (isSharing && recognized.includes('stop sharing')) {
          setIsSharing(false);
          setSelectedContact(null);
          speak("Location sharing stopped.");
        } else if (!['add contact', 'share location', 'get my location'].some(cmd => recognized.includes(cmd))) {
          speak("I didn't understand. You can say 'add contact' to add a family member, 'share location' to share your location, 'get my location' to update your current location, or 'go back' to return to the home screen.");
          resetRecognized();
        }
    }
  }, [recognized, listeningMode]);

  const fetchCurrentLocation = (callback?: () => void) => {
    if (navigator.geolocation) {
      speak("Getting your current location. Please wait a moment.");
      setLocationError(null);
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const timestamp = position.timestamp;
          const mapLink = `https://www.google.com/maps?q=${latitude},${longitude}`;
          
          setCurrentLocation({
            latitude,
            longitude,
            timestamp,
            mapLink
          });
          
          if (!isSharing) {
            speak(`Your location has been captured successfully. The coordinates are latitude ${latitude.toFixed(6)} and longitude ${longitude.toFixed(6)}. A Google Maps link has been generated. Would you like me to open Google Maps for you?`, () => {
              setListeningMode('mapConfirmation');
              resetRecognized();
              setTimeout(() => startListening(), 500);
            });
          }
          
          if (callback) callback();
        },
        (error) => {
          const errorMessage = getGeolocationErrorMessage(error);
          setLocationError(errorMessage);
          toast.error(errorMessage);
          speak(`Error getting your location: ${errorMessage}. Please make sure location services are enabled on your device.`);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0
        }
      );
    } else {
      const errorMsg = "Geolocation is not supported by this browser.";
      setLocationError(errorMsg);
      toast.error(errorMsg);
      speak(errorMsg);
    }
  };

  // Add a new function to get detailed location information
  const getDetailedLocationInfo = async () => {
    if (!currentLocation) return;
    
    try {
      speak("Getting detailed location information. Please wait.");
      
      const { latitude, longitude } = currentLocation;
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
      );
      
      if (!response.ok) {
        throw new Error("Failed to fetch location details");
      }
      
      const data = await response.json();
      
      if (data && data.display_name) {
        const details = data.display_name;
        setLocationDetails(details);
        
        // Speak the location details
        speak(`Your current location is ${details}.`);
      } else {
        speak("I couldn't get detailed information about your location.");
      }
    } catch (error) {
      console.error("Error fetching location details:", error);
      speak("I'm sorry, I couldn't get detailed information about your location.");
    }
  };

  const getGeolocationErrorMessage = (error: GeolocationPositionError): string => {
    switch (error.code) {
      case error.PERMISSION_DENIED:
        return "Location permission was denied by the user.";
      case error.POSITION_UNAVAILABLE:
        return "Location information is unavailable.";
      case error.TIMEOUT:
        return "The request to get user location timed out.";
      default:
        return "An unknown error occurred while trying to get location.";
    }
  };

  const handleAddContact = () => {
    speak("What's the name of your contact?", () => {
      setListeningMode('name');
      resetRecognized();
      setTimeout(() => startListening(), 500);
    });
  };

  const handleShareLocation = () => {
    if (contacts.length === 0) {
      speak("You need to add contacts first before sharing your location. Please add a contact.");
      return;
    }
    
    fetchCurrentLocation();
    setListeningMode('sharing');
    speak("With whom would you like to share your location? Say the name of the contact.", () => {
      resetRecognized();
      setTimeout(() => startListening(), 500);
    });
  };

  const handleGetLocation = () => {
    fetchCurrentLocation();
  };

  const openLocationInMaps = () => {
    if (currentLocation) {
      window.open(currentLocation.mapLink, '_blank');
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
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Back to Home
        </Button>

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-blindmate-darkBlue mb-4">Live Location Sharing</h1>
          <p className="text-lg text-blindmate-darkGray mb-4">
            Share your location with family members for safety
          </p>
        </div>

        {isSharing && selectedContact && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-6">
            <div className="flex">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2 mt-0.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
              </svg>
              <div>
                <p className="font-bold">Sharing location with {selectedContact.name}</p>
                <p className="text-sm">Say "stop sharing" to end location sharing</p>
              </div>
            </div>
          </div>
        )}

        {currentLocation && (
          <div className="bg-blue-50 border border-blue-300 text-blue-800 px-4 py-3 rounded mb-6">
            <div className="flex flex-col">
              <div className="flex items-start">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2 mt-0.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
                </svg>
                <div>
                  <p className="font-bold">Current Location</p>
                  <p className="text-sm">Latitude: {currentLocation.latitude.toFixed(6)}</p>
                  <p className="text-sm">Longitude: {currentLocation.longitude.toFixed(6)}</p>
                  <p className="text-sm">Last updated: {new Date(currentLocation.timestamp).toLocaleTimeString()}</p>
                  {locationDetails && (
                    <p className="text-sm mt-1">Address: {locationDetails}</p>
                  )}
                </div>
              </div>
              <div className="mt-2">
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="text-blue-700 border-blue-400 hover:bg-blue-100"
                  onClick={openLocationInMaps}
                >
                  Open in Google Maps
                </Button>
                {!isListening && listeningMode !== 'mapConfirmation' && (
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="text-blue-700 border-blue-400 hover:bg-blue-100 ml-2"
                    onClick={() => {
                      speak("Would you like me to open Google Maps for you?", () => {
                        setListeningMode('mapConfirmation');
                        resetRecognized();
                        setTimeout(() => startListening(), 500);
                      });
                    }}
                  >
                    Ask Again
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Button 
            className="bg-blindmate-blue hover:bg-blindmate-darkBlue text-lg py-6"
            onClick={handleAddContact}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 mr-2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
            </svg>
            Add Contact
          </Button>
          <Button 
            className={`bg-green-600 hover:bg-green-700 text-lg py-6 ${contacts.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={handleShareLocation}
            disabled={contacts.length === 0}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 mr-2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
            </svg>
            Share Location
          </Button>
          <Button 
            className="bg-blindmate-blue hover:bg-blindmate-darkBlue text-lg py-6"
            onClick={handleGetLocation}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 mr-2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
            </svg>
            Get My Location
          </Button>
        </div>

        {locationError && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            <p><strong>Location Error:</strong> {locationError}</p>
            <p className="text-sm">Please ensure location services are enabled and permissions are granted to this website.</p>
          </div>
        )}

        {contacts.length > 0 ? (
          <div>
            <h2 className="text-xl font-semibold text-blindmate-darkBlue mb-4">Your Contacts:</h2>
            <div className="space-y-4">
              {contacts.map((contact) => (
                <Card key={contact.id} className="p-4">
                  <div>
                    <h3 className="text-lg font-medium text-blindmate-darkBlue">{contact.name}</h3>
                    <p className="text-blindmate-darkGray">Relation: {contact.relation}</p>
                    <p className="text-blindmate-darkGray">Phone: {contact.phone}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center text-blindmate-darkGray p-8 bg-blindmate-lightGray rounded-lg">
            <p>No contacts added. Add contacts to share your location with family members.</p>
          </div>
        )}

        <div className="flex justify-center mt-12">
          <VoiceActionButton className="mx-auto" />
        </div>
      </div>

      <ListeningIndicator />
      <SpeakingIndicator />
    </div>
  );
};

export default LocationSharing;
