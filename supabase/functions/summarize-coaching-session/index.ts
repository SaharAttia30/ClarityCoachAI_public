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

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let userId: string | null = null;
  let sessionId: string | null = null;

  try {
    const { conversation_history, user_id, session_id } = await req.json(); // Expect user_id and session_id

    userId = user_id;
    sessionId = session_id;

    if (!conversation_history || !Array.isArray(conversation_history) || conversation_history.length === 0) {
      return new Response(JSON.stringify({ error: 'Missing or invalid conversation_history' }), {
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

    const formattedHistory = conversation_history.map((msg: { sender: string; content: string }) => {
      return `${msg.sender === 'user' ? 'User' : 'AI'}: ${msg.content}`;
    }).join('\n');

    const prompt = `Summarize the following coaching conversation. Focus on key topics discussed, emotions expressed, and any insights or action points. Keep the summary concise, under 150 words.

Conversation:
${formattedHistory}

Summary:`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const aiSummary = response.text();

    // Get token usage
    const usage = response.usageMetadata;
    const inputTokens = usage?.promptTokenCount || 0;
    const outputTokens = usage?.candidatesTokenCount || 0;
    const estimatedCost = (inputTokens * GEMINI_PRO_INPUT_COST_PER_TOKEN) + (outputTokens * GEMINI_PRO_OUTPUT_COST_PER_TOKEN);

    // Initialize Supabase client for logging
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
      session_id: sessionId,
    });

    if (logError) {
      console.error('Error logging API usage:', logError);
    }

    if (!aiSummary) {
      return new Response(JSON.stringify({ error: 'AI failed to generate a summary.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    return new Response(JSON.stringify({ summary: aiSummary }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Error in summarize-coaching-session function:', error);
    // Attempt to log the error even if the main operation failed
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    await supabase.from('api_usage_logs').insert({
      service_name: 'google_genai',
      model_name: 'gemini-pro', // Or 'unknown' if model couldn't be determined
      estimated_cost: 0, // No cost if call failed
      user_id: userId,
      session_id: sessionId,
      // Add error details if needed
    });
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});