
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { SpeechProvider } from "@/contexts/SpeechContext";

import Home from "./pages/Home";
import NavigationAssistance from "./pages/NavigationAssistance";
import MedicineReminders from "./pages/MedicineReminders";
import CurrencyRecognition from "./pages/CurrencyRecognition";
import LocationSharing from "./pages/LocationSharing";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <SpeechProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/navigation" element={<NavigationAssistance />} />
            <Route path="/medicine" element={<MedicineReminders />} />
            <Route path="/currency" element={<CurrencyRecognition />} />
            <Route path="/location" element={<LocationSharing />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </SpeechProvider>
  </QueryClientProvider>
);

export default App;
