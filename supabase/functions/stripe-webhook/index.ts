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
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
      apiVersion: '2024-06-20',
      httpClient: Stripe.createFetchHttpClient(),
    });

    const signature = req.headers.get('stripe-signature');
    const body = await req.text();

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(
        body,
        signature!,
        Deno.env.get('STRIPE_WEBHOOK_SECRET')!
      );
    } catch (err) {
      console.error(`Webhook signature verification failed: ${err.message}`);
      return new Response(`Webhook Error: ${err.message}`, { status: 400 });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Helper function to update user profile
    const updateUserProfile = async (
      customerId: string,
      planType: string | null,
      hoursIncluded: number,
      hasDedicatedLine: boolean
    ) => {
      const { data: userProfile, error: userFetchError } = await supabase
        .from('clarity_users')
        .select('user_id')
        .eq('stripe_customer_id', customerId)
        .single();

      if (userFetchError || !userProfile) {
        console.error(`User not found for Stripe customer ID: ${customerId}`);
        return { error: new Error('User not found') };
      }

      const userId = userProfile.user_id;

      const { error: updateError } = await supabase
        .from('clarity_users')
        .update({
          current_plan: planType,
          hours_remaining: hoursIncluded, // Set hours to included amount
          has_dedicated_line: hasDedicatedLine,
        })
        .eq('user_id', userId);

      if (updateError) {
        console.error('Error updating user plan in Supabase:', updateError);
        return { error: updateError };
      }
      console.log(`User ${userId} profile updated: Plan=${planType}, Hours=${hoursIncluded}, DedicatedLine=${hasDedicatedLine}`);
      return { error: null };
    };

    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        const planType = subscription.metadata?.plan_type || null;
        const hoursIncluded = parseInt(subscription.metadata?.hours_included || '0', 10);
        const hasDedicatedLine = subscription.metadata?.has_dedicated_line === 'true';

        const { error } = await updateUserProfile(customerId, planType, hoursIncluded, hasDedicatedLine);
        if (error) {
          return new Response(JSON.stringify({ error: error.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 500,
          });
        }
        break;
      }
      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        // Only process if it's a subscription invoice
        if (invoice.subscription) {
          const subscriptionId = invoice.subscription as string;
          const customerId = invoice.customer as string;

          // Retrieve the full subscription object to get metadata
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);

          const planType = subscription.metadata?.plan_type || null;
          const hoursIncluded = parseInt(subscription.metadata?.hours_included || '0', 10);
          const hasDedicatedLine = subscription.metadata?.has_dedicated_line === 'true';

          const { error } = await updateUserProfile(customerId, planType, hoursIncluded, hasDedicatedLine);
          if (error) {
            return new Response(JSON.stringify({ error: error.message }), {
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
              status: 500,
            });
          }
        }
        break;
      }
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        // Set plan details to default/null for cancelled subscription
        const { error } = await updateUserProfile(customerId, null, 0, false); // Reset hours to 0
        if (error) {
          return new Response(JSON.stringify({ error: error.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 500,
          });
        }
        break;
      }
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Stripe webhook error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});