import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type AffiliateProfile = Tables<'clarity_affiliates'>;
export type Referral = Tables<'clarity_referrals'> & {
  referred_user: { email: string; display_name?: string | null; full_name?: string | null } | null; // Include referred user's email, display_name, and full_name
};

/**
 * Fetches the affiliate profile for the current authenticated user.
 * @param userEmail The email of the authenticated user.
 * @returns The affiliate profile data or null if not found/error.
 */
export async function fetchAffiliateProfile(userEmail: string) {
  const { data, error } = await supabase
    .from("clarity_affiliates")
    .select("*")
    .eq("email", userEmail)
    .single();

  if (error && error.code !== 'PGRST116') { // PGRST116 means "no rows found"
    console.error("Error fetching affiliate profile:", error);
    return { data: null, error };
  }
  return { data, error: null };
}

/**
 * Fetches referrals associated with a specific affiliate ID.
 * @param affiliateId The ID of the affiliate.
 * @returns An array of referral data or an error.
 */
export async function fetchAffiliateReferrals(affiliateId: string) {
  const { data, error } = await supabase
    .from("clarity_referrals")
    .select("*, referred_user:clarity_users(email, display_name, full_name)") // Fetch referred user's email, display_name, and full_name
    .eq("affiliate_id", affiliateId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching affiliate referrals:", error);
    return { data: null, error };
  }
  return { data: data as Referral[], error: null };
}