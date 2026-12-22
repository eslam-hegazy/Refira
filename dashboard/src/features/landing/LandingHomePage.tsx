import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from './sections/navbar/Navbar';
import { HeroSection } from './sections/hero/HeroSection';
import { SimplePromoSection } from './sections/simple-promo/SimplePromoSection';
import { PainPointsSection } from './sections/pain-points/PainPointsSection';
import { HowItWorksSection } from './sections/how-it-works/HowItWorksSection';
import { RoiCalculatorSection } from './sections/roi-calculator/RoiCalculatorSection';
import { SpecialtiesSection } from './sections/specialties/SpecialtiesSection';
import { FeaturedOffersSection } from './sections/featured-offers/FeaturedOffersSection';
import { ContactTicketSection } from './sections/contact-ticket/ContactTicketSection';
import { FaqSection } from './sections/faq/FaqSection';
import { FooterSection } from './sections/footer/FooterSection';
import { LegalModal } from './components/common/LegalModal';
import type { LegalDocType } from './content/legalContent';
import type { LeadType } from './services/api/leadsApi';

export function LandingHomePage() {
  const navigate = useNavigate();
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocType | null>(null);

  const goToRegister = (type: LeadType) => {
    navigate(`/register?role=${type}`);
  };

  const handlePickSpecialty = (_specialtyValue: string) => {
    navigate('/register?role=DOCTOR');
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar />
      <main className="flex-1">
        <HeroSection onSelectLeadType={goToRegister} />
        <SimplePromoSection onSelectLeadType={goToRegister} />
        <PainPointsSection />
        <HowItWorksSection />
        <RoiCalculatorSection onSelectLeadType={goToRegister} />
        <SpecialtiesSection onPickSpecialty={handlePickSpecialty} />
        <FeaturedOffersSection />
        <ContactTicketSection />
        <FaqSection />
      </main>
      <FooterSection onOpenLegal={setActiveLegalDoc} />
      <LegalModal activeDoc={activeLegalDoc} onChangeDoc={setActiveLegalDoc} />
    </div>
  );
}
