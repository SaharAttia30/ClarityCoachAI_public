import React from "react";
import { Sparkles, HeartHandshake, Brain, Star, Briefcase, Puzzle, RefreshCw } from "lucide-react";

const niches = [
  {
    icon: Sparkles,
    heading: "Personal Growth & Self-Esteem",
    items: ["Confidence Coaching", "Overcoming Imposter Syndrome", "Self-Acceptance", "Goal Setting", "Productivity Coaching", "Mindfulness Practice", "Visualization & Manifestation", "Motivation Reset", "Self-Love & Inner Child Work", "Gratitude Coaching"]
  },
  {
    icon: HeartHandshake,
    heading: "Relationships & Intimacy",
    items: ["Dating Support", "Marriage Counseling Alternatives", "Conflict Resolution", "Emotional Intelligence in Relationships", "Codependency Support", "Navigating Breakups", "Polyamory & Open Relationship Coaching", "Parenting Support", "LGBTQ+ Relationship Coaching", "Family Boundaries"]
  },
  {
    icon: Brain,
    heading: "Mental Clarity & Emotional Balance",
    items: ["Anxiety Management", "Stress & Burnout Recovery", "Emotional Regulation", "Managing Overthinking", "Reframing Negative Thoughts", "Grounding Techniques", "Coping with Loneliness", "Panic Support", "Anger Management"]
  },
  {
    icon: Star,
    heading: "Spirituality & Purpose",
    items: ["Spiritual Coaching", "Shadow Work", "Connecting to Intuition", "Tarot/Oracle Integration", "Energy Work & Chakras", "Mind-Body Healing", "Finding Purpose", "Grief Coaching", "Existential Crisis Support"]
  },
  {
    icon: Briefcase,
    heading: "Career, Business & Money Mindset",
    items: ["Leadership Coaching", "Career Clarity", "Imposter Syndrome at Work", "Money Blocks & Abundance Mindset", "Entrepreneurship Support", "Burnout Recovery", "Public Speaking", "Productivity Hacks", "Freelance Life Coaching"]
  },
  {
    icon: Puzzle,
    heading: "Neurodivergent & Trauma-Informed Coaching",
    items: ["ADHD Coaching", "Autism Support", "Executive Functioning Coaching", "Sensory Overload Strategies", "Inner Critic Work", "C-PTSD Support", "Trauma-Informed Care", "Nervous System Regulation"]
  },
  {
    icon: RefreshCw,
    heading: "Motivation & Life Reinvention",
    items: ["Major Life Transitions", "Divorce & Reinvention", "Empty Nest Coaching", "Retirement Purpose", "Identity Exploration", "Body Image Coaching", "Addiction Recovery Coaching", "Health Habits & Accountability"]
  }
];

const TopicsGrid = () => (
  <section id="topics" className="container py-16 md:py-20">
    <h2 className="text-3xl md:text-4xl font-bold mb-8 text-center text-brand-brown">
      Coaching Niches We Support
    </h2>
    <div className="rounded-xl bg-brand-sand border border-border shadow-md px-6 py-8 max-w-5xl mx-auto space-y-5">
      <h3 className="font-semibold text-center text-brand-brown mb-2 text-xl">Niche Support Includes (no category selection required)</h3>
      <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-8">
        {niches.map(niche => (
          <div key={niche.heading}>
            <h4 className="mb-2 text-lg font-semibold text-brand-brown flex items-center gap-2">
              <niche.icon className="w-5 h-5 text-brand-coral" />
              {niche.heading}
            </h4>
            <ul className="space-y-1">
              {niche.items.map(item => <li key={item} className="text-muted text-sm ml-4">{item}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="text-center mt-5 text-muted text-sm">
        …and dozens more — all accessible through one flexible, intuitive AI interface.
      </div>
    </div>
  </section>
);

export default TopicsGrid;