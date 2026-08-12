import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { GoogleGenerativeAI } from "https://esm.sh/@google/generative-ai@0.15.0";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { WaveFile } from "https://esm.sh/wavefile@11.0.0"; // For converting audio formats if needed

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Pricing constants (example values, adjust as needed)
const GEMINI_PRO_VISION_INPUT_COST_PER_TOKEN = 0.000000125; // $0.125 / 1M tokens (placeholder, actual audio pricing varies)
const GEMINI_PRO_VISION_OUTPUT_COST_PER_TOKEN = 0.000000375; // $0.375 / 1M tokens (placeholder)
const AUDIO_TRANSCRIPTION_COST_PER_MINUTE = 0.006; // Example: $0.006 per minute for transcription

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let userId: string | null = null;
  let estimatedCost = 0;
  let audioDurationSeconds = 0;

  try {
    const { audio_base64, mime_type, user_id } = await req.json();
    userId = user_id;

    if (!audio_base64 || !mime_type || !userId) {
      return new Response(JSON.stringify({ error: 'Missing audio_base64, mime_type, or user_id' }), {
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
    const model = genAI.getGenerativeModel({ model: "gemini-pro-vision" }); // Using vision model for multimodal input

    // Decode base64 audio
    const audioBuffer = Uint8Array.from(atob(audio_base64), c => c.charCodeAt(0));

    // Attempt to get audio duration (rough estimate for common formats, or use a library)
    // For a more accurate duration, you might need a dedicated audio processing library
    // or rely on client-side calculation if possible.
    // For now, a simple heuristic or a placeholder.
    // If it's a WAV file, we can use wavefile to get duration.
    if (mime_type.includes("audio/wav")) {
      try {
        const wav = new WaveFile(audioBuffer);
        audioDurationSeconds = wav.duration;
      } catch (e) {
        console.warn("Could not parse WAV file for duration:", e);
        // Fallback to a heuristic if parsing fails
        audioDurationSeconds = audioBuffer.length / (44100 * 2); // Rough estimate for 16-bit stereo at 44.1kHz
      }
    } else {
      // For other formats like webm, a more complex parsing or client-side duration is needed.
      // Placeholder: assume 1 minute per 1MB for a very rough estimate if no other info.
      // This is highly unreliable and should be replaced with actual duration.
      audioDurationSeconds = (audioBuffer.length / (1024 * 1024)) * 60; // 1MB ~ 1 minute
    }
    
    estimatedCost = (audioDurationSeconds / 60) * AUDIO_TRANSCRIPTION_COST_PER_MINUTE;

    const prompt = [
      {
        text: "Transcribe the following audio. Provide only the spoken text, without any additional commentary or formatting.",
      },
      {
        inlineData: {
          mimeType: mime_type,
          data: audio_base64,
        },
      },
    ];

    const result = await model.generateContent({ contents: [{ role: "user", parts: prompt }] });
    const response = await result.response;
    const transcribedText = response.text();

    // Initialize Supabase client for logging and hour deduction
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Log API usage
    const { error: logError } = await supabase.from('api_usage_logs').insert({
      service_name: 'google_genai_transcription',
      model_name: 'gemini-pro-vision',
      audio_duration_seconds: audioDurationSeconds,
      estimated_cost: estimatedCost,
      user_id: userId,
    });

    if (logError) {
      console.error('Error logging API usage:', logError);
    }

    // Deduct hours from user's profile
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
      const hoursToDeduct = audioDurationSeconds / 3600; // Convert seconds to hours
      const newHoursRemaining = Math.max(0, currentHoursRemaining - hoursToDeduct);

      const { error: updateError } = await supabase
        .from('clarity_users')
        .update({ hours_remaining: newHoursRemaining })
        .eq('user_id', userId);

      if (updateError) {
        console.error('Error updating user hours after transcription:', updateError);
      }
    }

    if (!transcribedText) {
      return new Response(JSON.stringify({ error: 'AI failed to transcribe audio.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    return new Response(JSON.stringify({ transcribed_text: transcribedText }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Error in transcribe-audio-entry function:', error);
    // Attempt to log the error even if the main operation failed
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    await supabase.from('api_usage_logs').insert({
      service_name: 'google_genai_transcription_error',
      model_name: 'gemini-pro-vision',
      audio_duration_seconds: audioDurationSeconds,
      estimated_cost: 0,
      user_id: userId,
    });
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});