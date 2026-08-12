import * as React from "react";

const faqs = [
  {
    q: "Is this therapy?",
    a: "No, ClarityCoachAI is a coaching tool offering supportive guidance, not a substitute for professional therapy.",
  },
  {
    q: "Are my conversations private?",
    a: "Absolutely. All your sessions are confidential and securely stored.",
  },
  {
    q: "Can I change my AI's voice or tone later?",
    a: "Yes! You can adjust your coach’s voice or style in your dashboard settings anytime.",
  },
  {
    q: "What happens if I use up all my hours?",
    a: "You’ll receive a notification and can upgrade, or wait for your plan to renew next month.",
  },
  {
    q: "Is there a free trial?",
    a: "Stay tuned! We plan to offer trial sessions in the near future.",
  },
  {
    q: "How do I cancel?",
    a: "You can cancel anytime from your dashboard — no questions asked.",
  },
];

const FaqAccordion = () => {
  const [openIndex, setOpenIndex] = React.useState<number | null>(null);

  return (
    <section id="faqs" className="container py-16 md:py-24">
      <h2 className="text-3xl md:text-4xl font-bold mb-8 text-center text-brand-brown">FAQs</h2>
      <div className="max-w-2xl mx-auto">
        {faqs.map((faq, idx) => (
          <div
            key={faq.q}
            className="mb-4 rounded-lg bg-brand-brown border border-border px-4 py-3 shadow animate-fade-in"
          >
            <button
              className="w-full text-left flex justify-between items-center font-semibold text-lg md:text-xl focus:outline-none focus:text-white text-white"
              onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
              aria-expanded={openIndex === idx}
              aria-controls={`faq-${idx}`}
            >
              <span>{faq.q}</span>
              <span className="ml-4 text-white">
                {openIndex === idx ? "−" : "+"}
              </span>
            </button>
            <div
              id={`faq-${idx}`}
              className={`overflow-hidden transition-all ${
                openIndex === idx ? "max-h-96 mt-2" : "max-h-0"
              }`}
            >
              {openIndex === idx && (
                <div className="text-white/90 text-base md:text-lg mt-1 animate-fade-in">
                  {faq.a}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default FaqAccordion;