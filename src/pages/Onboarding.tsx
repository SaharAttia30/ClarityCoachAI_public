import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { useAuthSession } from "@/hooks/useAuthSession";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Volume2, Loader2, CheckCircle } from "lucide-react";
import GoalForm from "@/components/GoalForm";
import { insertGoal } from "@/utils/goals";
import type { TablesInsert } from "@/integrations/supabase/types";
import { cn } from "@/lib/utils"; // Import cn for conditional class names

// Exact enums from Supabase
type Tone = "therapist" | "friend" | "spiritual";
type Gender = "female" | "male" | "neutral";

const TONES: { value: Tone; label: string }[] = [
  { value: "therapist", label: "Therapist" },
  { value: "friend", label: "Friend" },
  { value: "spiritual", label: "Spiritual" },
];

const GENDERS: { value: Gender; label: string; voiceId: string }[] = [
  { value: "female", label: "Female", voiceId: "21m00Tcm4TlvDq8ikWAM" }, // Rachel
  { value: "male", label: "Male", voiceId: "pNInz6obpgDQGXGNPRfv" },     // Adam
  { value: "neutral", label: "Neutral", voiceId: "EXAVITQu4vr4xnSDxMaL" }, // Dorothy
];

// Helper to check if value is a valid Tone
function isTone(val: any): val is Tone {
  return ["therapist", "friend", "spiritual"].includes(val);
}
function isGender(val: any): val is Gender {
  return ["female", "male", "neutral"].includes(val);
}

