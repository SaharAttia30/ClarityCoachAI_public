import React from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format, parseISO } from "date-fns";

interface UserGrowthData {
  date: string;
  count: number;
}

export default function UserGrowthChart() {
  const { data, isLoading, error } = useQuery<UserGrowthData[], Error>({
    queryKey: ["userGrowth"],
    queryFn: async () => {
      const { data: users, error } = await supabase
        .from("clarity_users")
        .select("created_at")
        .order("created_at", { ascending: true });

      if (error) throw error;

      const dailyCounts: { [key: string]: number } = {};
      users.forEach(user => {
        const date = format(parseISO(user.created_at), "yyyy-MM-dd");
        dailyCounts[date] = (dailyCounts[date] || 0) + 1;
      });

      // Convert to array and calculate cumulative sum
      const sortedDates = Object.keys(dailyCounts).sort();
      let cumulativeCount = 0;
      return sortedDates.map(date => {
        cumulativeCount += dailyCounts[date];
        return { date, count: cumulativeCount };
      });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-72 bg-brand-clay rounded-lg shadow-md border border-border">
        <Loader2 className="animate-spin text-brand-brown h-6 w-6" />
        <p className="text-muted-foreground ml-2">Loading user growth data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-600 text-center h-72 flex items-center justify-center bg-brand-clay rounded-lg shadow-md border border-border">
        Error loading user growth: {error.message}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="text-muted-foreground text-center h-72 flex items-center justify-center bg-brand-clay rounded-lg shadow-md border border-border">
        No user data available.
      </div>
    );
  }

  return (
    <div className="bg-brand-clay rounded-lg shadow-md border border-border p-4 h-72 flex flex-col">
      <h3 className="font-semibold text-lg mb-2 text-brand-brown text-center">User Growth Over Time</h3>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" tickFormatter={(tick) => format(parseISO(tick), "MMM dd")} />
          <YAxis />
          <Tooltip labelFormatter={(label) => `Date: ${format(parseISO(label), "MMM dd, yyyy")}`} />
          <Line type="monotone" dataKey="count" stroke="#A08D7A" activeDot={{ r: 8 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}