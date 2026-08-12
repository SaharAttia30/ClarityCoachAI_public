import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider"; // Import Slider
import { Loader2, Sparkles } from "lucide-react"; // Import Sparkles
import type { TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client"; // Import supabase
import { toast } from "sonner"; // Import toast
import { useAuthSession } from "@/hooks/useAuthSession"; // Import useAuthSession

interface GoalFormProps {
  initialData?: TablesInsert<'user_goals'> & { id?: string }; // For editing existing goals
  onSubmit: (data: TablesInsert<'user_goals'> | TablesUpdate<'user_goals'>) => Promise<void>;
  onCancel?: () => void;
  isSubmitting: boolean;
}

export default function GoalForm({ initialData, onSubmit, onCancel, isSubmitting }: GoalFormProps) {
  const { user } = useAuthSession();
  const [goalTitle, setGoalTitle] = useState(initialData?.goal_title || "");
  const [goalDescription, setGoalDescription] = useState(initialData?.goal_description || "");
  const [targetDate, setTargetDate] = useState(initialData?.target_date ? initialData.target_date.split('T')[0] : ""); // Format for input type="date"
  const [progressPercentage, setProgressPercentage] = useState<number[]>(initialData?.progress_percentage !== null && initialData?.progress_percentage !== undefined ? [initialData.progress_percentage] : [0]); // New state for progress
  const [isGeneratingSuggestion, setIsGeneratingSuggestion] = useState(false);

  useEffect(() => {
    if (initialData) {
      setGoalTitle(initialData.goal_title || "");
      setGoalDescription(initialData.goal_description || "");
      setTargetDate(initialData.target_date ? initialData.target_date.split('T')[0] : "");
      setProgressPercentage(initialData.progress_percentage !== null && initialData.progress_percentage !== undefined ? [initialData.progress_percentage] : [0]);
    }
  }, [initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const dataToSubmit: TablesInsert<'user_goals'> | TablesUpdate<'user_goals'> = {
      goal_title: goalTitle,
      goal_description: goalDescription || null,
      target_date: targetDate ? new Date(targetDate).toISOString() : null,
      progress_percentage: progressPercentage[0], // Use the first element of the array
    };
    await onSubmit(dataToSubmit);
  };

  const handleGenerateSmartGoal = async () => {
    if (!user?.id) {
      toast.error("You must be logged in to get AI suggestions.");
      return;
    }
    if (!goalTitle.trim()) {
      toast.info("Please enter a goal title before getting AI suggestions.");
      return;
    }

    setIsGeneratingSuggestion(true);
    toast.loading("Generating SMART goal suggestions...", { id: "ai-goal-toast" });

    try {
      const { data, error } = await supabase.functions.invoke('generate-smart-goal', {
        body: { raw_goal_idea: goalTitle, user_id: user.id },
      });

      if (error) {
        console.error("Error generating SMART goal:", error);
        toast.error("Failed to get AI suggestions. Please try again.", { id: "ai-goal-toast" });
        return;
      }

      if (data && (data as any).smart_goal) {
        const smartGoal = (data as any).smart_goal;
        setGoalTitle(smartGoal.title || goalTitle);
        setGoalDescription(smartGoal.description || goalDescription);
        if (smartGoal.target_date) {
          setTargetDate(new Date(smartGoal.target_date).toISOString().split('T')[0]);
        }
        toast.success("AI suggestions applied!", { id: "ai-goal-toast" });
      } else {
        toast.error("AI did not return a suggestion.", { id: "ai-goal-toast" });
      }
    } catch (err) {
      console.error("Unexpected error during AI goal generation:", err);
      toast.error("An unexpected error occurred. Please try again.", { id: "ai-goal-toast" });
    } finally {
      setIsGeneratingSuggestion(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="goalTitle" className="text-brand-brown">Goal Title</Label>
        <Input
          id="goalTitle"
          type="text"
          placeholder="e.g., Improve communication skills"
          value={goalTitle}
          onChange={(e) => setGoalTitle(e.target.value)}
          required
          className="bg-white text-brand-brown border-border focus:border-brand-coral"
          disabled={isSubmitting || isGeneratingSuggestion}
        />
        <Button
          type="button"
          onClick={handleGenerateSmartGoal}
          disabled={isSubmitting || isGeneratingSuggestion || !goalTitle.trim()}
          className="mt-2 w-full bg-brand-sand text-brand-brown hover:bg-brand-sand/80 transition"
        >
          {isGeneratingSuggestion ? (
            <>
              <Loader2 className="animate-spin mr-2 h-4 w-4" /> Generating...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" /> Get AI Suggestions (SMART Goal)
            </>
          )}
        </Button>
      </div>
      <div>
        <Label htmlFor="goalDescription" className="text-brand-brown">Description (Optional)</Label>
        <Textarea
          id="goalDescription"
          placeholder="Provide more details about your goal and why it's important to you."
          value={goalDescription}
          onChange={(e) => setGoalDescription(e.target.value)}
          rows={4}
          className="bg-white text-brand-brown border-border focus:border-brand-coral"
          disabled={isSubmitting || isGeneratingSuggestion}
        />
      </div>
      <div>
        <Label htmlFor="targetDate" className="text-brand-brown">Target Date (Optional)</Label>
        <Input
          id="targetDate"
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          className="bg-white text-brand-brown border-border focus:border-brand-coral"
          disabled={isSubmitting || isGeneratingSuggestion}
        />
      </div>
      {!initialData?.id && ( // Only show progress for existing goals, or if it's a new goal being edited
        <div>
          <Label htmlFor="progress" className="text-brand-brown flex justify-between items-center">
            Progress: {progressPercentage[0]}%
          </Label>
          <Slider
            id="progress"
            min={0}
            max={100}
            step={1}
            value={progressPercentage}
            onValueChange={setProgressPercentage}
            className="w-full mt-2"
            disabled={isSubmitting || isGeneratingSuggestion}
          />
        </div>
      )}
      <div className="flex gap-2 justify-end">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting || isGeneratingSuggestion}
            className="border-brand-clay text-brand-brown hover:bg-brand-clay/10"
          >
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          disabled={isSubmitting || isGeneratingSuggestion || !goalTitle.trim()}
          className="bg-brand-coral text-white hover:bg-brand-coral/90 transition"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin mr-2 h-4 w-4" /> Saving...
            </>
          ) : (
            "Save Goal"
          )}
        </Button>
      </div>
    </form>
  );
}