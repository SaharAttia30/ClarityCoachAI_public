import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { VoiceResponse } from 'https://esm.sh/twilio@5.2.2/lib/twiml/VoiceResponse';
import { GoogleGenerativeAI } from "https://esm.sh/@google/generative-ai@0.15.0";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Pricing constants (example values, adjust as needed)
const GEMINI_PRO_INPUT_COST_PER_TOKEN = 0.000000125; // $0.125 / 1M tokens
const GEMINI_PRO_OUTPUT_COST_PER_TOKEN = 0.000000375; // $0.375 / 1M tokens
const ELEVENLABS_COST_PER_CHARACTER = 0.000015; // $0.015 / 1000 characters (Tier 1)

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const twiml = new VoiceResponse();
  const params = new URLSearchParams(await req.text());
  const callSid = params.get('CallSid');
  const speechResult = params.get('SpeechResult'); // User's spoken input
  const userId = params.get('userId'); // Passed from initiate-twilio-call

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  const GEMINI_API_KEY = Deno.env.get('VITE_APP_GEMINI_API_KEY');
  const ELEVENLABS_API_KEY = Deno.env.get('ELEVENLABS_API_KEY');

  if (!GEMINI_API_KEY || !ELEVENLABS_API_KEY) {
    twiml.say("I'm sorry, the AI service is not fully configured. Please contact support.");
    twiml.hangup();
    return new Response(twiml.toString(), {
      headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
      status: 500,
    });
  }

  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-pro" });

  let currentSession: any; // To store the twilio_sessions row
  let conversationHistory: { role: string; parts: { text: string }[] }[] = [];
  let aiResponseText = "";
  let geminiInputTokens = 0;
  let geminiOutputTokens = 0;
  let elevenLabsCharacters = 0;

  try {
    if (!callSid) {
      twiml.say("I'm sorry, I couldn't identify this call. Please try again.");
      twiml.hangup();
      return new Response(twiml.toString(), {
        headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
        status: 400,
      });
    }

    // Try to fetch existing session
    const { data, error } = await supabase
      .from('twilio_sessions')
      .select('*')
      .eq('call_sid', callSid)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 means "no rows found"
      console.error("Error fetching twilio session:", error);
      twiml.say("I'm sorry, I encountered an error retrieving our conversation. Please try again.");
      twiml.hangup();
      return new Response(twiml.toString(), {
        headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
        status: 500,
      });
    }

    if (data) {
      currentSession = data;
      conversationHistory = data.conversation_history || [];
    } else {
      // New session, insert into twilio_sessions
      const { data: newSession, error: insertError } = await supabase
        .from('twilio_sessions')
        .insert({
          user_id: userId,
          call_sid: callSid,
          conversation_history: [],
          started_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (insertError) {
        console.error("Error inserting new twilio session:", insertError);
        twiml.say("I'm sorry, I couldn't start a new conversation session. Please try again.");
        twiml.hangup();
        return new Response(twiml.toString(), {
          headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
          status: 500,
        });
      }
      currentSession = newSession;
    }

    if (speechResult) {
      // User has spoken, add to history and get AI response
      conversationHistory.push({ role: "user", parts: [{ text: speechResult }] });

      const chat = model.startChat({ history: conversationHistory });
      const result = await chat.sendMessage(speechResult);
      const response = await result.response;
      aiResponseText = response.text();

      // Get token usage for Gemini
      const usage = response.usageMetadata;
      geminiInputTokens = usage?.promptTokenCount || 0;
      geminiOutputTokens = usage?.candidatesTokenCount || 0;

      if (aiResponseText) {
        conversationHistory.push({ role: "model", parts: [{ text: aiResponseText }] });
      } else {
        aiResponseText = "I'm sorry, I didn't get a clear response from the AI. Can you please repeat?";
      }
    } else if (conversationHistory.length === 0) {
      // This is the very first call to the function for a new session, after initial insert
      // Initial greeting from AI
      aiResponseText = "Hello, I'm your Clarity Coach AI. What's on your mind today?";
      conversationHistory.push({ role: "model", parts: [{ text: aiResponseText }] });
    } else {
      // No speech result, but not a new session. Could be a timeout or empty input.
      aiResponseText = "I didn't hear anything. Please tell me what's on your mind.";
    }

    // Use ElevenLabs to generate audio for AI response
    // Fetch user's preferred voice from clarity_users table
    const { data: userProfile, error: profileError } = await supabase
      .from('clarity_users')
      .select('ai_voice_gender')
      .eq('user_id', userId)
      .single();

    let voiceId = "pNInz6obpgDQGXGNPRfv"; // Default to Adam (male)
    if (userProfile && userProfile.ai_voice_gender) {
      if (userProfile.ai_voice_gender === "female") {
        voiceId = "21m00Tcm4TlvDq8ikWAM"; // Rachel
      } else if (userProfile.ai_voice_gender === "neutral") {
        voiceId = "EXAVITQu4vr4xnSDxMaL"; // Dorothy
      }
    }

    const elevenLabsApiUrl = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;

    const elevenLabsResponse = await fetch(elevenLabsApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': ELEVENLABS_API_KEY,
      },
      body: JSON.stringify({
        text: aiResponseText,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      }),
    });

    if (!elevenLabsResponse.ok) {
      console.error(`ElevenLabs API error: ${elevenLabsResponse.status} - ${await elevenLabsResponse.text()}`);
      twiml.say("I'm sorry, I'm having trouble with my voice right now. Please try again later.");
      twiml.hangup();
      return new Response(twiml.toString(), {
        headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
        status: 500,
      });
    }

    const audioBuffer = await elevenLabsResponse.arrayBuffer();
    const base64Audio = btoa(String.fromCharCode(...new Uint8Array(audioBuffer)));
    const audioUrl = `data:audio/mpeg;base64,${base64Audio}`; // Data URL for Twilio <Play>

    // Calculate estimated cost for ElevenLabs
    elevenLabsCharacters = aiResponseText.length;
    const elevenLabsEstimatedCost = elevenLabsCharacters * ELEVENLABS_COST_PER_CHARACTER;
    const geminiEstimatedCost = (geminiInputTokens * GEMINI_PRO_INPUT_COST_PER_TOKEN) + (geminiOutputTokens * GEMINI_PRO_OUTPUT_COST_PER_TOKEN);
    const totalEstimatedCost = elevenLabsEstimatedCost + geminiEstimatedCost;

    // Update conversation history in Supabase
    await supabase
      .from('twilio_sessions')
      .update({ conversation_history: conversationHistory })
      .eq('call_sid', callSid);

    // Log API usage for both Gemini and ElevenLabs
    const { error: logError } = await supabase.from('api_usage_logs').insert([
      {
        service_name: 'google_genai',
        model_name: 'gemini-pro',
        input_tokens: geminiInputTokens,
        output_tokens: geminiOutputTokens,
        estimated_cost: geminiEstimatedCost,
        user_id: userId,
        session_id: currentSession.id, // Link to twilio_sessions ID
      },
      {
        service_name: 'elevenlabs',
        model_name: 'eleven_multilingual_v2',
        audio_characters: elevenLabsCharacters,
        estimated_cost: elevenLabsEstimatedCost,
        user_id: userId,
        session_id: currentSession.id, // Link to twilio_sessions ID
      }
    ]);

    if (logError) {
      console.error('Error logging API usage:', logError);
    }

    // Play AI response and gather next input
    twiml.play({ loop: 1 }, audioUrl);
    twiml.gather({
      input: 'speech',
      timeout: 5, // seconds to wait for speech
      action: `${Deno.env.get('SUPABASE_URL')}/functions/v1/twilio-ai-voice?userId=${userId}`, // Call this function again
      method: 'POST',
      speechTimeout: 'auto',
    });

    return new Response(twiml.toString(), {
      headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
      status: 200,
    });

  } catch (error) {
    console.error('Error in twilio-ai-voice function:', error);
    // Attempt to log the error even if the main operation failed
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    await supabase.from('api_usage_logs').insert({
      service_name: 'twilio_ai_voice_error', // Specific service name for errors
      model_name: 'N/A',
      estimated_cost: 0,
      user_id: userId,
      session_id: currentSession?.id || null,
      // Add error details if needed
    });
    twiml.say("I'm sorry, an unexpected error occurred. Please try again.");
    twiml.hangup();
    return new Response(twiml.toString(), {
      headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
      status: 500,
    });
  }
});