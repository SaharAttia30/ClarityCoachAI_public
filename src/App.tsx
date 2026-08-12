import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Partners from "./pages/Partners";
import Auth from "./pages/Auth";
import CoachingDashboard from "./pages/CoachingDashboard";
import ChatSession from "./pages/ChatSession";
import VoiceSession from "./pages/VoiceSession";
import VideoSession from "./pages/VideoSession";
import AccountPreferences from "./pages/AccountPreferences";
import AdminDashboard from "./pages/AdminDashboard";
import SubscriptionManagement from "./pages/SubscriptionManagement";
import Journal from "./pages/Journal";
import Goals from "./pages/Goals";
import PartnerDashboard from "./pages/PartnerDashboard"; // Import the new PartnerDashboard page
import Onboarding from "./pages/Onboarding"; // Import the new Onboarding page
import DashboardsOverview from "./pages/DashboardsOverview"; // New import

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/partners" element={<Partners />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/onboarding" element={<Onboarding />} /> {/* New Onboarding Route */}
          <Route path="/coaching" element={<CoachingDashboard />} />
          <Route path="/coaching/chat" element={<ChatSession />} />
          <Route path="/coaching/voice" element={<VoiceSession />} />
          <Route path="/coaching/video" element={<VideoSession />} />
          <Route path="/account/preferences" element={<AccountPreferences />} />
          <Route path="/account/subscription" element={<SubscriptionManagement />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/partner-dashboard" element={<PartnerDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<AdminDashboard />} /> {/* Route for users table */}
          <Route path="/admin/affiliates" element={<AdminDashboard />} /> {/* Route for affiliates table */}
          <Route path="/admin/analytics" element={<AdminDashboard />} /> {/* Route for analytics */}
          <Route path="/dashboards" element={<DashboardsOverview />} /> {/* New Dashboards Overview Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;