import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

export type AdminAffiliateProfile = Tables<'clarity_affiliates'>;
export type AdminReferral = Tables<'clarity_referrals'> & {
  referred_user: { email: string; display_name?: string | null; full_name?: string | null } | null;
};
export type AdminUserRole = Tables<'users_roles'> & { roles: { name: string } | null };

/**
 * Fetches all affiliate profiles for the admin dashboard.
 * @returns An array of affiliate profiles or an error.
 */
export async function fetchAllAffiliateProfiles() {
  const { data, error } = await supabase
    .from("clarity_affiliates")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching all affiliate profiles:", error);
    return { data: null, error };
  }
  return { data, error: null };
}

/**
 * Updates the status of an affiliate application.
 * @param affiliateId The ID of the affiliate to update.
 * @param status The new status ('approved' or 'rejected').
 * @returns The updated data or an error.
 */
export async function updateAffiliateStatus(affiliateId: string, status: Tables<'clarity_affiliates'>['status']) {
  const { data, error } = await supabase
    .from("clarity_affiliates")
    .update({ status: status, approved_at: status === 'approved' ? new Date().toISOString() : null })
    .eq("id", affiliateId)
    .select()
    .single();

  if (error) {
    console.error(`Error updating affiliate status for ${affiliateId}:`, error);
    return { data: null, error };
  }
  return { data, error: null };
}

/**
 * Fetches all referrals, optionally filtered by affiliate ID, for admin view.
 * Includes referred user details.
 * @param affiliateId Optional: Filter referrals by a specific affiliate ID.
 * @returns An array of referral data or an error.
 */
export async function fetchAllReferrals(affiliateId?: string) {
  let query = supabase
    .from("clarity_referrals")
    .select("*, referred_user:clarity_users(email, display_name, full_name)")
    .order("created_at", { ascending: false });

  if (affiliateId) {
    query = query.eq("affiliate_id", affiliateId);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching all referrals:", error);
    return { data: null, error };
  }
  return { data: data as AdminReferral[], error: null };
}

/**
 * Updates the paid_at status for a specific referral.
 * @param referralId The ID of the referral to update.
 * @param paidAt The timestamp when the referral was paid, or null to mark as unpaid.
 * @returns The updated data or an error.
 */
export async function updateReferralPaidStatus(referralId: string, paidAt: string | null) {
  const { data, error } = await supabase
    .from("clarity_referrals")
    .update({ paid_at: paidAt })
    .eq("id", referralId)
    .select()
    .single();

  if (error) {
    console.error(`Error updating referral paid status for ${referralId}:`, error);
    return { data: null, error };
  }
  return { data, error: null };
}

/**
 * Fetches all available roles from the database.
 * @returns An array of roles or an error.
 */
export async function fetchAllRoles() {
  const { data, error } = await supabase
    .from("roles")
    .select("*");

  if (error) {
    console.error("Error fetching all roles:", error);
    return { data: null, error };
  }
  return { data, error: null };
}

/**
 * Fetches a user's current roles.
 * @param clarityUserId The ID of the user (from clarity_users table).
 * @returns An array of user's roles or an error.
 */
export async function fetchUserCurrentRoles(clarityUserId: string) { // Changed parameter
  const { data, error } = await supabase
    .from("users_roles")
    .select("roles(name)")
    .eq("user_id", clarityUserId); // Use clarityUserId here

  if (error) {
    console.error(`Error fetching roles for user ${clarityUserId}:`, error);
    return { data: null, error };
  }
  return { data: data.map(ur => ur.roles?.name).filter(Boolean) as string[], error: null };
}

/**
 * Updates a user's roles. This function will replace all existing roles with the new set.
 * @param authUserId The ID of the user from auth.users table.
 * @param newRoleNames An array of role names to assign to the user.
 * @returns Success status or an error.
 */
export async function updateUserRoles(authUserId: string, newRoleNames: string[]) { // Changed parameter name
  // First, get the clarity_users.id from authUserId
  const { data: clarityUser, error: clarityUserFetchError } = await supabase
    .from("clarity_users")
    .select("id")
    .eq("user_id", authUserId) // Match auth.users.id with clarity_users.user_id
    .single();

  if (clarityUserFetchError || !clarityUser) {
    console.error(`Could not find clarity_user for auth user ID ${authUserId}:`, clarityUserFetchError);
    return { error: clarityUserFetchError || new Error("Clarity user not found.") };
  }

  const clarityUserId = clarityUser.id;

  // Fetch all available roles to map names to IDs
  const { data: allRoles, error: rolesError } = await fetchAllRoles();
  if (rolesError || !allRoles) {
    console.error("Failed to fetch all roles for update:", rolesError);
    return { error: rolesError || new Error("Could not fetch all roles.") };
  }

  // Map new role names to their IDs
  const newRoleIds = newRoleNames.map(name => allRoles.find(role => role.name === name)?.id).filter(Boolean);

  if (newRoleIds.length !== newRoleNames.length) {
    console.warn("Some specified role names were not found.");
  }

  // Start a transaction (or simulate one with sequential operations)
  // First, delete all existing roles for the user
  const { error: deleteError } = await supabase
    .from("users_roles")
    .delete()
    .eq("user_id", clarityUserId); // Use clarityUserId here

  if (deleteError) {
    console.error(`Error deleting existing roles for user ${clarityUserId}:`, deleteError);
    return { error: deleteError };
  }

  // Then, insert the new roles
  if (newRoleIds.length > 0) {
    const rolesToInsert: TablesInsert<'users_roles'>[] = newRoleIds.map(roleId => ({
      user_id: clarityUserId, // Use clarityUserId here
      role_id: roleId as string, // Cast to string as it's a UUID
    }));

    const { error: insertError } = await supabase
      .from("users_roles")
      .insert(rolesToInsert);

    if (insertError) {
      console.error(`Error inserting new roles for user ${clarityUserId}:`, insertError);
      return { error: insertError };
    }
  }

  return { error: null };
}

/**
 * Updates a user's hours remaining and dedicated line status.
 * @param clarityUserId The ID of the user (from clarity_users table).
 * @param hoursRemaining The new value for hours_remaining.
 * @param hasDedicatedLine The new value for has_dedicated_line.
 * @returns The updated data or an error.
 */
export async function updateUserSubscriptionDetails({
  clarityUserId,
  hoursRemaining,
  hasDedicatedLine,
}: {
  clarityUserId: string;
  hoursRemaining: number;
  hasDedicatedLine: boolean;
}) {
  const { data, error } = await supabase
    .from("clarity_users")
    .update({
      hours_remaining: hoursRemaining,
      has_dedicated_line: hasDedicatedLine,
    })
    .eq("id", clarityUserId)
    .select()
    .single();

  if (error) {
    console.error(`Error updating subscription details for user ${clarityUserId}:`, error);
    throw new Error(error.message); // Throw error for react-query mutation to catch
  }
  return data;
}