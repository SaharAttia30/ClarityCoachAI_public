import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import twilio from 'https://esm.sh/twilio@5.2.2'; // Using a Deno-compatible Twilio import

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { user_id } = await req.json();

    if (!user_id) {
      return new Response(JSON.stringify({ error: 'Missing user_id' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Fetch user's phone number and dedicated line status
    const { data: userProfile, error: profileError } = await supabase
      .from('clarity_users')
      .select('phone_number, has_dedicated_line')
      .eq('user_id', user_id)
      .single();

    if (profileError || !userProfile) {
      console.error('Error fetching user profile:', profileError);
      return new Response(JSON.stringify({ error: 'User profile not found or error fetching.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 404,
      });
    }

    if (!userProfile.has_dedicated_line || !userProfile.phone_number) {
      return new Response(JSON.stringify({ error: 'User does not have a dedicated line or phone number set.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 403,
      });
    }

    const accountSid = Deno.env.get('TWILIO_ACCOUNT_SID');
    const authToken = Deno.env.get('TWILIO_AUTH_TOKEN');
    const twilioPhoneNumber = Deno.env.get('TWILIO_PHONE_NUMBER');

    if (!accountSid || !authToken || !twilioPhoneNumber) {
      return new Response(JSON.stringify({ error: 'Twilio credentials not set in environment variables.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    const client = twilio(accountSid, authToken);

    // The URL Twilio will request when the call connects.
    // Pass the user_id as a query parameter to the twilio-ai-voice function
    const twimlUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/twilio-ai-voice?userId=${user_id}`;

    const call = await client.calls.create({
      to: userProfile.phone_number,
      from: twilioPhoneNumber,
      url: twimlUrl, // This URL will be fetched by Twilio when the call is answered
    });

    return new Response(JSON.stringify({ callSid: call.sid, message: 'Call initiated successfully.' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Error initiating Twilio call:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});