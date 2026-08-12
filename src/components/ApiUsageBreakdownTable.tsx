import React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface ApiUsageData {
  service_name: string;
  model_name: string | null;
  total_cost: number;
  total_input_tokens: number;
  total_output_tokens: number;
  total_audio_characters: number;
  total_audio_duration_seconds: number;
}

export default function ApiUsageBreakdownTable() {
  const { data, isLoading, error } = useQuery<ApiUsageData[], Error>({
    queryKey: ["apiUsageBreakdown"],
    queryFn: async () => {
      const { data: logs, error } = await supabase
        .from("api_usage_logs")
        .select("service_name, model_name, estimated_cost, input_tokens, output_tokens, audio_characters, audio_duration_seconds");

      if (error) throw error;

      const aggregated: { [key: string]: ApiUsageData } = {};

      logs.forEach(log => {
        const key = `${log.service_name}-${log.model_name || 'N/A'}`;
        if (!aggregated[key]) {
          aggregated[key] = {
            service_name: log.service_name,
            model_name: log.model_name,
            total_cost: 0,
            total_input_tokens: 0,
            total_output_tokens: 0,
            total_audio_characters: 0,
            total_audio_duration_seconds: 0,
          };
        }
        aggregated[key].total_cost += log.estimated_cost || 0;
        aggregated[key].total_input_tokens += log.input_tokens || 0;
        aggregated[key].total_output_tokens += log.output_tokens || 0;
        aggregated[key].total_audio_characters += log.audio_characters || 0;
        aggregated[key].total_audio_duration_seconds += log.audio_duration_seconds || 0;
      });

      return Object.values(aggregated);
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48 bg-brand-clay rounded-lg shadow-md border border-border">
        <Loader2 className="animate-spin text-brand-brown h-6 w-6" />
        <p className="text-muted-foreground ml-2">Loading API usage data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-600 text-center h-48 flex items-center justify-center bg-brand-clay rounded-lg shadow-md border border-border">
        Error loading API usage: {error.message}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="text-muted-foreground text-center h-48 flex items-center justify-center bg-brand-clay rounded-lg shadow-md border border-border">
        No API usage data available.
      </div>
    );
  }

  return (
    <div className="bg-brand-clay rounded-lg shadow-md border border-border p-4">
      <h3 className="font-semibold text-lg mb-2 text-brand-brown text-center">API Usage Breakdown</h3>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-brand-brown">Service</TableHead>
              <TableHead className="text-brand-brown">Model</TableHead>
              <TableHead className="text-brand-brown">Total Cost</TableHead>
              <TableHead className="text-brand-brown">Input Tokens</TableHead>
              <TableHead className="text-brand-brown">Output Tokens</TableHead>
              <TableHead className="text-brand-brown">Audio Chars</TableHead>
              <TableHead className="text-brand-brown">Audio Duration (s)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row, index) => (
              <TableRow key={index}>
                <TableCell className="text-brand-brown">{row.service_name}</TableCell>
                <TableCell className="text-brand-brown">{row.model_name || "N/A"}</TableCell>
                <TableCell className="text-brand-brown">${row.total_cost.toFixed(6)}</TableCell>
                <TableCell className="text-brand-brown">{row.total_input_tokens}</TableCell>
                <TableCell className="text-brand-brown">{row.total_output_tokens}</TableCell>
                <TableCell className="text-brand-brown">{row.total_audio_characters}</TableCell>
                <TableCell className="text-brand-brown">{row.total_audio_duration_seconds.toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}