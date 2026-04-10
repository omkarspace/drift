import { Header } from "@/components/landing/header";
import { Hero } from "@/components/landing/hero";
import { LogoCloud } from "@/components/landing/logo-cloud";
import { Features } from "@/components/landing/features";
import { Stats } from "@/components/landing/stats";
import { LiveCode } from "@/components/landing/live-code";
import { Integrations } from "@/components/landing/integrations";
import { Testimonials } from "@/components/landing/testimonials";
import { Pricing } from "@/components/landing/pricing";
import { CTA } from "@/components/landing/cta";
import { Footer } from "@/components/landing/footer";
import { KonamiEasterEgg } from "@/components/landing/konami-easter-egg";

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <KonamiEasterEgg />
      <Header />
      <main>
        <Hero />
        <LogoCloud />
        <Features />
        <Stats />
        <LiveCode />
        <Integrations />
        <Testimonials />
        <Pricing />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
