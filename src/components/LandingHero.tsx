const LandingHero = () => (
  <section className="w-full flex flex-col gap-6 items-center justify-center py-24 md:py-32 bg-background relative overflow-hidden">
    <h1 className="text-4xl md:text-6xl font-bold text-center leading-tight tracking-tight mb-2 animate-fade-in text-brand-brown">
      AI Coaching that’s <span className="text-brand-coral">always available.</span><br className="hidden md:block" /> <span className="text-brand-clay">Always remembers.</span> <span className="text-brand-brown">Always for you.</span>
    </h1>
    <p className="text-xl md:text-2xl font-bold text-center mb-6 text-brand-brown max-w-3xl mx-auto">
      Clarity Coach AI offers private AI coaching, on any topic, at any time, starting at just $59/month.
    </p>
    <p className="text-lg md:text-xl text-muted max-w-xl text-center mb-4 mx-auto">
      Your life coach for personal development, emotional support, and mental wellness all in one. Our state-of-the-art AI remembers past conversations and adapts to any topic, so you always feel heard and supported.
    </p>
    <p className="text-lg md:text-xl text-muted max-w-xl text-center mb-6 mx-auto">
      No judgment. No pressure. No calendar. Just private, personalized support when you actually need it.
    </p>
    <div className="flex flex-col md:flex-row gap-6 mt-4">
      <a href="#cta">
        <button className="rounded bg-brand-clay px-8 py-3 font-medium text-lg text-brand-brown shadow-lg hover:bg-brand-rose hover:text-brand-brown transition">
          Gain Clarity Today
        </button>
      </a>
      <a href="#how">
        <button className="rounded border border-brand-clay px-8 py-3 font-medium text-lg text-brand-brown bg-white/50 hover:bg-brand-rose hover:text-brand-brown hover:border-brand-rose transition">
          How It Works
        </button>
      </a>
    </div>
    {/* Decorative calming gradient circles */}
    <div className="absolute -z-10 right-0 top-0 w-[240px] h-[240px] bg-brand-rose opacity-25 rounded-full blur-[100px]" />
    <div className="absolute -z-10 left-0 bottom-0 w-[300px] h-[210px] bg-brand-coral opacity-15 rounded-full blur-[120px]" />
  </section>
);

export default LandingHero;