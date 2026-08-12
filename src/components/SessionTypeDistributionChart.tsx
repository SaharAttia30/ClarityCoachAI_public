import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface SessionTypeData {
  name: string;
  value: number;
}

const COLORS = ["#A08D7A", "#D2AAA9", "#E7B7B4"]; // brand-coral, brand-clay, brand-rose

export default function SessionTypeDistributionChart() {
  const { data, isLoading, error } = useQuery<SessionTypeData[], Error>({
    queryKey: ["sessionTypeDistribution"],
    queryFn: async () => {
      const { data: sessions, error } = await supabase
        .from("coaching_sessions")
        .select("session_type");

      if (error) throw error;

      const counts: { [key: string]: number } = {};
      sessions.forEach(session => {
        const type = session.session_type || "unknown";
        counts[type] = (counts[type] || 0) + 1;
      });

      return Object.keys(counts).map(type => ({
        name: type.charAt(0).toUpperCase() + type.slice(1) + " Sessions",
        value: counts[type],
      }));
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48 bg-brand-clay rounded-lg shadow-md border border-border">
        <Loader2 className="animate-spin text-brand-brown h-6 w-6" />
        <p className="text-muted-foreground ml-2">Loading session types...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-600 text-center h-48 flex items-center justify-center bg-brand-clay rounded-lg shadow-md border border-border">
        Error loading session types: {error.message}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="text-muted-foreground text-center h-48 flex items-center justify-center bg-brand-clay rounded-lg shadow-md border border-border">
        No session data available.
      </div>
    );
  }

  return (
    <div className="bg-brand-clay rounded-lg shadow-md border border-border p-4 h-72 flex flex-col">
      <h3 className="font-semibold text-lg mb-2 text-brand-brown text-center">Session Type Distribution</h3>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}