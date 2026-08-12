import React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format, parseISO } from "date-fns";

interface SessionDurationData {
  date: string;
  averageDuration: number;
}

export default function AverageSessionDurationChart() {
  const { data, isLoading, error } = useQuery<SessionDurationData[], Error>({
    queryKey: ["averageSessionDuration"],
    queryFn: async () => {
      const { data: sessions, error } = await supabase
        .from("coaching_sessions")
        .select("started_at, duration_minutes")
        .not("duration_minutes", "is", null) // Only include sessions with a duration
        .order("started_at", { ascending: true });

      if (error) throw error;

      const dailyDurations: { [key: string]: { total: number; count: number } } = {};
      sessions.forEach(session => {
        const date = format(parseISO(session.started_at), "yyyy-MM-dd");
        if (!dailyDurations[date]) {
          dailyDurations[date] = { total: 0, count: 0 };
        }
        dailyDurations[date].total += session.duration_minutes || 0;
        dailyDurations[date].count += 1;
      });

      return Object.keys(dailyDurations).sort().map(date => ({
        date,
        averageDuration: dailyDurations[date].count > 0 ? dailyDurations[date].total / dailyDurations[date].count : 0,
      }));
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-72 bg-brand-clay rounded-lg shadow-md border border-border">
        <Loader2 className="animate-spin text-brand-brown h-6 w-6" />
        <p className="text-muted-foreground ml-2">Loading average session duration...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-600 text-center h-72 flex items-center justify-center bg-brand-clay rounded-lg shadow-md border border-border">
        Error loading session duration: {error.message}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="text-muted-foreground text-center h-72 flex items-center justify-center bg-brand-clay rounded-lg shadow-md border border-border">
        No session duration data available.
      </div>
    );
  }

  return (
    <div className="bg-brand-clay rounded-lg shadow-md border border-border p-4 h-72 flex flex-col">
      <h3 className="font-semibold text-lg mb-2 text-brand-brown text-center">Average Session Duration (Minutes)</h3>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" tickFormatter={(tick) => format(parseISO(tick), "MMM dd")} />
          <YAxis />
          <Tooltip formatter={(value: number) => `${value.toFixed(1)} min`} />
          <Bar dataKey="averageDuration" fill="#A08D7A" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}