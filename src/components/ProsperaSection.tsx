import { Button } from "./ui/button";
import { ExternalLink, Bitcoin, Gamepad2, Users, Zap, Spade, Car, Dice5, Hand, Code, Mountain, Circle, Sailboat, Mic } from "lucide-react";
import BitcoinIcon from "./BitcoinIcon";
import { SnakeIcon, PingPongIcon, ChessKnightIcon } from "./icons";

const ProsperaSection = () => {
  return (
    <section className="relative py-24 px-6 bg-[hsl(35_90%_55%)] overflow-hidden">
      {/* Floating decorative icons */}
      <div className="absolute top-10 left-10 animate-float-fast opacity-20 z-0" style={{ animationDelay: '0.2s' }}>
        <BitcoinIcon className="w-16 h-16 text-background" />
      </div>
      <div className="absolute bottom-20 right-16 animate-float-fast opacity-15 z-0" style={{ animationDelay: '0.8s' }}>
        <BitcoinIcon className="w-20 h-20 text-background" />
      </div>
      <div className="absolute top-1/4 right-10 animate-float-fast opacity-15 z-0" style={{ animationDelay: '1.2s' }}>
        <Spade className="w-12 h-12 text-background" />
      </div>
      <div className="absolute bottom-1/3 left-20 animate-float-fast opacity-15 z-0" style={{ animationDelay: '0.5s' }}>
        <SnakeIcon className="w-14 h-14 text-background" />
      </div>
      <div className="absolute top-16 right-1/3 animate-float-fast opacity-15 z-0" style={{ animationDelay: '1.6s' }}>
        <PingPongIcon className="w-10 h-10 text-background" />
      </div>
      <div className="absolute bottom-16 left-1/3 animate-float-fast opacity-15 z-0" style={{ animationDelay: '1s' }}>
        <Car className="w-12 h-12 text-background" />
      </div>
      <div className="absolute top-1/2 left-8 animate-float-fast opacity-10 z-0" style={{ animationDelay: '1.4s' }}>
        <Dice5 className="w-14 h-14 text-background" />
      </div>
      <div className="absolute top-1/3 left-1/4 animate-float-fast opacity-10 z-0" style={{ animationDelay: '0.7s' }}>
        <Hand className="w-10 h-10 text-background" />
      </div>
      <div className="absolute bottom-1/4 right-1/4 animate-float-fast opacity-10 z-0" style={{ animationDelay: '1.8s' }}>
        <Code className="w-10 h-10 text-background" />
      </div>
      <div className="absolute top-20 left-1/2 animate-float-fast opacity-10 z-0" style={{ animationDelay: '2s' }}>
        <Mountain className="w-12 h-12 text-background" />
      </div>
      <div className="absolute bottom-10 right-10 animate-float-fast opacity-10 z-0" style={{ animationDelay: '2.2s' }}>
        <Sailboat className="w-12 h-12 text-background" />
      </div>
      <div className="absolute top-[60%] right-[8%] animate-float-fast opacity-10 z-0" style={{ animationDelay: '0.3s' }}>
        <Circle className="w-8 h-8 text-background" />
      </div>
      <div className="absolute bottom-[40%] left-[5%] animate-float-fast opacity-10 z-0" style={{ animationDelay: '1.1s' }}>
        <ChessKnightIcon className="w-14 h-14 text-background" />
      </div>
      <div className="absolute top-[45%] right-[20%] animate-float-fast opacity-10 z-0" style={{ animationDelay: '1.9s' }}>
        <Mic className="w-10 h-10 text-background" />
      </div>

      <div className="relative z-10 container mx-auto max-w-4xl">
        {/* Content - focused on Bitcoin District */}
        <div className="bg-card/95 backdrop-blur-sm rounded-2xl p-8 border border-border shadow-sm mb-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-lg bg-[hsl(35_90%_55%/0.15)] flex items-center justify-center">
              <Bitcoin className="w-6 h-6 text-[hsl(35_90%_55%)]" />
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">Bitcoin District</h2>
          </div>
          
          <p className="text-muted-foreground leading-relaxed text-lg mb-6">
            Bitcoin District is an ecosystem within Próspera, a private economic zone on Roatán with its own legal framework. 
            We're focused on Bitcoin-native culture, payments, events, and businesses.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="flex items-center gap-3 p-4 bg-background/50 rounded-lg">
              <Gamepad2 className="w-5 h-5 text-primary" />
              <span className="text-foreground font-medium">Gaming Events</span>
            </div>
            <div className="flex items-center gap-3 p-4 bg-background/50 rounded-lg">
              <Users className="w-5 h-5 text-primary" />
              <span className="text-foreground font-medium">Builder Community</span>
            </div>
            <div className="flex items-center gap-3 p-4 bg-background/50 rounded-lg">
              <Zap className="w-5 h-5 text-primary" />
              <span className="text-foreground font-medium">Company Incorporation</span>
            </div>
          </div>
          
          <p className="text-muted-foreground leading-relaxed">
            Whether you're a builder, event organizer, or looking to participate long-term, 
            Bitcoin District is your entry point to the Bitcoin-native economy on Roatán.
          </p>
        </div>
        
        {/* CTA */}
        <div className="flex justify-center">
          <Button variant="glass" size="lg" asChild>
            <a 
              href="https://cal.com/bitcoindistrict/partnerships" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2"
            >
              Let's hop on a call
              <ExternalLink className="w-4 h-4" />
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default ProsperaSection;
