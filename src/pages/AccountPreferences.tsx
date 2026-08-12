import React, { useEffect, useState } from "react";
import { useAuthSession } from "@/hooks/useAuthSession";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Volume2 } from "lucide-react"; // Import Volume2 icon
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

export default function AccountPreferences() {
  const { user, isLoading } = useAuthSession();
  const [tone, setTone] = useState<Tone>("therapist");
  const [gender, setGender] = useState<Gender>("neutral");
  const [coachName, setCoachName] = useState<string>(""); // New state for coach name
  const [hasDedicatedLine, setHasDedicatedLine] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [fullName, setFullName] = useState(""); // New state for full name
  const [displayName, setDisplayName] = useState(""); // New state for display name
  const [saving, setSaving] = useState(false);
  const [playingVoice, setPlayingVoice] = useState<string | null>(null); // To track which voice is playing

  useEffect(() => {
    if (!user?.clarity_user_id) return; // Use clarity_user_id
    supabase
      .from("clarity_users")
      .select("ai_voice_tone, ai_voice_gender, coach_name, has_dedicated_line, phone_number, full_name, display_name")
      .eq("id", user.clarity_user_id) // Use clarity_user_id here
      .single()
      .then((res) => {
        if (res.data) {
          const { ai_voice_tone, ai_voice_gender, coach_name, has_dedicated_line, phone_number, full_name, display_name } = res.data;
          setTone(isTone(ai_voice_tone) ? ai_voice_tone : "therapist");
          setGender(isGender(ai_voice_gender) ? ai_voice_gender : "neutral");
          setCoachName(coach_name || "");
          setHasDedicatedLine(has_dedicated_line || false);
          setPhoneNumber(phone_number || "");
          setFullName(full_name || "");
          setDisplayName(display_name || "");
        }
      });
  }, [user?.clarity_user_id]); // Depend on clarity_user_id

  const handlePlayVoice = async (voiceId: string, genderValue: Gender) => {
    setPlayingVoice(genderValue); // Indicate which voice is playing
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
        setPlayingVoice(null); // Reset playing state when audio ends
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

  const handleSave = async () => {
    if (!user?.clarity_user_id) return; // Use clarity_user_id
    setSaving(true);

    let finalCoachName = coachName.trim();
    if (!finalCoachName) {
      // Assign default names if not provided
      if (gender === "female") {
        finalCoachName = "Claire";
      } else if (gender === "male") {
        finalCoachName = "Clarence";
      }
      // For neutral, if no name is provided, it remains empty
    }

    const { error } = await supabase
      .from("clarity_users")
      .update({
        ai_voice_tone: tone,
        ai_voice_gender: gender,
        coach_name: finalCoachName, // Save the determined coach name
        has_dedicated_line: hasDedicatedLine,
        phone_number: hasDedicatedLine ? phoneNumber : null,
        full_name: fullName.trim(), // Save full name
        display_name: displayName.trim(), // Save display name
      })
      .eq("id", user.clarity_user_id); // Use clarity_user_id here

    setSaving(false);
    if (error) {
      toast.error("Failed to update preferences.");
    } else {
      toast.success("Preferences updated!");
      setCoachName(finalCoachName); // Update local state with the final name
    }
  };

  if (isLoading || !user || !user.clarity_user_id) { // Also check for clarity_user_id
    return (
      <div className="flex items-center justify-center min-h-40">
        <span className="text-muted-foreground">Loading...</span>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto mt-8 p-6 bg-brand-clay shadow rounded-md">
      <h2 className="font-bold text-2xl mb-4">Coaching Preferences</h2>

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
        onClick={handleSave}
        disabled={saving || (hasDedicatedLine && !phoneNumber.trim())}
        className="mt-2 w-full bg-brand-clay text-brand-brown hover:bg-brand-rose/80"
      >
        {saving ? "Saving..." : "Save Preferences"}
      </Button>
    </div>
  );
}