import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner"; // Import toast from sonner

type Mode = "login" | "signup";

export default function AuthForm() {
  const [mode, setMode] = useState<Mode>("signup"); // Default to signup
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [display_name, setDisplayName] = useState("");
  const [full_name, setFullName] = useState(""); // Changed from user_name to full_name to match clarity_users
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [referralCode, setReferralCode] = useState<string | null>(null); // New state for referral code

  // Check for query parameter to set mode and referral code
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("mode") === "signup") {
      setMode("signup");
    } else if (params.get("mode") === "login") {
      setMode("login");
    }
    setReferralCode(params.get("referral")); // Get referral code from URL
  }, [location.search]);

  const switchMode = () => {
    setError(null);
    setMode(mode === "login" ? "signup" : "login");
  };

  const handleStripeCustomerCreation = async (userId: string, userEmail: string, userName: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('create-stripe-customer', {
        body: {
          user_id: userId,
          user_email: userEmail,
          user_name: userName,
        },
      });

      if (error) {
        console.error("Error creating/linking Stripe customer:", error);
        toast.error("Failed to link Stripe customer. Please contact support.");
      } else {
        console.log("Stripe customer linked:", data);
      }
    } catch (err) {
      console.error("Unexpected error during Stripe customer linking:", err);
      toast.error("An unexpected error occurred during Stripe linking.");
    }
  };

  // New function to handle referral tracking
  const handleReferralTracking = async (referredUserId: string, code: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('handle-referral-signup', {
        body: {
          referred_user_id: referredUserId,
          referral_code: code,
        },
      });

      if (error) {
        console.error("Error tracking referral:", error);
        toast.error("Failed to track referral. Please contact support if you used a referral link.", { duration: 5000 });
      } else {
        console.log("Referral tracked successfully:", data);
        toast.success("Referral successfully applied!", { duration: 3000 });
      }
    } catch (err) {
      console.error("Unexpected error during referral tracking:", err);
      toast.error("An unexpected error occurred during referral tracking.", { duration: 5000 });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (mode === "signup") {
      // Sign up
      const redirectUrl = `${window.location.origin}/`;
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            display_name: display_name,
            full_name: full_name, // Use full_name here
          },
        },
      });
      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }
      if (data.user) {
        await handleStripeCustomerCreation(data.user.id, data.user.email!, full_name);
        if (referralCode) {
          await handleReferralTracking(data.user.id, referralCode); // Track referral if present
        }
      }
      setLoading(false);
      toast.success("Success! Please check your email to confirm your account.");
    } else {
      // Login
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email: email,
        password: password
      });
      if (loginError) {
        setError(loginError.message);
      } else {
        if (data.user) {
          // On login, ensure Stripe customer is linked if not already
          await handleStripeCustomerCreation(data.user.id, data.user.email!, data.user.user_metadata.full_name || data.user.email);
        }
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen text-muted flex flex-col">
      <Navbar />
      <div className="w-full max-w-sm mx-auto mt-16 bg-brand-clay rounded-lg shadow-md p-8 text-brand-brown">
        <h2 className="text-2xl font-bold mb-6 text-center">{mode === "login" ? "Log in" : "Sign up"}</h2>
        <form className="space-y-5" onSubmit={handleSubmit}>
          <Input
            type="email"
            autoComplete="email"
            required
            placeholder="Email"
            value={email}
            className="bg-white text-brand-brown"
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            type="password"
            autoComplete="current-password"
            required
            placeholder="Password"
            value={password}
            className="bg-white text-brand-brown"
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === "signup" && (
            <>
              <Input
                type="text"
                autoComplete="nickname"
                required
                placeholder="Display Name"
                value={display_name}
                className="bg-white text-brand-brown"
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <Input
                type="text"
                autoComplete="name"
                required
                placeholder="Full Name"
                value={full_name} // Use full_name here
                className="bg-white text-brand-brown"
                onChange={(e) => setFullName(e.target.value)} // Set full_name
              />
            </>
          )}
          {error && <div className="text-red-600 text-sm">{error}</div>}
          <Button className="w-full bg-brand-clay text-brand-brown hover:bg-brand-rose/80 transition" type="submit" disabled={loading}>
            {loading ? "Please wait..." : mode === "login" ? "Log in" : "Sign up"}
          </Button>
        </form>
        <div className="text-center mt-4">
          {mode === "login" ? (
            <>
              New here?{" "}
              <button className="text-brand-coral underline" onClick={switchMode}>
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button className="text-brand-coral underline" onClick={switchMode}>
                Log in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}