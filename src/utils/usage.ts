import { supabase } from "@/integrations/supabase/client";

/**
 * Deducts a specified number of minutes from a user's remaining hours.
 * Converts minutes to hours for deduction.
 * @param clarityUserId The ID of the user (clarity_users.id).
 * @param minutesToDeduct The number of minutes to deduct.
 * @returns True if deduction was successful, false otherwise.
 */
export async function deductUserHours(clarityUserId: string, minutesToDeduct: number): Promise<boolean> { // Changed parameter
  if (minutesToDeduct <= 0) {
    console.warn("No minutes to deduct.");
    return true;
  }

  const hoursToDeduct = minutesToDeduct / 60;

  const { data: userProfile, error: fetchError } = await supabase
    .from("clarity_users")
    .select("hours_remaining")
    .eq("id", clarityUserId) // Use clarityUserId here
    .single();

  if (fetchError) {
    console.error("Error fetching user profile for hour deduction:", fetchError);
    return false;
  }

  if (!userProfile) {
    console.error("User profile not found for hour deduction:", clarityUserId);
    return false;
  }

  const currentHoursRemaining = userProfile.hours_remaining || 0;
  const newHoursRemaining = Math.max(0, currentHoursRemaining - hoursToDeduct);

  const { error: updateError } = await supabase
    .from("clarity_users")
    .update({ hours_remaining: newHoursRemaining })
    .eq("id", clarityUserId); // Use clarityUserId here

  if (updateError) {
    console.error("Error updating user's hours remaining:", updateError);
    return false;
  }

  console.log(`Deducted ${hoursToDeduct.toFixed(2)} hours (${minutesToDeduct} minutes) from user ${clarityUserId}. Remaining: ${newHoursRemaining.toFixed(2)} hours.`);
  return true;
}