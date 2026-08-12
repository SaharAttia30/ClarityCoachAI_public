import React from "react";

const testimonials = [
  {
    name: "Daniel R.",
    location: "New York City, USA",
    quote: "This changed everything. I don't need to schedule support or explain myself twice — I just call and my coach is already caught up.",
    image: "https://sdmntprnorthcentralus.oaiusercontent.com/files/00000000-c5f8-622f-b182-a827838e1c58/raw?se=2025-06-30T09%3A55%3A31Z&sp=r&sv=2024-08-04&sr=b&scid=f590cbb7-3b43-565f-9be4-2801866a16ab&skoid=9ccea605-1409-4478-82eb-9c83b25dc1b0&sktid=a48cca56-e6da-484e-a814-9c849652bcb3&skt=2025-06-30T08%3A51%3A13Z&ske=2025-07-01T08%3A51%3A13Z&sks=b&skv=2024-08-04&sig=onUbfpo%2BN87/Zj0OP52NbeIoVzeUOHtTHcJE%3D",
  },
  {
    name: "Rebecca S.",
    location: "Seattle, USA",
    quote: "I've made more progress in 3 weeks with ClarityCoachAI than in 3 years of weekly therapy. It's like having a therapist in my back pocket.",
    image: "https://sdmntprwestus3.oaiusercontent.com/files/00000000-348c-61fd-9f83-8e3cc101f4b1/raw?se=2025-06-30T10%3A03%3A26Z&sp=r&sv=2024-08-04&sr=b&scid=015d1cf2-ca82-5d6e-bdc7-943b43310771&skoid=9ccea605-1409-4478-82eb-9c83b25dc1b0&sktid=a48cca56-e6da-484e-a814-9c849652bcb3&skt=2025-06-30T07%3A21%3A49Z&ske=2025-07-01T07%3A21%3A49Z&sks=b&skv=2024-08-04&sig=UfHm%2BDYb%2B3gilYM5joffxK6vhFM7KynhWNqJQc5gFwE%3D",
  },
  {
    name: "Jenna C.",
    location: "San Antonio, USA",
    quote: "ClarityCoachAI has been instrumental in my business development. It helps me strategize, stay focused, and overcome entrepreneurial challenges.", // Changed review
    image: "https://sdmntprwestus2.oaiusercontent.com/files/00000000-d3e8-61f8-8789-90c315e81752/raw?se=2025-06-30T09%3A58%3A04Z&sp=r&sv=2024-08-04&sr=b&scid=16f7f3f7-786b-5f51-8366-facbfe7c663c&skoid=9ccea605-1409-4478-82eb-9c83b25dc1b0&sktid=a48cca56-e6da-484e-a814-9c849652bcb3&skt=2025-06-29T12%3A19%3A02Z&ske=2025-06-30T12%3A19%3A02Z&sks=b&skv=2024-08-04&sig=ElxfXB3Icuo%2Buby3dR9r2OeN8qfB6FLpDLQ2fKlitBQ%3D", // Changed image
  },
  {
    name: "Jonathan A.",
    location: "Austin, USA",
    quote: "For professional development, ClarityCoachAI is unmatched. It helps me refine my leadership skills and navigate career decisions with confidence.", // Changed review
    image: "https://images.unsplash.com/photo-1542909168-82c3e7fdca5c?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    name: "Sarah K.",
    location: "Los Angeles, USA",
    quote: "I picked a coach that was motivational and fast-paced. It matches me exactly. It's the most tailored support I've ever had.",
    image: "https://sdmntprsouthcentralus.oaiusercontent.com/files/00000000-2f34-61f7-aee2-07be0330ba9c/raw?se=2025-06-30T09%3A59%3A18Z&sp=r&sv=2024-08-04&sr=b&scid=62c10c25-5eca-5669-870c-9ed44572f605&skoid=9ccea605-1409-4478-82eb-9c83b25dc1b0&sktid=a48cca56-e6da-484e-a814-9c849652bcb3&skt=2025-06-29T19%3A10%3A35Z&ske=2025-06-30T19%3A10%3A35Z&sks=b&skv=2024-08-04&sig=yMjh%2Bz2E%2BGYQKOcCjnw4IEsLQUlce/qdkH5r8EJK2xE%3D",
  },
  {
    name: "Michael T.",
    location: "London, UK",
    quote: "As someone who travels a lot, having access to my coach anytime, anywhere, has been invaluable. Truly a game-changer for my mental well-being.",
    image: "https://images.unsplash.com/photo-1564564321837-a57b7070ac4f?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
];

export default function CustomerReviews() {
  return (
    <section id="reviews" className="container py-20 md:py-28 bg-background">
      <h2 className="text-3xl md:text-4xl font-bold mb-12 text-center text-brand-brown">
        What Our Users Say
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
        {testimonials.map((testimonial, index) => (
          <div
            key={index}
            className="bg-brand-clay rounded-xl shadow-lg border border-border p-6 flex flex-col md:flex-row items-center md:items-start gap-6 animate-fade-in"
          >
            <img
              src={testimonial.image}
              alt={testimonial.name}
              className="w-24 h-24 md:w-32 md:h-32 rounded-full object-cover flex-shrink-0 shadow-md"
            />
            <div className="text-center md:text-left">
              <p className="text-sm text-brand-brown mb-1">{testimonial.location}</p>
              <h3 className="text-xl font-semibold text-brand-brown mb-2">
                {testimonial.name}
              </h3>
              <p className="text-brand-brown italic leading-relaxed">
                "{testimonial.quote}"
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}