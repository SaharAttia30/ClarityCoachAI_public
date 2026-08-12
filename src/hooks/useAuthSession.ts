import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

interface UserWithRoles extends User {
  roles?: string[]; // Add roles property
  onboarding_completed?: boolean; // Add onboarding_completed property
  clarity_user_id?: string; // Add clarity_user_id to store the PK from clarity_users
}

export function useAuthSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<UserWithRoles | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Add isLoading state

  useEffect(() => {
    const fetchUserAndRoles = async (currentSession: Session | null) => {
      if (!currentSession) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      const authUser = currentSession.user;
      let userWithRoles: UserWithRoles = { ...authUser }; // Start with authUser properties

      try {
        // 1. Fetch clarity_users.id (PK) and onboarding_completed using auth.user.id
        const { data: clarityUser, error: clarityUserError } = await supabase
          .from("clarity_users")
          .select("id, onboarding_completed") // Select the PK 'id' from clarity_users
          .eq("user_id", authUser.id) // Match auth.users.id with clarity_users.user_id
          .single();

        if (clarityUserError) {
          console.error("Error fetching clarity user ID or onboarding status:", clarityUserError);
          // If clarityUser is not found, it means the handle_new_user trigger might not have run yet,
          // or there's an issue. The user object will only contain auth properties.
        } else if (clarityUser) {
          userWithRoles = {
            ...userWithRoles, // Keep existing auth properties
            onboarding_completed: clarityUser.onboarding_completed || false, // Default to false if null
            clarity_user_id: clarityUser.id, // Store the PK from clarity_users
          };

          // 2. Fetch roles using clarity_users.id (the PK)
          const { data: userRolesData, error: rolesError } = await supabase
            .from("users_roles")
            .select("roles(name)")
            .eq("user_id", clarityUser.id); // This is correct, references clarity_users.id

          if (rolesError) {
            console.error("Error fetching user roles:", rolesError);
          } else if (userRolesData) {
            userWithRoles = {
              ...userWithRoles,
              roles: userRolesData.map(ur => ur.roles?.name).filter(Boolean) as string[],
            };
          }
        }
      } catch (err) {
        console.error("Unexpected error fetching user roles/onboarding status:", err);
      } finally {
        setUser(userWithRoles);
        setIsLoading(false);
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session); // Update session state
      await fetchUserAndRoles(session);
    });

    // Initial fetch
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session); // Update session state
      await fetchUserAndRoles(data.session);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return { session, user, isLoading };
}