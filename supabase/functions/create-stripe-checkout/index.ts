import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import Stripe from 'https://esm.sh/stripe@16.2.0?target=deno';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { plan_type, user_id, user_email, has_dedicated_line } = await req.json();

    if (!plan_type || !user_id || !user_email) {
      return new Response(JSON.stringify({ error: 'Missing plan_type, user_id, or user_email' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')! // Use service role key for backend operations
    );

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
      apiVersion: '2024-06-20',
      httpClient: Stripe.createFetchHttpClient(),
    });

    // Fetch the user's Stripe customer ID from Supabase
    const { data: userProfile, error: fetchError } = await supabase
      .from('clarity_users')
      .select('stripe_customer_id')
      .eq('user_id', user_id)
      .single();

    if (fetchError || !userProfile?.stripe_customer_id) {
      console.error('Error fetching Stripe customer ID or not found:', fetchError);
      return new Response(JSON.stringify({ error: 'Stripe customer ID not found for user.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const stripeCustomerId = userProfile.stripe_customer_id;

    let priceId: string;
    let hoursIncluded: number;

    switch (plan_type) {
      case 'starter_10':
        priceId = Deno.env.get('STRIPE_PRICE_ID_STARTER')!;
        hoursIncluded = 10;
        break;
      case 'growth_20':
        priceId = Deno.env.get('STRIPE_PRICE_ID_GROWTH')!;
        hoursIncluded = 20;
        break;
      default:
        return new Response(JSON.stringify({ error: 'Invalid plan type' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        });
    }

    const lineItems = [{
      price: priceId,
      quantity: 1,
    }];

    if (has_dedicated_line) {
      lineItems.push({
        price: Deno.env.get('STRIPE_PRICE_ID_DEDICATED_LINE')!,
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'subscription',
      success_url: `${req.headers.get('referer')}coaching?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.get('referer')}coaching`,
      customer: stripeCustomerId, // Pass the Stripe customer ID here
      client_reference_id: user_id,
      metadata: {
        user_id: user_id,
        plan_type: plan_type,
        hours_included: hoursIncluded,
        has_dedicated_line: has_dedicated_line ? 'true' : 'false',
      },
    });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Stripe checkout error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});