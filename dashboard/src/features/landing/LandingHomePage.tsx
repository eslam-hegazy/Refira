import { useState } from 'react';
import { Navbar } from './sections/navbar/Navbar';
import { HeroSection } from './sections/hero/HeroSection';
import { SimplePromoSection } from './sections/simple-promo/SimplePromoSection';
import { PainPointsSection } from './sections/pain-points/PainPointsSection';
import { HowItWorksSection } from './sections/how-it-works/HowItWorksSection';
import { RoiCalculatorSection } from './sections/roi-calculator/RoiCalculatorSection';
import { SpecialtiesSection } from './sections/specialties/SpecialtiesSection';
import { FeaturedOffersSection } from './sections/featured-offers/FeaturedOffersSection';
import { LeadFormSection } from './sections/lead-form/LeadFormSection';
import { FaqSection } from './sections/faq/FaqSection';
import { FooterSection } from './sections/footer/FooterSection';
import { LegalModal } from './components/common/LegalModal';
import type { LegalDocType } from './content/legalContent';
import type { LeadType } from './services/api/leadsApi';

export function LandingHomePage() {
  const [activeTab, setActiveTab] = useState<LeadType>('DOCTOR');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('');
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocType | null>(null);

  const scrollToForm = (type: LeadType) => {
    setActiveTab(type);
    document.getElementById('early-access')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePickSpecialty = (specialtyValue: string) => {
    setSelectedSpecialty(specialtyValue);
    scrollToForm('DOCTOR');
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar onSelectLeadType={scrollToForm} />
      <main className="flex-1">
        <HeroSection onSelectLeadType={scrollToForm} />
        <SimplePromoSection onSelectLeadType={scrollToForm} />
        <PainPointsSection />
        <HowItWorksSection />
        <RoiCalculatorSection onSelectLeadType={scrollToForm} />
        <SpecialtiesSection onPickSpecialty={handlePickSpecialty} />
        <FeaturedOffersSection />
        <LeadFormSection
          activeTab={activeTab}
          onTabChange={setActiveTab}
          preselectedSpecialty={selectedSpecialty}
          onOpenLegal={setActiveLegalDoc}
        />
        <FaqSection />
      </main>
      <FooterSection onOpenLegal={setActiveLegalDoc} />
      <LegalModal activeDoc={activeLegalDoc} onChangeDoc={setActiveLegalDoc} />
    </div>
  );
}
