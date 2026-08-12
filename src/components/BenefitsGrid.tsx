import { Users, Bell, Lock, Video, Clock, Sparkles, Target, Phone, MessageSquare } from "lucide-react"; // Added Sparkles, Target, Phone, MessageSquare
import ComparisonChart from "./ComparisonChart"; // Import the new component

const benefits = [
  { icon: <Clock className="w-7 h-7 text-brand-brown" />, title: "24/7 Access", desc: "Unrestricted coaching anytime, anywhere." },
  { icon: <Users className="w-7 h-7 text-brand-brown" />, title: "Empathic AI", desc: "Genuine, supportive, and thoughtful guidance." },
  { icon: <Lock className="w-7 h-7 text-brand-brown" />, title: "Private & Secure", desc: "Your sessions are fully confidential." },
  { icon: <Sparkles className="w-7 h-7 text-brand-brown" />, title: "AI Insights & Journaling", desc: "Get AI-analyzed summaries of your sessions and journal entries." },
  { icon: <Target className="w-7 h-7 text-brand-brown" />, title: "Personalized Goal Tracker", desc: "Set, track, and achieve your personal growth goals." },
  { icon: <MessageSquare className="w-7 h-7 text-brand-brown" />, title: "Chat & Voice Coaching", desc: "Choose your preferred mode—chat or voice coaching." },
  { icon: <Video className="w-7 h-7 text-brand-brown" />, title: "Video Coaching", desc: "Coming Soon!" }, // New card for Video Coaching
  { icon: <Phone className="w-7 h-7 text-brand-brown" />, title: "Optional Dedicated Line", desc: "Get a private phone number for direct voice coaching." },
  { icon: <Bell className="w-7 h-7 text-brand-brown" />, title: "Gentle Reminders", desc: "Stay mindful of your growth—at your pace." },
];

const BenefitsGrid = () => (
  <section id="benefits" className="container py-20 md:py-24 relative">
    <h2 className="text-3xl md:text-4xl font-extrabold mb-10 text-center text-brand-brown">Why ClarityCoachAI?</h2>
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-12 max-w-5xl mx-auto animate-fade-in"> {/* Adjusted grid columns for more items */}
      {benefits.map((b) => (
        <div key={b.title} className="rounded-xl bg-brand-clay p-7 shadow-md flex flex-col items-center text-center border border-border h-full hover:scale-105 transition-transform">
          <div className="mb-4">{b.icon}</div>
          <div className="font-semibold text-xl mb-2 text-brand-brown">{b.title}</div>
          <div className="text-muted">{b.desc}</div>
        </div>
      ))}
    </div>
    {/* Add the new ComparisonChart component here */}
    <ComparisonChart />
  </section>
);

export default BenefitsGrid;