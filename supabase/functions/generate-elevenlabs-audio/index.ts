import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Pricing constants (example values, adjust as needed)
const ELEVENLABS_COST_PER_CHARACTER = 0.000015; // $0.015 / 1000 characters (Tier 1)

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let userId: string | null = null;
  let sessionId: string | null = null; // Assuming session_id might be passed for voice sessions

  try {
    const { voice_id, text, user_id, session_id } = await req.json(); // Expect user_id and session_id

    userId = user_id;
    sessionId = session_id;

    if (!voice_id || !text) {
      return new Response(JSON.stringify({ error: 'Missing voice_id or text' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const elevenLabsApiKey = Deno.env.get('ELEVENLABS_API_KEY');
    if (!elevenLabsApiKey) {
      return new Response(JSON.stringify({ error: 'ELEVENLABS_API_KEY not set as a Supabase secret.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    const elevenLabsApiUrl = `https://api.elevenlabs.io/v1/text-to-speech/${voice_id}`;

    const response = await fetch(elevenLabsApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': elevenLabsApiKey,
      },
      body: JSON.stringify({
        text: text,
        model_id: "eleven_multilingual_v2", // Use a suitable model
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`ElevenLabs API error: ${response.status} - ${errorText}`);
      // Log error even if API call failed
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
      );
      await supabase.from('api_usage_logs').insert({
        service_name: 'elevenlabs',
        model_name: 'eleven_multilingual_v2',
        audio_characters: text.length,
        estimated_cost: 0, // No cost if call failed
        user_id: userId,
        session_id: sessionId,
      });
      return new Response(JSON.stringify({ error: `ElevenLabs API error: ${response.statusText}` }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: response.status,
      });
    }

    const audioBuffer = await response.arrayBuffer();
    const base64Audio = btoa(String.fromCharCode(...new Uint8Array(audioBuffer)));

    // Calculate estimated cost
    const audioCharacters = text.length;
    const estimatedCost = audioCharacters * ELEVENLABS_COST_PER_CHARACTER;

    // Initialize Supabase client for logging
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Log API usage
    const { error: logError } = await supabase.from('api_usage_logs').insert({
      service_name: 'elevenlabs',
      model_name: 'eleven_multilingual_v2',
      audio_characters: audioCharacters,
      estimated_cost: estimatedCost,
      user_id: userId,
      session_id: sessionId,
    });

    if (logError) {
      console.error('Error logging API usage:', logError);
    }

    return new Response(JSON.stringify({ audio: base64Audio, mimeType: "audio/mpeg" }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Error in generate-elevenlabs-audio function:', error);
    // Attempt to log the error even if the main operation failed
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    await supabase.from('api_usage_logs').insert({
      service_name: 'elevenlabs',
      model_name: 'eleven_multilingual_v2',
      estimated_cost: 0,
      user_id: userId,
      session_id: sessionId,
    });
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});