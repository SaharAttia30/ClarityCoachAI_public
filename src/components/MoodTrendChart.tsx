import React from "react";
import { ResponsiveContainer, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, Line } from "recharts";

interface MoodChartSession {
  id: string;
  type: string;
  date: string;
  moodBefore: number;
  moodAfter: number;
}

interface MoodTrendChartProps {
  data: MoodChartSession[];
}

export default function MoodTrendChart({ data }: MoodTrendChartProps) {
  return (
    <div className="mb-8">
      <div className="font-semibold mb-2 text-brand-brown">Personal Progress (Before → After)</div>
      <div className="rounded-lg bg-brand-clay px-0 py-4 shadow border min-h-[185px]">
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" /> {/* Lighter grid lines */}
            <XAxis
              dataKey="date"
              type="category"
              allowDuplicatedCategory={false}
              tick={{ fontSize: 11, fill: '#5A4B49' }} // Text color for labels
              padding={{ left: 12, right: 12 }}
            />
            <YAxis domain={[1, 10]} tick={{ fill: '#5A4B49' }} /> {/* Text color for labels */}
            <Tooltip
              formatter={(value: any, name: any) => [`${value}`, name === "moodBefore" ? "Before" : "After"]}
              contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#D2AAA9', borderRadius: '8px' }} // Tooltip styling
              labelStyle={{ color: '#5A4B49' }}
              itemStyle={{ color: '#5A4B49' }}
            />
            
            {/* Vertical connecting lines (dumbbells) for each session */}
            {data.map(s => (
              <Line
                key={`line-${s.id}`}
                dot={false}
                stroke="#D2AAA9" // brand-clay for the connecting line
                strokeWidth={2}
                data={[
                  { date: s.date, mood: s.moodBefore },
                  { date: s.date, mood: s.moodAfter }
                ]}
                dataKey="mood"
                type="linear"
                legendType="none"
                isAnimationActive={false}
                connectNulls={false} // Ensure lines don't connect across sessions
              />
            ))}

            {/* Dots for 'Mood Before' */}
            <Line
              dataKey="moodBefore"
              stroke="none" // No line connecting these dots
              dot={{ r: 5, fill: '#A08D7A', stroke: '#A08D7A', strokeWidth: 1 }} // brand-coral for before dots
              activeDot={{ r: 6, stroke: '#A08D7A', strokeWidth: 2, fill: '#FFFFFF' }} // Active dot styling
              isAnimationActive={false}
              name="Mood Before"
            />

            {/* Dots for 'Mood After' */}
            <Line
              dataKey="moodAfter"
              stroke="none" // No line connecting these dots
              dot={{ r: 5, fill: '#5A4B49', stroke: '#5A4B49', strokeWidth: 1 }} // brand-brown for after dots
              activeDot={{ r: 6, stroke: '#5A4B49', strokeWidth: 2, fill: '#FFFFFF' }} // Active dot styling
              isAnimationActive={false}
              name="Mood After"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="text-muted-foreground text-xs mt-2">
        Track how your mood changes (before and after each session) over time.
      </div>
    </div>
  );
}