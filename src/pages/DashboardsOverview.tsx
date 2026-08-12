import React from "react";
import Navbar from "@/components/Navbar";
import { useAuthSession } from "@/hooks/useAuthSession";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Loader2, UserCog, Handshake, MessageSquare } from "lucide-react";

export default function DashboardsOverview() {
  const { user, isLoading } = useAuthSession();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-brand-brown h-8 w-8" />
        <p className="text-muted-foreground mt-4">Loading dashboards...</p>
      </div>
    );
  }

  if (!user || !user.clarity_user_id) { // Also check for clarity_user_id
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-4">
        <h1 className="text-2xl font-bold text-brand-brown mb-4">Access Denied</h1>
        <p className="text-muted-foreground mb-6">Please log in to view your dashboards.</p>
        <Button onClick={() => window.location.href = "/auth?mode=login"} className="bg-brand-clay text-brand-brown hover:bg-brand-rose/80">
          Go to Login
        </Button>
      </div>
    );
  }

  const hasAdminAccess = user.roles?.includes("admin");
  const hasPartnerAccess = user.roles?.includes("partner");
  const hasCoachingAccess = user.roles?.includes("user"); // All logged-in users have 'user' role

  return (
    <div className="min-h-screen bg-background text-muted flex flex-col">
      <Navbar />
      <div className="max-w-2xl mx-auto py-12 px-4 flex-1 text-center">
        <h1 className="text-3xl font-bold mb-8 text-brand-brown">Your Dashboards</h1>
        <p className="text-lg text-muted-foreground mb-10">Select the dashboard you wish to access.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {hasCoachingAccess && (
            <Link to="/coaching" className="block">
              <Button className="w-full h-24 bg-brand-clay text-brand-brown hover:bg-brand-rose/80 text-xl font-semibold flex flex-col items-center justify-center shadow-md">
                <MessageSquare className="h-8 w-8 mb-2" />
                Coaching Dashboard
              </Button>
            </Link>
          )}
          {hasAdminAccess && (
            <Link to="/admin" className="block">
              <Button className="w-full h-24 bg-brand-clay text-brand-brown hover:bg-brand-rose/80 text-xl font-semibold flex flex-col items-center justify-center shadow-md">
                <UserCog className="h-8 w-8 mb-2" />
                Admin Dashboard
              </Button>
            </Link>
          )}
          {hasPartnerAccess && (
            <Link to="/partner-dashboard" className="block">
              <Button className="w-full h-24 bg-brand-clay text-brand-brown hover:bg-brand-rose/80 text-xl font-semibold flex flex-col items-center justify-center shadow-md">
                <Handshake className="h-8 w-8 mb-2" />
                Partner Dashboard
              </Button>
            </Link>
          )}
        </div>
        {!hasAdminAccess && !hasPartnerAccess && !hasCoachingAccess && (
          <p className="text-muted-foreground mt-8">You do not have access to any dashboards.</p>
        )}
      </div>
      <footer className="w-full py-7 text-center mt-auto bg-surface text-muted text-sm opacity-80">
        &copy; {new Date().getFullYear()} ClarityCoachAI. All rights reserved.
      </footer>
    </div>
  );
}