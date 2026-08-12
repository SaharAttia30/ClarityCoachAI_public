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
const GOAL_ASSISTANCE_MINUTES_COST = 0.5; // Cost of one goal assistance in minutes

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let userId: string | null = null;
  let estimatedCost = 0;

  try {
    const { raw_goal_idea, user_id } = await req.json();
    userId = user_id;

    if (!raw_goal_idea || !user_id) {
      return new Response(JSON.stringify({ error: 'Missing raw_goal_idea or user_id' }), {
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
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    const prompt = `Given the following raw goal idea, rephrase it into a SMART (Specific, Measurable, Achievable, Relevant, Time-bound) goal. Provide the output as a JSON object with 'title', 'description', and 'target_date' (ISO 8601 format, optional). If a target date is not easily inferable, omit it.

Raw Goal Idea: "${raw_goal_idea}"

Example Output:
{
  "title": "Complete a 5k run",
  "description": "Train consistently for 12 weeks to improve endurance and complete a 5k run without stopping.",
  "target_date": "2024-12-31T00:00:00.000Z"
}

SMART Goal:`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const aiResponseText = response.text();

    // Get token usage
    const usage = response.usageMetadata;
    const inputTokens = usage?.promptTokenCount || 0;
    const outputTokens = usage?.candidatesTokenCount || 0;
    estimatedCost = (inputTokens * GEMINI_PRO_INPUT_COST_PER_TOKEN) + (outputTokens * GEMINI_PRO_OUTPUT_COST_PER_TOKEN);

    // Initialize Supabase client for logging and hour deduction
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Log API usage
    const { error: logError } = await supabase.from('api_usage_logs').insert({
      service_name: 'google_genai_goal_assist',
      model_name: 'gemini-pro',
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      estimated_cost: estimatedCost,
      user_id: userId,
    });

    if (logError) {
      console.error('Error logging API usage:', logError);
    }

    // Deduct hours from user's profile
    const { data: userProfile, error: fetchUserError } = await supabase
      .from('clarity_users')
      .select('hours_remaining, id')
      .eq('user_id', userId)
      .single();

    if (fetchUserError || !userProfile) {
      console.error('Error fetching user profile for hour deduction:', fetchUserError);
    } else {
      const currentHoursRemaining = userProfile.hours_remaining || 0;
      const hoursToDeduct = GOAL_ASSISTANCE_MINUTES_COST / 60; // Convert minutes to hours
      const newHoursRemaining = Math.max(0, currentHoursRemaining - hoursToDeduct);

      const { error: updateError } = await supabase
        .from('clarity_users')
        .update({ hours_remaining: newHoursRemaining })
        .eq('id', userProfile.id); // Use clarity_users.id here

      if (updateError) {
        console.error('Error updating user hours after goal assistance:', updateError);
      }
    }

    if (!aiResponseText) {
      return new Response(JSON.stringify({ error: 'AI failed to generate a SMART goal.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    let smartGoal;
    try {
      smartGoal = JSON.parse(aiResponseText);
    } catch (parseError) {
      console.error("Failed to parse AI response as JSON:", parseError);
      return new Response(JSON.stringify({ error: 'AI response was not valid JSON.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    return new Response(JSON.stringify({ smart_goal: smartGoal }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Error in generate-smart-goal function:', error);
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    await supabase.from('api_usage_logs').insert({
      service_name: 'google_genai_goal_assist_error',
      model_name: 'gemini-pro',
      estimated_cost: 0,
      user_id: userId,
    });
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});