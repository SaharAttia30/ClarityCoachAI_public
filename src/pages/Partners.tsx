
import Navbar from "../components/Navbar";
import PartnerForm from "../components/PartnerForm";

const Partners = () => (
    <div className="min-h-screen bg-background text-muted flex flex-col">
    <Navbar />
  
  <main className="min-h-screen bg-background text-white">
    
    <section className="container py-24">
      <h1 className="text-3xl md:text-5xl font-bold text-center mb-4">Partner & Affiliate Program</h1>
      <p className="text-lg text-muted text-center max-w-2xl mx-auto mb-10">Help spread clarity and well-being! Apply below to join our partner/affiliate program.
        Earn commission by promoting ClarityCoachAI to your community. All applications reviewed within 72 hours.
      </p>
      <PartnerForm />
    </section>
  </main>
  </div>
);

export default Partners;
