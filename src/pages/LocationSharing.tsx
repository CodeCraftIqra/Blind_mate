
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpeech } from '@/contexts/SpeechContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import VoiceActionButton from '@/components/VoiceActionButton';
import ListeningIndicator from '@/components/ListeningIndicator';
import SpeakingIndicator from '@/components/SpeakingIndicator';

interface Contact {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

const LocationSharing = () => {
  const { speak, startListening, recognized, resetRecognized } = useSpeech();
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [listeningMode, setListeningMode] = useState<'none' | 'name' | 'relation' | 'phone' | 'sharing'>('none');
  const [newContact, setNewContact] = useState<Partial<Contact>>({});
  const [isSharing, setIsSharing] = useState(false);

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
      setListeningMode('sharing');
      if (contacts.length === 0) {
        speak("You need to add contacts first before sharing your location. Say 'add contact' to add a family member.");
        setListeningMode('none');
        return;
      }
      
      speak("With whom would you like to share your location? Say the name of the contact.", () => {
        resetRecognized();
        setTimeout(() => startListening(), 500);
      });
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
          setIsSharing(true);
          speak(`Sharing your location with ${contact.name}. In the full version, this would send your live location to their phone. To stop sharing, say 'stop sharing'.`);
        } else {
          speak(`I couldn't find a contact named ${recognized}. Please try again with one of these names: ${contacts.map(c => c.name).join(', ')}.`);
          setTimeout(() => startListening(), 500);
        }
        break;
      default:
        if (isSharing && recognized.includes('stop sharing')) {
          setIsSharing(false);
          speak("Location sharing stopped.");
        } else if (!['add contact', 'share location'].some(cmd => recognized.includes(cmd))) {
          speak("I didn't understand. You can say 'add contact' to add a family member, 'share location' to share your location, or 'go back' to return to the home screen.");
          resetRecognized();
        }
    }
  }, [recognized, listeningMode]);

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
    
    setListeningMode('sharing');
    speak("With whom would you like to share your location? Say the name of the contact.", () => {
      resetRecognized();
      setTimeout(() => startListening(), 500);
    });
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

        {isSharing && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-6">
            <div className="flex">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2 mt-0.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
              </svg>
              <div>
                <p className="font-bold">Live location is currently being shared</p>
                <p className="text-sm">Say "stop sharing" to end location sharing</p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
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
        </div>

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
