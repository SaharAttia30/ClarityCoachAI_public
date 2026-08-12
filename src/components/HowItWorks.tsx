import React from "react";

const STEPS = [
  {
    title: "Sign Up & Set Preferences",
    desc: "Create your account, select your AI coach style and tone.",
  },
  {
    title: "Choose a Subscription",
    desc: "Pick the plan that matches your journey — upgrade or downgrade any time.",
  },
  {
    title: "Start Your First AI Session",
    desc: "Begin a chat, voice, or video session. Track your mood and progress as you go.",
  },
];

const HowItWorks = () => (
  <section id="how" className="container py-20 md:py-28">
    <h2 className="text-3xl md:text-4xl font-bold mb-12 text-center text-brand-brown">
      How It Works
    </h2>
    <div className="flex flex-col md:flex-row md:justify-center md:items-start gap-8 md:gap-0 max-w-4xl mx-auto animate-fade-in">
      {STEPS.map((step, i) => (
        <React.Fragment key={step.title}>
          <div className="flex flex-col items-center text-center flex-1 px-4">
            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-brand-rose text-brand-brown font-bold text-2xl mb-4 shadow-lg">
              {i + 1}
            </div>
            <div className="text-xl font-semibold mb-2 text-brand-brown">{step.title}</div>
            <div className="text-md text-muted text-center">{step.desc}</div>
          </div>
          {i < STEPS.length - 1 && (
            <div className="hidden md:flex items-center h-12">
              <div className="w-24 h-1 bg-gradient-to-r from-brand-coral via-brand-rose to-brand-coral opacity-80 rounded-full" />
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
    <div className="text-center mt-10 italic text-muted text-lg animate-fade-in">
      Your journey is private, secure, and always at your pace.
    </div>
  </section>
);

export default HowItWorks;