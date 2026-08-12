import { supabase } from "@/integrations/supabase/client";

/**
 * Inserts a new journal entry into the database.
 * @param clarityUserId The ID of the user creating the entry (clarity_users.id).
 * @param entryText The content of the journal entry (transcribed for voice).
 * @param isVoiceEntry Whether the entry originated as a voice note.
 * @param voiceRecordingUrl The URL to the voice recording, if applicable.
 * @returns The inserted data or an error.
 */
export async function insertJournalEntry(clarityUserId: string, entryText: string, isVoiceEntry: boolean, voiceRecordingUrl: string | null) { // Changed parameter
  const { data, error } = await supabase
    .from("journal_entries")
    .insert({
      user_id: clarityUserId, // Use clarityUserId here
      entry_text: entryText,
      created_at: new Date().toISOString(),
      is_voice_entry: isVoiceEntry,
      voice_recording_url: voiceRecordingUrl,
    })
    .select()
    .single(); // Select the inserted row

  return { data, error };
}

/**
 * Fetches all journal entries for a specific user.
 * @param clarityUserId The ID of the user whose entries to fetch (clarity_users.id).
 * @returns An array of journal entries or an error.
 */
export async function fetchJournalEntries(clarityUserId: string) { // Changed parameter
  const { data, error } = await supabase
    .from("journal_entries")
    .select("*, journal_ai_analysis(analysis_content)") // Select analysis content if available
    .eq("user_id", clarityUserId) // Use clarityUserId here
    .order("created_at", { ascending: false });

  // Flatten the data to include analysis directly on the entry object
  const entriesWithAnalysis = data?.map(entry => ({
    ...entry,
    ai_generated_summary: entry.journal_ai_analysis?.[0]?.analysis_content || null,
  }));

  return { data: entriesWithAnalysis, error };
}

/**
 * Updates a journal entry with AI analysis content.
 * @param entryId The ID of the journal entry to update.
 * @param analysisContent The AI-generated analysis content.
 * @returns The updated data or an error.
 */
export async function updateJournalEntryWithAnalysis(entryId: string, analysisContent: string) {
  // First, check if an analysis already exists for this entry
  const { data: existingAnalysis, error: fetchError } = await supabase
    .from("journal_ai_analysis")
    .select("id")
    .eq("journal_entry_id", entryId)
    .single();

  if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 means "no rows found"
    console.error("Error checking existing analysis:", fetchError);
    return { data: null, error: fetchError };
  }

  if (existingAnalysis) {
    // If analysis exists, update it
    const { data, error } = await supabase
      .from("journal_ai_analysis")
      .update({ analysis_content: analysisContent, created_at: new Date().toISOString() })
      .eq("journal_entry_id", entryId)
      .select()
      .single();
    return { data, error };
  } else {
    // If no analysis exists, insert a new one
    const { data, error } = await supabase
      .from("journal_ai_analysis")
      .insert({
        journal_entry_id: entryId,
        analysis_content: analysisContent,
        analysis_type: "summary", // Default type
        created_at: new Date().toISOString(),
      })
      .select()
      .single();
    return { data, error };
  }
}