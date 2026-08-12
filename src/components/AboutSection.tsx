import React from "react";

const AboutSection = () => (
  <section id="about" className="container py-16 md:py-20">
    <h2 className="text-3xl md:text-4xl font-bold mb-6 text-center text-brand-brown animate-fade-in">
      Our Story & Who We Support
    </h2>
    <div className="max-w-3xl mx-auto text-base md:text-lg mb-10 text-brand-brown/90 space-y-6 animate-fade-in">
      <p>
        <strong>ClarityCoachAI was created to solve a real problem:</strong> people often need support right now—not weeks from now, and not on someone else’s schedule. But traditional therapy isn’t always accessible, affordable, or aligned with everyone’s lifestyle. We saw that gap—and we built the tool we wished every client had.
      </p>
      <p>
        Developed by a team of seasoned therapists, certified coaches, and trauma specialists—each with over 15 years of experience—ClarityCoachAI blends behavioral science with emotionally intelligent AI. Together with expert developers, we trained our system to not just respond, but to listen, remember, and grow with each user.
      </p>
      <p>
        The result? Instant, judgment-free coaching that adapts to your pace, tone, and emotional needs—whether you need a calming voice at 2 AM, a reflection exercise, or daily motivation to stay on track.
      </p>
    </div>

    <div className="max-w-3xl mx-auto mt-10 text-base md:text-lg text-brand-brown/90 animate-fade-in">
      <p>
        <strong>Built for privacy, safety, and real-world support,</strong> ClarityCoachAI offers guidance across 100+ coaching niches—without forcing you to choose a label or fit in a box. It’s not therapy. It’s not crisis care. It’s your personal space to reflect, reset, and move forward—anytime you need it.
      </p>
    </div>
  </section>
);

export default AboutSection;