export default function Onboarding() {
  const { user, isLoading: userLoading } = useAuthSession();
  const navigate = useNavigate();

  const [currentStep, setCurrentStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [playingVoice, setPlayingVoice] = useState<string | null>(null);

  // Step 1: Profile & Preferences
  const [fullName, setFullName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [coachName, setCoachName] = useState("");
  const [tone, setTone] = useState<Tone>("therapist");
  const [gender, setGender] = useState<Gender>("neutral");
  const [hasDedicatedLine, setHasDedicatedLine] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");

  // Step 2: First Goal
  const [goalTitle, setGoalTitle] = useState("");
  const [goalDescription, setGoalDescription] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [isSubmittingGoal, setIsSubmittingGoal] = useState(false);

  useEffect(() => {
    if (!userLoading && user?.onboarding_completed) {
      // If user is logged in and onboarding is completed, redirect to dashboard
      navigate("/coaching");
    } else if (!userLoading && !user) {
      // If not logged in, redirect to auth page
      navigate("/auth?mode=signup");
    }
  }, [user, userLoading, navigate]);

  const handlePlayVoice = async (voiceId: string, genderValue: Gender) => {
    setPlayingVoice(genderValue);
    try {
      const { data, error } = await supabase.functions.invoke('generate-elevenlabs-audio', {
        body: {
          voice_id: voiceId,
          text: "Hello, I am your Clarity Coach.",
          user_id: user?.id, // Use user.id (auth.users.id) for edge function logging
        },
      });

      if (error) {
        console.error("Error generating voice sample:", error);
        toast.error("Failed to generate voice sample. Check API key or network.");
        return;
      }

      const audioData = data as { audio: string; mimeType: string };
      const audioUrl = `data:${audioData.mimeType};base64,${audioData.audio}`;
      
      const audioElement = new Audio(audioUrl);
      audioElement.play();
      audioElement.onended = () => {
        setPlayingVoice(null);
      };
      audioElement.onerror = (e) => {
        console.error("Audio playback error:", e);
        toast.error("Failed to play voice sample.");
        setPlayingVoice(null);
      };
    } catch (error) {
      console.error("Unexpected error during voice sample generation:", error);
      toast.error("An unexpected error occurred. Please try again.");
      setPlayingVoice(null);
    }
  };

  const handleSavePreferences = async () => {
    if (!user?.clarity_user_id) return; // Use clarity_user_id
    setSaving(true);

    let finalCoachName = coachName.trim();
    if (!finalCoachName) {
      if (gender === "female") {
        finalCoachName = "Claire";
      } else if (gender === "male") {
        finalCoachName = "Clarence";
      }
    }

    const { error } = await supabase
      .from("clarity_users")
      .update({
        full_name: fullName.trim(),
        display_name: displayName.trim(),
        ai_voice_tone: tone,
        ai_voice_gender: gender,
        coach_name: finalCoachName,
        has_dedicated_line: hasDedicatedLine,
        phone_number: hasDedicatedLine ? phoneNumber : null,
      })
      .eq("id", user.clarity_user_id); // Use clarity_user_id here

    setSaving(false);
    if (error) {
      toast.error("Failed to save preferences.");
      console.error("Error saving preferences:", error);
    } else {
      toast.success("Preferences saved!");
      setCurrentStep(2); // Move to next step
    }
  };

  const handleSaveFirstGoal = async (goalData: TablesInsert<'user_goals'>) => {
    if (!user?.clarity_user_id) return; // Use clarity_user_id
    setIsSubmittingGoal(true);
    const { data, error } = await insertGoal(goalData, user.clarity_user_id); // Pass clarity_user_id
    setIsSubmittingGoal(false);

    if (error) {
      console.error("Error adding first goal:", error);
      toast.error("Failed to add your first goal.");
    } else {
      toast.success("First goal set!");
      handleCompleteOnboarding(); // Complete onboarding after goal is set
    }
  };

  const handleCompleteOnboarding = async () => {
    if (!user?.clarity_user_id) return; // Use clarity_user_id
    setSaving(true);
    const { error } = await supabase
      .from("clarity_users")
      .update({ onboarding_completed: true })
      .eq("id", user.clarity_user_id); // Use clarity_user_id here
    setSaving(false);

    if (error) {
      toast.error("Failed to complete onboarding. Please try again.");
      console.error("Error marking onboarding complete:", error);
    } else {
      toast.success("Onboarding complete! Welcome to ClarityCoachAI.");
      navigate("/coaching"); // Redirect to dashboard
    }
  };

  if (userLoading || !user || user?.onboarding_completed) { // Also check for clarity_user_id
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-brand-brown h-8 w-8" />
        <p className="text-muted-foreground mt-4">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-muted flex flex-col">
      <Navbar />
      <div className="max-w-xl mx-auto py-12 px-4 flex-1">
        <h1 className="text-3xl font-bold mb-8 text-center text-brand-brown">
          Welcome to ClarityCoachAI!
        </h1>
        <p className="text-lg text-center text-muted-foreground mb-8">
          Let's get you set up for success.
        </p>

        {/* Progress Indicator */}
        <div className="flex justify-center items-center gap-4 mb-8">
          <div className="flex flex-col items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white ${currentStep >= 1 ? "bg-brand-coral" : "bg-gray-300"}`}>
              {currentStep > 1 ? <CheckCircle className="h-4 w-4" /> : "1"}
            </div>
            <span className={`text-sm mt-2 ${currentStep >= 1 ? "text-brand-brown font-medium" : "text-muted-foreground"}`}>Profile</span>
          </div>
          <div className={`flex-1 h-1 rounded-full ${currentStep > 1 ? "bg-brand-coral" : "bg-gray-300"}`} />
          <div className="flex flex-col items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white ${currentStep >= 2 ? "bg-brand-coral" : "bg-gray-300"}`}>
              {currentStep > 2 ? <CheckCircle className="h-4 w-4" /> : "2"}
            </div>
            <span className={`text-sm mt-2 ${currentStep >= 2 ? "text-brand-brown font-medium" : "text-muted-foreground"}`}>First Goal</span>
          </div>
        </div>

        {currentStep === 1 && (
          <div className="bg-brand-clay shadow rounded-md p-6">
            <h2 className="font-bold text-2xl mb-4 text-brand-brown">1. Your Profile & Coach Preferences</h2>
            <p className="text-muted-foreground mb-6">Tell us a bit about yourself and how you'd like your AI coach to interact.</p>

            {/* Full Name Input */}
            <div className="mb-4">
              <Label htmlFor="full-name" className="block mb-2 text-sm font-medium">
                Full Name
              </Label>
              <Input
                id="full-name"
                type="text"
                placeholder="Your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="bg-white text-brand-brown border-border focus:border-brand-coral"
                disabled={saving}
                required
              />
            </div>

            {/* Display Name Input */}
            <div className="mb-6">
              <Label htmlFor="display-name" className="block mb-2 text-sm font-medium">
                Display Name
              </Label>
              <Input
                id="display-name"
                type="text"
                placeholder="How you want to be addressed"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="bg-white text-brand-brown border-border focus:border-brand-coral"
                disabled={saving}
                required
              />
            </div>

            {/* Coach Name Input */}
            <div className="mb-6">
              <Label htmlFor="coach-name" className="block mb-2 text-sm font-medium">
                Your Coach's Name (Optional)
              </Label>
              <Input
                id="coach-name"
                type="text"
                placeholder="e.g., Clarity, Serenity, or a custom name"
                value={coachName}
                onChange={(e) => setCoachName(e.target.value)}
                className="bg-white text-brand-brown border-border focus:border-brand-coral"
                disabled={saving}
              />
              <p className="text-xs text-muted-foreground mt-1">
                If left blank, your coach will be named "Claire" (female) or "Clarence" (male).
              </p>
            </div>

            <div className="mb-6">
              <label className="block mb-2 text-sm font-medium">Coach Tone</label>
              <RadioGroup
                value={tone}
                onValueChange={(val) => setTone(val as Tone)}
                className="flex flex-wrap gap-3"
              >
                {TONES.map((t) => (
                  <div key={t.value}>
                    <RadioGroupItem value={t.value} id={`tone-${t.value}`} className="sr-only" />
                    <Label
                      htmlFor={`tone-${t.value}`}
                      className={cn(
                        "flex items-center justify-center rounded-md border border-border bg-white px-4 py-2 text-sm font-medium text-brand-brown cursor-pointer transition-colors",
                        "hover:bg-brand-sand hover:border-brand-coral",
                        tone === t.value && "bg-brand-coral text-white border-brand-coral hover:bg-brand-coral/90"
                      )}
                    >
                      <span>{t.label}</span>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>
            <div className="mb-6">
              <label className="block mb-2 text-sm font-medium">Coach Voice</label>
              <RadioGroup
                value={gender}
                onValueChange={(val) => setGender(val as Gender)}
                className="flex flex-col gap-3"
              >
                {GENDERS.map((g) => (
                  <div key={g.value} className="flex items-center justify-between w-full">
                    <RadioGroupItem value={g.value} id={`gender-${g.value}`} className="sr-only" />
                    <Label
                      htmlFor={`gender-${g.value}`}
                      className={cn(
                        "flex-1 flex items-center rounded-md border border-border bg-white px-4 py-2 text-sm font-medium text-brand-brown cursor-pointer transition-colors",
                        "hover:bg-brand-sand hover:border-brand-coral",
                        gender === g.value && "bg-brand-coral text-white border-brand-coral hover:bg-brand-coral/90"
                      )}
                    >
                      <span>{g.label}</span>
                    </Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePlayVoice(g.voiceId, g.value)}
                      disabled={playingVoice === g.value || saving}
                      className={cn(
                        "ml-3 px-4 py-2 rounded-md text-sm font-medium transition-colors",
                        playingVoice === g.value
                          ? "bg-brand-rose text-brand-brown border-brand-rose"
                          : "bg-brand-clay text-brand-brown border-brand-clay hover:bg-brand-rose/80"
                      )}
                    >
                      <Volume2 className="h-4 w-4 mr-2" />
                      {playingVoice === g.value ? "Playing..." : "Listen"}
                    </Button>
                  </div>
                ))}
              </RadioGroup>
            </div>

            {/* Dedicated Phone Line Toggle */}
            <div className="flex items-center justify-between mb-4 p-4 border rounded-md bg-brand-sand">
              <Label htmlFor="dedicated-line" className="text-base font-medium">
                Dedicated Phone Line (+$10/month)
                <p className="text-sm text-muted-foreground mt-1">
                  Get a dedicated Twilio number for real-time voice coaching by phone.
                </p>
              </Label>
              <Switch
                id="dedicated-line"
                checked={hasDedicatedLine}
                onCheckedChange={setHasDedicatedLine}
                disabled={saving}
              />
            </div>

            {hasDedicatedLine && (
              <div className="mb-6">
                <Label htmlFor="phone-number" className="block mb-2 text-sm font-medium">
                  Your Phone Number (for calls)
                </Label>
                <Input
                  id="phone-number"
                  type="tel"
                  placeholder="e.g., +15551234567"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="bg-white text-brand-brown border-border focus:border-brand-coral"
                  required={hasDedicatedLine}
                  disabled={saving}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Please include your country code (e.g., +1 for USA).
                </p>
              </div>
            )}

            <Button
              onClick={handleSavePreferences}
              disabled={saving || !fullName.trim() || !displayName.trim() || (hasDedicatedLine && !phoneNumber.trim())}
              className="mt-2 w-full bg-brand-coral text-white hover:bg-brand-coral/90"
            >
              {saving ? "Saving..." : "Save & Continue"}
            </Button>
          </div>
        )}

        {currentStep === 2 && (
          <div className="bg-brand-clay shadow rounded-md p-6">
            <h2 className="font-bold text-2xl mb-4 text-brand-brown">2. Set Your First Goal</h2>
            <p className="text-muted-foreground mb-6">What's one thing you'd like to achieve with ClarityCoachAI?</p>
            <GoalForm
              onSubmit={handleSaveFirstGoal}
              onCancel={handleCompleteOnboarding} // Allow skipping goal setting
              isSubmitting={isSubmittingGoal}
            />
            <Button
              variant="ghost"
              onClick={handleCompleteOnboarding}
              disabled={isSubmittingGoal || saving}
              className="mt-4 w-full text-brand-brown hover:bg-brand-rose/20"
            >
              Skip for now
            </Button>
          </div>
        )}

        {currentStep === 3 && (
          <div className="bg-brand-clay shadow rounded-md p-6 text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-6" />
            <h2 className="font-bold text-2xl mb-4 text-brand-brown">You're All Set!</h2>
            <p className="text-muted-foreground mb-6">
              Your profile is complete, and you're ready to start your coaching journey.
            </p>
            <Button
              onClick={() => navigate("/coaching")}
              className="w-full bg-brand-coral text-white hover:bg-brand-coral/90"
            >
              Go to Dashboard
            </Button>
          </div>
        )}
      </div>
      <footer className="w-full py-7 text-center mt-auto bg-surface text-muted text-sm opacity-80">
        &copy; {new Date().getFullYear()} ClarityCoachAI. All rights reserved.
      </footer>
    </div>
  );
}