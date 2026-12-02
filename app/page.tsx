import Hero from "./components/landing/Hero";
import HeroContent from "./components/landing/HeroContent";
import LandingHeader from "./components/landing/LandingHeader";

export default function Home() {
  return (
    <div className="relative isolate overflow-x-clip">
      <LandingHeader />
      <main>
        <Hero>
          <HeroContent />
        </Hero>
      </main>
    </div>
  );
}
