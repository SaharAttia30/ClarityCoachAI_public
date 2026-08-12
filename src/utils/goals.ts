import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

type Goal = TablesInsert<'user_goals'> & { id: string }; // Extend with id for fetched goals

/**
 * Inserts a new user goal into the database.
 * @param goalData The data for the new goal.
 * @param clarityUserId The ID of the user (clarity_users.id).
 * @returns The inserted data or an error.
 */
export async function insertGoal(goalData: TablesInsert<'user_goals'>, clarityUserId: string) { // Added clarityUserId
  const { data, error } = await supabase
    .from("user_goals")
    .insert({ ...goalData, user_id: clarityUserId }) // Use clarityUserId here
    .select()
    .single();
  return { data, error };
}

/**
 * Fetches all goals for a specific user.
 * @param clarityUserId The ID of the user whose goals to fetch (clarity_users.id).
 * @returns An array of user goals or an error.
 */
export async function fetchGoals(clarityUserId: string) { // Changed parameter
  const { data, error } = await supabase
    .from("user_goals")
    .select("*")
    .eq("user_id", clarityUserId) // Use clarityUserId here
    .order("created_at", { ascending: false });
  return { data: data as Goal[], error };
}

/**
 * Updates an existing user goal.
 * @param goalId The ID of the goal to update.
 * @param goalData The updated data for the goal.
 * @returns The updated data or an error.
 */
export async function updateGoal(goalId: string, goalData: TablesUpdate<'user_goals'>) {
  const { data, error } = await supabase
    .from("user_goals")
    .update(goalData)
    .eq("id", goalId)
    .select()
    .single();
  return { data, error };
}

/**
 * Deletes a user goal.
 * @param goalId The ID of the goal to delete.
 * @returns Success status or an error.
 */
export async function deleteGoal(goalId: string) {
  const { error } = await supabase
    .from("user_goals")
    .delete()
    .eq("id", goalId);
  return { error };
}