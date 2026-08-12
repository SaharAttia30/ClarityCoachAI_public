import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { useAuthSession } from "@/hooks/useAuthSession";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, Target } from "lucide-react";
import { fetchGoals, insertGoal } from "@/utils/goals";
import GoalCard from "@/components/GoalCard";
import GoalForm from "@/components/GoalForm";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { TablesInsert } from "@/integrations/supabase/types";

export default function Goals() {
  const { user, isLoading: userLoading } = useAuthSession();
  const [goals, setGoals] = useState<any[]>([]);
  const [loadingGoals, setLoadingGoals] = useState(true);
  const [isAddingGoal, setIsAddingGoal] = useState(false);
  const [isSubmittingNewGoal, setIsSubmittingNewGoal] = useState(false);

  const loadGoals = async () => {
    if (!user?.clarity_user_id) { // Use clarity_user_id
      setLoadingGoals(false);
      return;
    }
    setLoadingGoals(true);
    const { data, error } = await fetchGoals(user.clarity_user_id); // Use clarity_user_id
    if (error) {
      console.error("Error fetching goals:", error);
      toast.error("Failed to load your goals.");
    } else {
      setGoals(data || []);
    }
    setLoadingGoals(false);
  };

  useEffect(() => {
    loadGoals();
  }, [user?.clarity_user_id]); // Depend on clarity_user_id

  const handleAddGoal = async (goalData: TablesInsert<'user_goals'>) => {
    if (!user?.clarity_user_id) return; // Use clarity_user_id
    setIsSubmittingNewGoal(true);
    const { data, error } = await insertGoal(goalData, user.clarity_user_id); // Pass clarity_user_id
    setIsSubmittingNewGoal(false);

    if (error) {
      console.error("Error adding goal:", error);
      toast.error("Failed to add new goal.");
    } else {
      toast.success("Goal added successfully!");
      setIsAddingGoal(false); // Close the dialog
      loadGoals(); // Refresh the list
    }
  };

  if (userLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-brand-brown h-8 w-8" />
        <p className="text-muted-foreground mt-4">Loading your goals...</p>
      </div>
    );
  }

  if (!user || !user.clarity_user_id) { // Also check for clarity_user_id
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-4">
        <h1 className="text-2xl font-bold text-brand-brown mb-4">Access Denied</h1>
        <p className="text-muted-foreground mb-6">Please log in to access your goals.</p>
        <Button onClick={() => window.location.href = "/auth?mode=login"} className="bg-brand-clay text-brand-brown hover:bg-brand-rose/80">
          Go to Login
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-muted flex flex-col">
      <Navbar />
      <div className="max-w-2xl mx-auto py-12 px-4 flex-1">
        <h1 className="text-3xl font-bold mb-8 text-center text-brand-brown flex items-center justify-center gap-3">
          <Target className="h-8 w-8 text-brand-coral" /> Your Coaching Goals
        </h1>

        {/* Add New Goal Section */}
        <div className="bg-brand-clay rounded-lg shadow-md border border-border p-6 mb-8">
          <h2 className="text-xl font-bold mb-4 text-brand-brown">Set a New Goal</h2>
          <Dialog open={isAddingGoal} onOpenChange={setIsAddingGoal}>
            <DialogTrigger asChild>
              <Button className="w-full bg-brand-coral text-white hover:bg-brand-coral/90 transition">
                Add New Goal
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-brand-clay">
              <DialogHeader>
                <DialogTitle className="text-brand-brown">Create New Goal</DialogTitle>
              </DialogHeader>
              <GoalForm
                onSubmit={handleAddGoal}
                onCancel={() => setIsAddingGoal(false)}
                isSubmitting={isSubmittingNewGoal}
              />
            </DialogContent>
          </Dialog>
        </div>

        {/* Past Goals Section */}
        <div className="bg-brand-clay rounded-lg shadow-md border border-border p-6">
          <h2 className="text-xl font-bold mb-4 text-brand-brown">Your Goals</h2>
          {loadingGoals ? (
            <div className="text-center py-8">
              <Loader2 className="animate-spin text-brand-brown h-6 w-6 mx-auto" />
              <p className="text-muted-foreground mt-2">Loading your goals...</p>
            </div>
          ) : goals.length === 0 ? (
            <p className="text-center text-muted-foreground italic py-8">No goals set yet. Add your first goal above!</p>
          ) : (
            <div className="space-y-6">
              {goals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  onGoalUpdated={loadGoals}
                  onGoalDeleted={loadGoals}
                />
              ))}
            </div>
          )}
        </div>
      </div>
      <footer className="w-full py-7 text-center mt-auto bg-surface text-muted text-sm opacity-80">
        &copy; {new Date().getFullYear()} ClarityCoachAI. All rights reserved.
      </footer>
    </div>
  );
}