import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { referred_user_id, referral_code } = await req.json();

    if (!referred_user_id || !referral_code) {
      return new Response(JSON.stringify({ error: 'Missing referred_user_id or referral_code' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')! // Use service role key for backend operations
    );

    // 1. Find the affiliate by referral_code
    const { data: affiliate, error: affiliateError } = await supabase
      .from('clarity_affiliates')
      .select('id, commission_rate, total_earnings')
      .eq('referral_code', referral_code)
      .single();

    if (affiliateError || !affiliate) {
      console.error('Affiliate not found for referral code:', referral_code, affiliateError);
      return new Response(JSON.stringify({ error: 'Affiliate not found or error fetching affiliate.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 404,
      });
    }

    const commissionAmount = affiliate.commission_rate ? (100 * affiliate.commission_rate) : 0; // Assuming a flat $100 value for now, adjust as needed

    // 2. Insert a new referral record
    const { data: referralData, error: insertReferralError } = await supabase
      .from('clarity_referrals')
      .insert({
        affiliate_id: affiliate.id,
        referred_user_id: referred_user_id,
        commission_amount: commissionAmount,
      })
      .select()
      .single();

    if (insertReferralError) {
      console.error('Error inserting referral:', insertReferralError);
      return new Response(JSON.stringify({ error: insertReferralError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    // 3. Update the affiliate's total_earnings
    const newTotalEarnings = (affiliate.total_earnings || 0) + commissionAmount;
    const { error: updateAffiliateError } = await supabase
      .from('clarity_affiliates')
      .update({ total_earnings: newTotalEarnings })
      .eq('id', affiliate.id);

    if (updateAffiliateError) {
      console.error('Error updating affiliate earnings:', updateAffiliateError);
      return new Response(JSON.stringify({ error: updateAffiliateError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    return new Response(JSON.stringify({ success: true, referral: referralData }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Error in handle-referral-signup function:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});