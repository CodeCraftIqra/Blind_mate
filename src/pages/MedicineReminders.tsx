
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpeech } from '@/contexts/SpeechContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import VoiceActionButton from '@/components/VoiceActionButton';
import ListeningIndicator from '@/components/ListeningIndicator';
import SpeakingIndicator from '@/components/SpeakingIndicator';

interface Reminder {
  id: string;
  medicineName: string;
  time: string;
  days: string[];
}

const MedicineReminders = () => {
  const { speak, startListening, recognized, resetRecognized } = useSpeech();
  const navigate = useNavigate();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [listeningMode, setListeningMode] = useState<'none' | 'medicine' | 'time' | 'days'>('none');
  const [newReminder, setNewReminder] = useState<Partial<Reminder>>({});

  useEffect(() => {
    speak("Medicine Reminders. You can add a new reminder or review existing ones. To add a reminder, say 'add reminder'. To go back, say 'go back' or 'home'.");
  }, []);

  useEffect(() => {
    if (!recognized) return;

    if (recognized.includes('go back') || recognized.includes('home')) {
      speak("Going back to home screen", () => {
        navigate('/');
      });
      return;
    }

    if (recognized.includes('add reminder') && listeningMode === 'none') {
      speak("What's the name of the medicine?", () => {
        setListeningMode('medicine');
        resetRecognized();
        setTimeout(() => startListening(), 500);
      });
      return;
    }

    switch (listeningMode) {
      case 'medicine':
        setNewReminder(prev => ({ ...prev, medicineName: recognized }));
        speak(`When do you need to take ${recognized}? Please specify a time like 9 AM or 7 PM.`, () => {
          setListeningMode('time');
          resetRecognized();
          setTimeout(() => startListening(), 500);
        });
        break;
      case 'time':
        setNewReminder(prev => ({ ...prev, time: recognized }));
        speak(`On which days do you need to take this medicine? For example, say 'everyday' or specific days like 'Monday, Wednesday, Friday'.`, () => {
          setListeningMode('days');
          resetRecognized();
          setTimeout(() => startListening(), 500);
        });
        break;
      case 'days':
        const days = recognized.split(',').map(day => day.trim());
        setNewReminder(prev => ({ 
          ...prev, 
          days, 
          id: Date.now().toString() 
        }));
        
        setReminders(prev => [...prev, {
          id: Date.now().toString(),
          medicineName: newReminder.medicineName || 'Unknown Medicine',
          time: newReminder.time || 'Unknown Time',
          days: days.length ? days : ['Everyday'],
        }]);
        
        speak("Reminder added successfully. Do you want to add another reminder? Say 'add reminder' or 'go back' to return to the main menu.", () => {
          setListeningMode('none');
          resetRecognized();
          setNewReminder({});
        });
        break;
      default:
        // If we're not in a specific mode and the command isn't recognized
        if (!recognized.includes('add reminder')) {
          speak("I didn't understand. You can say 'add reminder' to create a new medicine reminder or 'go back' to return to the home screen.");
          resetRecognized();
        }
    }
  }, [recognized, listeningMode]);

  const handleAddReminder = () => {
    speak("What's the name of the medicine?", () => {
      setListeningMode('medicine');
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
          <h1 className="text-3xl font-bold text-blindmate-darkBlue mb-4">Medicine Reminders</h1>
          <p className="text-lg text-blindmate-darkGray mb-4">
            Set voice reminders for your medications
          </p>
        </div>

        <div className="mb-8">
          <Button 
            className="w-full bg-blindmate-blue hover:bg-blindmate-darkBlue text-lg py-6"
            onClick={handleAddReminder}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 mr-2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Reminder
          </Button>
        </div>

        {reminders.length > 0 ? (
          <div>
            <h2 className="text-xl font-semibold text-blindmate-darkBlue mb-4">Your Reminders:</h2>
            <div className="space-y-4">
              {reminders.map((reminder) => (
                <Card key={reminder.id} className="p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-lg font-medium text-blindmate-darkBlue">{reminder.medicineName}</h3>
                      <p className="text-blindmate-darkGray">Time: {reminder.time}</p>
                      <p className="text-blindmate-darkGray">Days: {reminder.days.join(', ')}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center text-blindmate-darkGray p-8 bg-blindmate-lightGray rounded-lg">
            <p>No reminders set. Say "Add Reminder" to create one.</p>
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

export default MedicineReminders;
