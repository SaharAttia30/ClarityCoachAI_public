import { useState, useEffect } from "react";
import { useAuthSession } from "@/hooks/useAuthSession";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

const plans = [
  {
    name: "Starter Plan",
    price: 59,
    hours: 10,
    desc: "Includes 10 hours of AI coaching access.",
    plan_type: "starter_10",
  },
  {
    name: "Growth Plan",
    price: 89,
    hours: 20,
    desc: "Includes 20 hours of AI coaching access.",
    plan_type: "growth_20",
  },
];

const PricingPlans = () => {
  const { user } = useAuthSession();
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [hasDedicatedLine, setHasDedicatedLine] = useState(false);

  // Handle Stripe checkout success redirect
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const sessionId = query.get("session_id");

    if (sessionId && user?.clarity_user_id) { // Use clarity_user_id
      // This is a basic client-side update. For production, use Stripe webhooks.
      supabase.functions.invoke('get-stripe-checkout-session', {
        body: { session_id: sessionId },
      }).then(async ({ data, error }) => {
        if (error) {
          console.error("Error fetching checkout session:", error);
          toast.error("Failed to confirm subscription. Please contact support.");
          return;
        }
        const session = data as any; // Cast to any for now, ideally type this
        const planType = session.metadata.plan_type;
        const hoursIncluded = parseInt(session.metadata.hours_included);
        const dedicatedLine = session.metadata.has_dedicated_line === 'true';

        const { error: updateError } = await supabase
          .from("clarity_users")
          .update({
            current_plan: planType,
            hours_remaining: hoursIncluded,
            has_dedicated_line: dedicatedLine,
          })
          .eq("id", user.clarity_user_id); // Use clarity_user_id here

        if (updateError) {
          console.error("Error updating user plan:", updateError);
          toast.error("Subscription confirmed, but failed to update your profile. Please contact support.");
        } else {
          toast.success("Subscription successful! Your plan has been updated.");
        }
        // Clear the session_id from the URL
        window.history.replaceState({}, document.title, window.location.pathname);
      });
    }
  }, [user]);

  const handleChoosePlan = async (plan_type: string, hours_included: number) => {
    if (!user?.id) { // Use user.id (auth.users.id) for edge function
      toast.info("Please log in or sign up to choose a plan.");
      return;
    }

    setLoadingCheckout(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-stripe-checkout', {
        body: {
          plan_type: plan_type,
          user_id: user.id, // Use user.id (auth.users.id) for edge function
          user_email: user.email,
          has_dedicated_line: hasDedicatedLine,
        },
      });

      if (error) {
        console.error("Error creating checkout session:", error);
        toast.error("Failed to initiate checkout. Please try again.");
        return;
      }

      if (data && (data as any).url) {
        window.location.href = (data as any).url;
      } else {
        toast.error("Failed to get checkout URL.");
      }
    } catch (err) {
      console.error("Unexpected error during checkout:", err);
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setLoadingCheckout(false);
    }
  };

  return (
    <section id="pricing" className="container py-20 md:py-28">
      <h2 className="text-3xl md:text-4xl font-bold mb-10 text-center text-brand-brown">
        Simple, Gentle Pricing
      </h2>
      <div className="flex flex-col md:flex-row gap-10 justify-center items-stretch max-w-3xl mx-auto">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`rounded-lg border border-border shadow-md p-8 flex-1 min-w-[260px] flex flex-col items-center bg-brand-clay animate-fade-in`}
          >
            <div className="text-lg font-medium mb-2 text-brand-brown">{plan.name}</div>
            <div className="flex items-end gap-2 mb-2">
              <span className="text-4xl font-black text-brand-brown">${plan.price}</span>
              <span className="text-muted font-medium mb-1">/month</span>
            </div>
            <div className="mb-6 text-md text-muted">{plan.desc}</div>
            <button
              className="mt-auto rounded bg-brand-clay px-6 py-2 font-semibold text-brand-brown shadow hover:bg-brand-rose transition w-full disabled:opacity-70"
              onClick={() => handleChoosePlan(plan.plan_type, plan.hours)}
              disabled={loadingCheckout}
            >
              {loadingCheckout ? "Redirecting..." : "Choose Plan"}
            </button>
          </div>
        ))}
      </div>
      <div className="text-sm text-center text-muted mt-4">
        Plans auto-renew monthly. Cancel anytime. Subscription management available after sign-up. <br />
        <div className="flex items-center justify-center mt-2">
          <Label htmlFor="dedicated-line-pricing" className="text-base font-semibold mr-2">
            Optional: Add a Dedicated Phone Line for +$10/month
          </Label>
          <Switch
            id="dedicated-line-pricing"
            checked={hasDedicatedLine}
            onCheckedChange={setHasDedicatedLine}
            disabled={loadingCheckout}
          />
        </div>
      </div>
    </section>
  );
};

export default PricingPlans;