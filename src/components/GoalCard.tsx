import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Edit, Trash2, Loader2, CalendarDays, TrendingUp } from "lucide-react"; // Added TrendingUp
import { toast } from "sonner";
import GoalForm from "./GoalForm";
import { updateGoal, deleteGoal } from "@/utils/goals";
import type { TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { Slider } from "@/components/ui/slider"; // Import Slider
import { Label } from "@/components/ui/label"; // Import Label

interface GoalCardProps {
  goal: TablesInsert<'user_goals'> & { id: string };
  onGoalUpdated: () => void; // Callback to refresh goals list
  onGoalDeleted: () => void; // Callback to refresh goals list
}

export default function GoalCard({ goal, onGoalUpdated, onGoalDeleted }: GoalCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentProgress, setCurrentProgress] = useState<number[]>([goal.progress_percentage || 0]); // State for slider

  const formattedDate = goal.target_date ? new Date(goal.target_date).toLocaleDateString() : "No target date";
  const isCompleted = !!goal.completed_at;

  const handleUpdateGoal = async (data: TablesUpdate<'user_goals'>) => {
    setIsSubmitting(true);
    const { error } = await updateGoal(goal.id, data);
    setIsSubmitting(false);
    if (error) {
      console.error("Error updating goal:", error);
      toast.error("Failed to update goal.");
    } else {
      toast.success("Goal updated successfully!");
      setIsEditing(false);
      onGoalUpdated();
    }
  };

  const handleMarkComplete = async () => {
    setIsSubmitting(true);
    const { error } = await updateGoal(goal.id, {
      completed_at: isCompleted ? null : new Date().toISOString(),
      progress_percentage: isCompleted ? 0 : 100, // Set progress to 0 or 100 on complete/incomplete
    });
    setIsSubmitting(false);
    if (error) {
      console.error("Error marking goal complete:", error);
      toast.error("Failed to update goal status.");
    } else {
      toast.success(isCompleted ? "Goal marked as incomplete!" : "Goal marked as complete!");
      onGoalUpdated();
    }
  };

  const handleProgressChange = async (value: number[]) => {
    const newProgress = value[0];
    setCurrentProgress(value); // Update local state immediately for smooth slider
    setIsSubmitting(true);
    const { error } = await updateGoal(goal.id, {
      progress_percentage: newProgress,
      completed_at: newProgress === 100 ? new Date().toISOString() : null, // Auto-complete if 100%
    });
    setIsSubmitting(false);
    if (error) {
      console.error("Error updating progress:", error);
      toast.error("Failed to update progress.");
    } else {
      toast.success("Progress updated!");
      onGoalUpdated(); // Refresh the list to reflect changes
    }
  };

  const handleDeleteGoal = async () => {
    if (!window.confirm("Are you sure you want to delete this goal? This action cannot be undone.")) {
      return;
    }
    setIsDeleting(true);
    const { error } = await deleteGoal(goal.id);
    setIsDeleting(false);
    if (error) {
      console.error("Error deleting goal:", error);
      toast.error("Failed to delete goal.");
    } else {
      toast.success("Goal deleted!");
      onGoalDeleted();
    }
  };

  return (
    <Card className={`bg-white border-border shadow-sm ${isCompleted ? "opacity-70" : ""}`}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold text-brand-brown flex justify-between items-center">
          {goal.goal_title}
          <div className="flex gap-2">
            {isCompleted && <CheckCircle className="h-5 w-5 text-green-600" title="Completed" />}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsEditing(true)}
              disabled={isSubmitting || isDeleting}
              className="text-brand-brown hover:bg-brand-rose/20 p-1 h-auto"
              title="Edit Goal"
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDeleteGoal}
              disabled={isSubmitting || isDeleting}
              className="text-red-500 hover:bg-red-100 p-1 h-auto"
              title="Delete Goal"
            >
              {isDeleting ? <Loader2 className="animate-spin h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isEditing ? (
          <GoalForm
            initialData={goal}
            onSubmit={handleUpdateGoal}
            onCancel={() => setIsEditing(false)}
            isSubmitting={isSubmitting}
          />
        ) : (
          <>
            <p className="text-sm text-muted-foreground mb-2 whitespace-pre-wrap">{goal.goal_description || "No description provided."}</p>
            <div className="flex items-center text-xs text-muted-foreground mb-2">
              <CalendarDays className="h-3 w-3 mr-1" />
              Target: {formattedDate}
            </div>
            <div className="flex items-center text-xs text-muted-foreground mb-4">
              <TrendingUp className="h-3 w-3 mr-1" />
              Progress: {currentProgress[0]}%
            </div>
            <Slider
              min={0}
              max={100}
              step={1}
              value={currentProgress}
              onValueChange={setCurrentProgress}
              onValueCommit={handleProgressChange} // Save on commit
              className="w-full mb-4"
              disabled={isSubmitting || isDeleting}
            />
            <Button
              onClick={handleMarkComplete}
              disabled={isSubmitting || isDeleting}
              className={`w-full ${isCompleted ? "bg-gray-300 text-gray-700 hover:bg-gray-400" : "bg-brand-clay text-brand-brown hover:bg-brand-rose/80"} transition`}
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin h-4 w-4" />
              ) : isCompleted ? (
                "Mark Incomplete"
              ) : (
                "Mark Complete"
              )}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}