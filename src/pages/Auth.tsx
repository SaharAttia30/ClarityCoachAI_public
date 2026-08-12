import AuthForm from "@/components/AuthForm";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function Auth() {
  const { user, isLoading } = useAuthSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && user) {
      // Check if the user has an 'admin' role
      const isAdmin = user.roles?.includes("admin");
      if (isAdmin) {
        navigate("/admin");
      } else if (user.clarity_user_id && !user.onboarding_completed) { // Check clarity_user_id exists before onboarding check
        // If not an admin and onboarding is not completed, redirect to onboarding
        navigate("/onboarding");
      } else {
        navigate("/coaching"); // Redirect regular users to coaching dashboard
      }
    }
  }, [user, isLoading, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-rose/20 to-brand-sand/50 flex items-center justify-center">
      <AuthForm />
    </div>
  );
}