
import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useSpeech } from "@/contexts/SpeechContext";
import { useNavigate } from "react-router-dom";

const NotFound = () => {
  const location = useLocation();
  const { speak } = useSpeech();
  const navigate = useNavigate();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
    
    speak("I'm sorry, but this page doesn't exist. Let me take you back to the home screen.");
    
    // Redirect after a short delay
    const timer = setTimeout(() => {
      navigate("/");
    }, 5000);
    
    return () => clearTimeout(timer);
  }, [location.pathname, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-blindmate-white p-4">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4 text-blindmate-darkBlue">404</h1>
        <p className="text-xl text-blindmate-darkGray mb-8">Oops! Page not found</p>
        <Button 
          className="bg-blindmate-blue hover:bg-blindmate-darkBlue"
          onClick={() => navigate("/")}
        >
          Return to Home
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
