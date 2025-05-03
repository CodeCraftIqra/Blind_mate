
import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpeech } from '@/contexts/SpeechContext';
import { Button } from '@/components/ui/button';
import VoiceActionButton from '@/components/VoiceActionButton';
import ListeningIndicator from '@/components/ListeningIndicator';
import SpeakingIndicator from '@/components/SpeakingIndicator';
import { IndianRupee, Camera, ScanLine, Loader2 } from "lucide-react";
import { toast } from "sonner";

// Backend API URL - update with your actual backend URL when deployed
const API_URL = "http://localhost:8000";

const CurrencyRecognition = () => {
  const { speak, startListening, recognized, resetRecognized } = useSpeech();
  const navigate = useNavigate();
  const [cameraActive, setCameraActive] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    speak("Currency Recognition. Say 'start scanning' to activate the camera and identify currency notes or coins. To go back to the home screen, say 'go back' or 'home'.");
    
    // Clean up function to stop camera when component unmounts
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (!recognized) return;

    if (recognized.includes('go back') || recognized.includes('home')) {
      speak("Going back to home screen", () => {
        navigate('/');
      });
    } else if (recognized.includes('start scanning') || recognized.includes('scan')) {
      startScanning();
    } else if (recognized.includes('scan again') && !cameraActive) {
      startScanning();
    }
    
    resetRecognized();
  }, [recognized]);

  const startCamera = async () => {
    try {
      const constraints = {
        video: {
          facingMode: 'environment', // Use the back camera on mobile devices
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      
      setCameraActive(true);
    } catch (error) {
      console.error("Error accessing camera:", error);
      toast.error("Could not access camera. Please check permissions.");
      speak("I couldn't access your camera. Please check your camera permissions.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      const tracks = streamRef.current.getTracks();
      tracks.forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    
    setCameraActive(false);
  };

  const captureImage = () => {
    if (!canvasRef.current || !videoRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw the current video frame onto the canvas
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convert canvas to blob and send to API
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      await recognizeCurrency(blob);
    }, 'image/jpeg', 0.95);
  };

  const recognizeCurrency = async (imageBlob: Blob) => {
    setScanning(true);
    
    try {
      const formData = new FormData();
      formData.append('file', imageBlob, 'currency.jpg');
      
      const response = await fetch(`${API_URL}/recognize-currency/`, {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }
      
      const data = await response.json();
      setResult(data.currency);
      
      // Speak the result
      speak(`I detected a ${data.currency} in your hand. To scan another note, say 'scan again'.`);
    } catch (error) {
      console.error("Currency recognition error:", error);
      toast.error("Failed to recognize currency. Please try again.");
      speak("I couldn't recognize the currency. Please try again with better lighting and hold the note steadier.");
      setResult(null);
    } finally {
      setScanning(false);
      stopCamera();
    }
  };

  const startScanning = () => {
    setResult(null);
    speak("Starting camera. Please hold the currency note or coin steadily in front of the camera.");
    startCamera();
    
    // Delay capture to allow camera to initialize and user to position the currency
    setTimeout(() => {
      if (cameraActive) {
        captureImage();
      }
    }, 3000);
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
          <h1 className="text-3xl font-bold text-blindmate-darkBlue mb-4">Currency Recognition</h1>
          <p className="text-lg text-blindmate-darkGray mb-4">
            Identify Indian currency notes and coins using your camera
          </p>
        </div>

        {cameraActive ? (
          <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden mb-8">
            <video
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-cover"
              playsInline
              muted
            />
            <canvas
              ref={canvasRef}
              className="hidden" // Hidden canvas for image processing
            />
            <div className="absolute inset-0 flex items-center justify-center text-white">
              {scanning && (
                <div className="text-center z-10">
                  <Loader2 className="w-16 h-16 mx-auto mb-4 animate-spin text-blindmate-lightBlue" />
                  <p className="text-lg font-medium">Scanning...</p>
                  <p className="text-sm text-gray-300">Hold the currency note or coin steady</p>
                </div>
              )}
            </div>
            {/* Scan line animation */}
            {!scanning && (
              <div className="absolute left-0 right-0 h-1 bg-blindmate-lightBlue z-10 animate-scan-line" />
            )}
          </div>
        ) : (
          <Button 
            className="w-full bg-blindmate-blue hover:bg-blindmate-darkBlue text-lg py-6 mb-8"
            onClick={startScanning}
            disabled={scanning}
          >
            {scanning ? (
              <Loader2 className="w-6 h-6 mr-2 animate-spin" />
            ) : (
              <Camera className="w-6 h-6 mr-2" />
            )}
            {scanning ? "Scanning..." : "Start Scanning"}
          </Button>
        )}

        {result && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-8">
            <div className="flex items-center justify-center">
              <IndianRupee className="w-10 h-10 text-green-600 mr-3" />
              <h2 className="text-xl font-semibold text-green-800">
                {result}
              </h2>
            </div>
          </div>
        )}

        <div className="bg-blindmate-lightGray p-6 rounded-lg">
          <h2 className="text-xl font-semibold text-blindmate-darkBlue mb-4">How to use:</h2>
          <ol className="space-y-2 text-blindmate-darkGray list-decimal pl-5">
            <li>Say "start scanning" or tap the scan button</li>
            <li>Hold the currency note or coin steadily in front of the camera</li>
            <li>The app will identify the denomination and speak it out loud</li>
            <li>To scan another note, say "scan again"</li>
          </ol>
        </div>

        <div className="flex justify-center mt-12">
          <VoiceActionButton className="mx-auto" />
        </div>
      </div>

      <ListeningIndicator />
      <SpeakingIndicator />
    </div>
  );
};

export default CurrencyRecognition;
