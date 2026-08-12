import { supabase } from "@/integrations/supabase/client";
import type { CoachingSessionType } from "@/types/CoachingSession";
import type { Json } from "@/integrations/supabase/types"; // Import Json type

export async function insertCoachingSession({
  type,
  startedAt,
  endedAt,
  moodBefore,
  moodAfter,
  summary,
  clarityUserId,
  conversationHistory, // New parameter
}: {
  type: CoachingSessionType;
  startedAt: Date;
  endedAt: Date;
  moodBefore: number;
  moodAfter: number;
  summary: string;
  clarityUserId: string;
  conversationHistory: Json; // New parameter type
}) {
  // Calculate duration in minutes
  const durationMs = endedAt.getTime() - startedAt.getTime();
  const durationMinutes = Math.ceil(durationMs / (1000 * 60)); // Round up to nearest minute

  // Insert coaching session
  const { data: sessionData, error: sessionError } = await supabase.from("coaching_sessions").insert([
    {
      user_id: clarityUserId,
      session_type: type,
      started_at: startedAt.toISOString(),
      ended_at: endedAt.toISOString(),
      mood_before: moodBefore,
      mood_after: moodAfter,
      conversation_summary: summary,
      duration_minutes: durationMinutes,
      conversation_history: conversationHistory, // Save conversation history
    },
  ]).select().single(); // Select the inserted row to confirm

  if (sessionError) {
    console.error("Error inserting coaching session:", sessionError);
    return { data: null, error: sessionError };
  }

  // Fetch current user hours
  const { data: userProfile, error: profileError } = await supabase
    .from("clarity_users")
    .select("hours_remaining")
    .eq("id", clarityUserId)
    .single();

  if (profileError) {
    console.error("Error fetching user profile for hour decrement:", profileError);
    // Continue without updating hours if profile fetch fails, but log the error
  } else if (userProfile) {
    const currentHoursRemaining = userProfile.hours_remaining || 0;
    const hoursToDeduct = durationMinutes / 60;
    const newHoursRemaining = Math.max(0, currentHoursRemaining - hoursToDeduct); // Ensure hours don't go below zero

    // Update user's remaining hours
    const { error: updateError } = await supabase
      .from("clarity_users")
      .update({ hours_remaining: newHoursRemaining })
      .eq("id", clarityUserId);

    if (updateError) {
      console.error("Error updating user's hours remaining:", updateError);
    }
  }

  return { data: sessionData, error: null };
}

export async function fetchUserSessions(clarityUserId: string) {
  // Fetch user's plan, dedicated line status, and AI preferences
  const { data: userProfile, error: profileError } = await supabase
    .from("clarity_users")
    .select("current_plan, hours_remaining, has_dedicated_line, ai_voice_tone, ai_voice_gender") // Fetch AI preferences
    .eq("id", clarityUserId)
    .single();

  if (profileError) {
    console.error("Error fetching user profile:", profileError);
    return { data: null, error: profileError };
  }

  // Fetch coaching sessions, including conversation_history
  const { data: sessions, error: sessionsError } = await supabase
    .from("coaching_sessions")
    .select("*, conversation_history") // Select conversation_history
    .eq("user_id", clarityUserId)
    .order("started_at", { ascending: false });

  if (sessionsError) {
    console.error("Error fetching sessions:", sessionsError);
    return { data: null, error: sessionsError };
  }

  return {
    data: {
      sessions: sessions || [],
      userProfile: userProfile,
    },
    error: null,
  };
}