import React, { Suspense } from "react";
import Navbar from "../components/Navbar";
import LandingHero from "../components/LandingHero";

// Lazy load other components
const AboutSection = React.lazy(() => import("../components/AboutSection"));
const BenefitsGrid = React.lazy(() => import("../components/BenefitsGrid"));
const PricingPlans = React.lazy(() => import("../components/PricingPlans"));
const HowItWorks = React.lazy(() => import("../components/HowItWorks"));
const TopicsGrid = React.lazy(() => import("../components/TopicsGrid"));
const CustomerReviews = React.lazy(() => import("../components/CustomerReviews"));
const FaqAccordion = React.lazy(() => import("../components/FaqAccordion"));
const MainCTA = React.lazy(() => import("../components/MainCTA"));

const Index = () => {
  return (
    <div className="min-h-screen bg-background text-muted flex flex-col">
      <Navbar />
      <main>
        <LandingHero />
        <Suspense fallback={<div className="text-center py-20 text-muted-foreground">Loading content...</div>}>
          <AboutSection />
          <BenefitsGrid />
          <PricingPlans />
          <HowItWorks />
          <TopicsGrid />
          <CustomerReviews />
          <FaqAccordion />
          <MainCTA />
        </Suspense>
      </main>
      <footer className="w-full py-7 text-center mt-auto bg-surface text-muted text-sm opacity-80">
        &copy; {new Date().getFullYear()} ClarityCoachAI. All rights reserved.
      </footer>
    </div>
  );
};

export default Index;