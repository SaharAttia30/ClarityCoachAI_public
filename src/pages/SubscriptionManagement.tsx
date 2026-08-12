import React, { useState } from "react";
import { useAuthSession } from "@/hooks/useAuthSession";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import { Loader2, CreditCard, ExternalLink, MessageSquare, Clock, Phone } from "lucide-react"; // Added icons
import { useQuery } from "@tanstack/react-query"; // Import useQuery

export default function SubscriptionManagement() {
  const { user, isLoading: userLoading } = useAuthSession();
  const [loadingPortal, setLoadingPortal] = useState(false);

  // Fetch user's plan and dedicated line status
  const { data: userProfile, isLoading: profileLoading, error: profileError } = useQuery({
    queryKey: ["userProfile", user?.clarity_user_id], // Use clarity_user_id
    queryFn: async () => {
      if (!user?.clarity_user_id) return null; // Use clarity_user_id
      const { data, error } = await supabase
        .from("clarity_users")
        .select("current_plan, hours_remaining, has_dedicated_line")
        .eq("id", user.clarity_user_id) // Use clarity_user_id here
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!user?.clarity_user_id, // Enable when clarity_user_id is available
  });

  const handleManageSubscription = async () => {
    if (!user?.id) { // Use user.id (auth.users.id) for edge function
      toast.error("You must be logged in to manage your subscription.");
      return;
    }

    setLoadingPortal(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-customer-portal-session', {
        body: { user_id: user.id }, // Use user.id (auth.users.id) for edge function
      });

      if (error) {
        console.error("Error creating customer portal session:", error);
        toast.error("Failed to open subscription portal. Please try again.");
        return;
      }

      if (data && (data as any).url) {
        window.location.href = (data as any).url;
      } else {
        toast.error("Failed to get portal URL.");
      }
    } catch (err) {
      console.error("Unexpected error during portal session creation:", err);
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setLoadingPortal(false);
    }
  };

  if (userLoading || profileLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-brand-brown h-8 w-8" />
        <p className="text-muted-foreground mt-4">Loading subscription details...</p>
      </div>
    );
  }

  if (!user || !user.clarity_user_id) { // Also check for clarity_user_id
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-4">
        <h1 className="text-2xl font-bold text-brand-brown mb-4">Access Denied</h1>
        <p className="text-muted-foreground mb-6">Please log in to manage your subscription.</p>
        <Button onClick={() => window.location.href = "/auth?mode=login"} className="bg-brand-clay text-brand-brown hover:bg-brand-rose/80">
          Go to Login
        </Button>
      </div>
    );
  }

  const currentPlan = userProfile?.current_plan || "No active plan";
  const hoursRemaining = userProfile?.hours_remaining || 0;
  const hasDedicatedLine = userProfile?.has_dedicated_line || false;

  return (
    <div className="min-h-screen bg-background text-muted flex flex-col">
      <Navbar />
      <div className="max-w-xl mx-auto py-12 px-4 flex-1">
        <h1 className="text-3xl font-bold mb-8 text-center text-brand-brown">Manage Your Subscription</h1>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <Card className="bg-brand-clay border border-border shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-brand-brown">Current Plan</CardTitle>
              <MessageSquare className="h-4 w-4 text-brand-brown" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold capitalize text-brand-brown">{currentPlan.replace('_', ' ')}</div>
              <p className="text-xs text-muted-foreground">Your active subscription</p>
            </CardContent>
          </Card>
          <Card className="bg-brand-clay border border-border shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-brand-brown">Hours Remaining</CardTitle>
              <Clock className="h-4 w-4 text-brand-brown" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-brand-brown">{hoursRemaining} hrs</div>
              <p className="text-xs text-muted-foreground">Available coaching time</p>
            </CardContent>
          </Card>
          <Card className="bg-brand-clay border border-border shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-brand-brown">Dedicated Line</CardTitle>
              <Phone className="h-4 w-4 text-brand-brown" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-brand-brown">{hasDedicatedLine ? "Active" : "Inactive"}</div>
              <p className="text-xs text-muted-foreground">Phone coaching add-on</p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-brand-clay border border-border shadow-md mt-8">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg font-medium text-brand-brown">Manage via Stripe</CardTitle>
            <CreditCard className="h-5 w-5 text-brand-brown" />
          </CardHeader>
          <CardContent className="pt-4">
            <p className="text-brand-brown mb-4">
              To view or make changes to your current plan, update payment methods, or cancel your subscription, please use the secure Stripe Customer Portal.
            </p>
            <Button
              onClick={handleManageSubscription}
              disabled={loadingPortal}
              className="w-full bg-brand-coral text-white hover:bg-brand-coral/90 transition"
            >
              {loadingPortal ? (
                <>
                  <Loader2 className="animate-spin mr-2 h-4 w-4" /> Redirecting...
                </>
              ) : (
                <>
                  Go to Stripe Customer Portal <ExternalLink className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
            <p className="text-xs text-muted-foreground mt-3 text-center">
              You will be redirected to a secure page hosted by Stripe.
            </p>
          </CardContent>
        </Card>
      </div>
      <footer className="w-full py-7 text-center mt-auto bg-surface text-muted text-sm opacity-80">
        &copy; {new Date().getFullYear()} ClarityCoachAI. All rights reserved.
      </footer>
    </div>
  );
}