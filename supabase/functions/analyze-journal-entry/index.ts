import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { GoogleGenerativeAI } from "https://esm.sh/@google/generative-ai@0.15.0";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Pricing constants (example values, adjust as needed)
const GEMINI_PRO_INPUT_COST_PER_TOKEN = 0.000000125; // $0.125 / 1M tokens
const GEMINI_PRO_OUTPUT_COST_PER_TOKEN = 0.000000375; // $0.375 / 1M tokens
const JOURNAL_ANALYSIS_MINUTES_COST = 1; // Cost of one journal analysis in minutes

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let userId: string | null = null;
  let journalEntryId: string | null = null;

  try {
    const { entry_id, entry_text, user_id } = await req.json(); // Expect user_id

    userId = user_id;
    journalEntryId = entry_id;

    if (!entry_id || !entry_text) {
      return new Response(JSON.stringify({ error: 'Missing entry_id or entry_text' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const GEMINI_API_KEY = Deno.env.get('VITE_APP_GEMINI_API_KEY');
    if (!GEMINI_API_KEY) {
      return new Response(JSON.stringify({ error: 'GEMINI_API_KEY not set' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-pro" }); // Using gemini-pro for text generation

    const prompt = `Analyze the following journal entry and provide a concise, empathetic summary of the user's emotions, key themes, and any potential insights. Keep the response under 200 words.

Journal Entry:
"${entry_text}"

AI Analysis:`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const aiAnalysis = response.text();

    // Get token usage
    const usage = response.usageMetadata;
    const inputTokens = usage?.promptTokenCount || 0;
    const outputTokens = usage?.candidatesTokenCount || 0;
    const estimatedCost = (inputTokens * GEMINI_PRO_INPUT_COST_PER_TOKEN) + (outputTokens * GEMINI_PRO_OUTPUT_COST_PER_TOKEN);

    // Initialize Supabase client for logging and database updates
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Log API usage
    const { error: logError } = await supabase.from('api_usage_logs').insert({
      service_name: 'google_genai',
      model_name: 'gemini-pro',
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      estimated_cost: estimatedCost,
      user_id: userId,
      journal_entry_id: journalEntryId,
    });

    if (logError) {
      console.error('Error logging API usage:', logError);
    }

    // Deduct hours from user's profile for the analysis
    if (userId) {
      const { data: userProfile, error: fetchUserError } = await supabase
        .from('clarity_users')
        .select('hours_remaining')
        .eq('user_id', userId)
        .single();

      if (fetchUserError || !userProfile) {
        console.error('Error fetching user profile for hour deduction:', fetchUserError);
        // Proceed without deduction if profile not found, but log it
      } else {
        const currentHoursRemaining = userProfile.hours_remaining || 0;
        const hoursToDeduct = JOURNAL_ANALYSIS_MINUTES_COST / 60; // Convert minutes to hours
        const newHoursRemaining = Math.max(0, currentHoursRemaining - hoursToDeduct);

        const { error: updateError } = await supabase
          .from('clarity_users')
          .update({ hours_remaining: newHoursRemaining })
          .eq('user_id', userId);

        if (updateError) {
          console.error('Error updating user hours after journal analysis:', updateError);
        }
      }
    }

    if (!aiAnalysis) {
      return new Response(JSON.stringify({ error: 'AI analysis failed to generate content.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    // Check if an analysis already exists for this entry
    const { data: existingAnalysis, error: fetchError } = await supabase
      .from("journal_ai_analysis")
      .select("id")
      .eq("journal_entry_id", entry_id)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 means "no rows found"
      console.error("Error checking existing analysis:", fetchError);
      return new Response(JSON.stringify({ error: fetchError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    let updateResult;
    if (existingAnalysis) {
      // Update existing analysis
      updateResult = await supabase
        .from("journal_ai_analysis")
        .update({ analysis_content: aiAnalysis, created_at: new Date().toISOString() })
        .eq("journal_entry_id", entry_id)
        .select()
        .single();
    } else {
      // Insert new analysis
      updateResult = await supabase
        .from("journal_ai_analysis")
        .insert({
          journal_entry_id: entry_id,
          analysis_content: aiAnalysis,
          analysis_type: "summary", // Default type
          created_at: new Date().toISOString(),
        })
        .select()
        .single();
    }

    if (updateResult.error) {
      console.error("Error saving AI analysis to DB:", updateResult.error);
      return new Response(JSON.stringify({ error: updateResult.error.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    return new Response(JSON.stringify({ analysis_content: aiAnalysis }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Error in analyze-journal-entry function:', error);
    // Attempt to log the error even if the main operation failed
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    await supabase.from('api_usage_logs').insert({
      service_name: 'google_genai_analysis_error', // Specific service name for errors
      model_name: 'gemini-pro',
      estimated_cost: 0,
      user_id: userId,
      journal_entry_id: journalEntryId,
    });
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});