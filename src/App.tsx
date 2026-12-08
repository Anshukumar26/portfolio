import Chrome from './components/Chrome';
import Stage from './components/Stage';
import HeroSection, { HeroBack } from './scenes/Hero';
import AboutSection, { AboutBack } from './scenes/About';
import WorkSection, { WorkBack } from './scenes/Work';
import JourneySection, { JourneyBack } from './scenes/Journey';
import SkillsSection, { SkillsBack, SkillsFront } from './scenes/Skills';
import AwardsSection from './scenes/Awards';
import ContactSection, { ContactBack } from './scenes/Contact';

export default function App() {
  return (
    <>
      <Chrome />

      <div className="layer-back">
        <HeroBack />
        <AboutBack />
        <WorkBack />
        <JourneyBack />
        <SkillsBack />
        <ContactBack />
      </div>

      <Stage />

      <div className="layer-front">
        <SkillsFront />
      </div>

      <main>
        <HeroSection />
        <AboutSection />
        <WorkSection />
        <JourneySection />
        <SkillsSection />
        <AwardsSection />
        <ContactSection />
      </main>
    </>
  );
}
