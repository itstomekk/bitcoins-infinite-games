import { Helmet } from "react-helmet-async";
import Hero from "@/components/Hero";
import PrizesBanner from "@/components/PrizesBanner";
import Events from "@/components/Events";
import PartnerLogos from "@/components/PartnerLogos";
import RoatanMap from "@/components/RoatanMap";
import Accommodation from "@/components/Accommodation";
import FAQ from "@/components/FAQ";
import GamesBanner from "@/components/GamesBanner";
import VideoBackground from "@/components/VideoBackground";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <main className="min-h-screen overflow-x-hidden">
      <Helmet>
        <title>Bitcoins @ Infinite Games 2026 — Bitcoin Tournament in Próspera, Roatán</title>
        <meta name="description" content="Bitcoins @ Infinite Games is an offline Bitcoin tournament series in Próspera, Roatán. March 4–22, 2026. 12 competitions, 2.1+ BTC in prizes. Poker, chess, racing, and more." />
        <link rel="canonical" href="https://games.thebitcoindistrict.com/" />
      </Helmet>
      <VideoBackground />
      <Hero />
      <PrizesBanner />
      <Events />
      <PartnerLogos />
      
      {/* Shared video background for Roatán + Accommodation + FAQ */}
      <section className="relative">
        <div className="absolute inset-0 overflow-hidden -z-10">
          <div className="absolute inset-0 bg-background/80 z-10" />
          <iframe
            src="https://www.youtube.com/embed/wyXOWG_VoNo?autoplay=1&mute=1&loop=1&playlist=wyXOWG_VoNo&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1"
            title="Prospera Background"
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300vw] h-[300vh] min-w-[300vw] min-h-[300vh] pointer-events-none"
            allow="autoplay; encrypted-media"
            allowFullScreen
          />
        </div>
        <RoatanMap />
        <Accommodation />
        <FAQ />
      </section>
      <GamesBanner />
      <Footer />
    </main>
  );
};

export default Index;
