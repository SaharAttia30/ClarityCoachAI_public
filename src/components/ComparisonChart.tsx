import React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Check } from "lucide-react";

const comparisonData = [
  { feature: "Available 24/7", clarity: true, therapy: false, apps: true },
  { feature: "Real Voice Coaching", clarity: true, therapy: true, apps: false },
  { feature: "Remembers Your Story", clarity: true, therapy: true, apps: false },
  { feature: "Personalized Tone + Voice", clarity: true, therapy: false, apps: false },
  { feature: "Optional Dedicated Private Line", clarity: true, therapy: false, apps: false },
  { feature: "One Flat Monthly Rate", clarity: true, therapy: false, apps: true },
  { feature: "No Scheduling Required", clarity: true, therapy: false, apps: true },
  { feature: "Emotionally Adaptive AI Coach", clarity: true, therapy: false, apps: false },
];

export default function ComparisonChart() {
  return (
    <div className="mt-16 md:mt-24 max-w-4xl mx-auto">
      <h3 className="text-2xl md:text-3xl font-bold mb-8 text-center text-brand-brown">
        ClarityCoachAI vs. The Rest
      </h3>
      <div className="rounded-xl border border-border shadow-lg overflow-hidden">
        <Table>
          <TableHeader className="bg-brand-brown text-white">
            <TableRow className="border-b border-border">
              <TableHead className="text-white text-lg font-semibold py-4 px-6">FEATURES</TableHead>
              <TableHead className="text-white text-lg font-semibold py-4 px-6 text-center">CLARITY COACH AI</TableHead>
              <TableHead className="text-white text-lg font-semibold py-4 px-6 text-center">TRADITIONAL THERAPY</TableHead>
              <TableHead className="text-white text-lg font-semibold py-4 px-6 text-center">APPS AND CHATBOTS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="bg-white">
            {comparisonData.map((row, index) => (
              <TableRow key={row.feature} className={`border-b border-border ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                <TableCell className="font-medium text-brand-brown py-3 px-6">{row.feature}</TableCell>
                <TableCell className="text-center">
                  {row.clarity && <Check className="h-5 w-5 text-brand-brown mx-auto" />}
                </TableCell>
                <TableCell className="text-center">
                  {row.therapy && <Check className="h-5 w-5 text-brand-brown mx-auto" />}
                </TableCell>
                <TableCell className="text-center">
                  {row.apps && <Check className="h-5 w-5 text-brand-brown mx-auto" />}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}