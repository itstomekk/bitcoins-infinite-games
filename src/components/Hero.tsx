import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import BitcoinIcon from "./BitcoinIcon";
import { Palmtree, ChevronDown, Gamepad2, Trophy, Dice5, Target, Swords, Spade, Car, Hand, Code, Mountain, Circle, Sailboat, Send } from "lucide-react";
import { SnakeIcon, PingPongIcon, ChessKnightIcon } from "./icons";
import { toast } from "@/hooks/use-toast";
import { z } from "zod";
import { supabase } from "@/lib/db";
import HeroLeaderboard from "./HeroLeaderboard";

const emailSchema = z.object({
  email: z.string().trim().email({ message: "Please enter a valid email" }).max(255, { message: "Email too long" })
});

const HERO_SUBMITTED_KEY = "bg_hero_email_submitted";

const Hero = () => {
  const [searchParams] = useSearchParams();
  const showMiniLeaderboard = searchParams.has("preview");
  const [heroEmail, setHeroEmail] = useState("");
  const [heroSubmitting, setHeroSubmitting] = useState(false);
  const [alreadySubmitted, setAlreadySubmitted] = useState(() => sessionStorage.getItem(HERO_SUBMITTED_KEY) === "1");

  const handleHeroEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (alreadySubmitted) {
      toast({ title: "Already signed up", description: "You've already submitted your email this session.", variant: "destructive" });
      return;
    }
    const result = emailSchema.safeParse({ email: heroEmail });
    if (!result.success) {
      toast({ title: "Invalid email", description: result.error.errors[0].message, variant: "destructive" });
      return;
    }
    setHeroSubmitting(true);
    try {
      const signupId = crypto.randomUUID();
      const { error } = await supabase.from('email_signups').insert({ id: signupId, email: result.data.email, source: 'hero-form' });
      if (error) throw error;
      // The new-signup notification email is now sent by the server (functions/api/db/[table].ts).
      toast({ title: "You're in!", description: "We'll be in touch with game details soon." });
      setHeroEmail("");
      sessionStorage.setItem(HERO_SUBMITTED_KEY, "1");
      setAlreadySubmitted(true);
    } catch {
      toast({ title: "Something went wrong", description: "Please try again later.", variant: "destructive" });
    } finally {
      setHeroSubmitting(false);
    }
  };

  const scrollToCountdown = () => {
    const element = document.getElementById('countdown');
    if (element) {
      const targetPosition = element.getBoundingClientRect().top + window.pageYOffset;
      const startPosition = window.pageYOffset;
      const distance = targetPosition - startPosition;
      const duration = 2000;
      let start: number | null = null;

      const easeInOutCubic = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      const animateScroll = (currentTime: number) => {
        if (start === null) start = currentTime;
        const timeElapsed = currentTime - start;
        const progress = Math.min(timeElapsed / duration, 1);
        const easeProgress = easeInOutCubic(progress);
        
        window.scrollTo(0, startPosition + distance * easeProgress);
        
        if (timeElapsed < duration) {
          requestAnimationFrame(animateScroll);
        }
      };

      requestAnimationFrame(animateScroll);
    }
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden accent-zone-top pt-6">
      {/* Floating decorative elements */}
      <div className="absolute top-20 left-10 animate-float-fast opacity-30 z-10">
        <BitcoinIcon className="w-16 h-16 text-primary" />
      </div>
      <div className="absolute bottom-40 right-20 animate-float-fast opacity-25 z-10" style={{ animationDelay: '0.8s' }}>
        <BitcoinIcon className="w-24 h-24 text-primary" />
      </div>
      <div className="absolute top-1/4 right-16 animate-float-fast opacity-20 z-10" style={{ animationDelay: '1.2s' }}>
        <Palmtree className="w-16 h-16 text-secondary" />
      </div>
      <div className="absolute bottom-1/3 left-16 animate-float-fast opacity-20 z-10" style={{ animationDelay: '1.6s' }}>
        <Gamepad2 className="w-12 h-12 text-tropical-coral" />
      </div>
      <div className="absolute top-1/3 left-1/4 animate-float-fast opacity-20 z-10" style={{ animationDelay: '0.4s' }}>
        <Trophy className="w-14 h-14 text-primary" />
      </div>
      <div className="absolute top-32 right-1/4 animate-float-fast opacity-25 z-10" style={{ animationDelay: '1s' }}>
        <Dice5 className="w-12 h-12 text-secondary" />
      </div>
      <div className="absolute bottom-1/4 left-1/3 animate-float-fast opacity-20 z-10" style={{ animationDelay: '1.4s' }}>
        <Target className="w-10 h-10 text-primary" />
      </div>
      <div className="absolute bottom-20 right-1/3 animate-float-fast opacity-20 z-10" style={{ animationDelay: '1.8s' }}>
        <Swords className="w-14 h-14 text-tropical-coral" />
      </div>
      <div className="absolute top-1/2 right-10 animate-float-fast opacity-15 z-10" style={{ animationDelay: '2s' }}>
        <BitcoinIcon className="w-20 h-20 text-primary" />
      </div>
      {/* Game-specific icons */}
      <div className="absolute top-16 right-[15%] animate-float-fast opacity-20 z-10" style={{ animationDelay: '0.6s' }}>
        <Spade className="w-12 h-12 text-[#fdb327]" />
      </div>
      <div className="absolute bottom-[15%] left-[20%] animate-float-fast opacity-20 z-10" style={{ animationDelay: '1.1s' }}>
        <SnakeIcon className="w-14 h-14 text-[#fb4857]" />
      </div>
      <div className="absolute top-[40%] left-[8%] animate-float-fast opacity-20 z-10" style={{ animationDelay: '0.3s' }}>
        <PingPongIcon className="w-12 h-12 text-[#e84393]" />
      </div>
      <div className="absolute top-[15%] left-[40%] animate-float-fast opacity-15 z-10" style={{ animationDelay: '1.5s' }}>
        <Car className="w-12 h-12 text-[#df2bcb]" />
      </div>
      <div className="absolute bottom-[25%] right-[15%] animate-float-fast opacity-20 z-10" style={{ animationDelay: '0.9s' }}>
        <Hand className="w-11 h-11 text-[#3db88c]" />
      </div>
      <div className="absolute bottom-[40%] right-[25%] animate-float-fast opacity-15 z-10" style={{ animationDelay: '1.7s' }}>
        <ChessKnightIcon className="w-14 h-14 text-[#25878c]" />
      </div>
      {/* New contest icons */}
      <div className="absolute top-[60%] left-[45%] animate-float-fast opacity-15 z-10" style={{ animationDelay: '2.2s' }}>
        <Code className="w-10 h-10 text-[#fdb327]" />
      </div>
      <div className="absolute top-[10%] right-[35%] animate-float-fast opacity-15 z-10" style={{ animationDelay: '0.5s' }}>
        <Mountain className="w-12 h-12 text-[#fb4857]" />
      </div>
      <div className="absolute bottom-[35%] left-[10%] animate-float-fast opacity-15 z-10" style={{ animationDelay: '1.9s' }}>
        <Circle className="w-10 h-10 text-[#66b574]" />
      </div>
      <div className="absolute top-[70%] right-[8%] animate-float-fast opacity-15 z-10" style={{ animationDelay: '2.4s' }}>
        <Sailboat className="w-12 h-12 text-[#25a5a5]" />
      </div>
      
      {showMiniLeaderboard && <HeroLeaderboard />}
      
      {/* Date badge - top */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
        <div className="inline-flex items-center gap-2 px-3 py-1 animate-fade-in">
          <Palmtree className="w-3 h-3 text-muted-foreground/50" />
          <span className="text-xs text-muted-foreground/50 tracking-wide">Prospera, Roatán • March 4–22, 2026</span>
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-6 text-center">
        <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-extrabold mb-6 leading-tight">
          <span className="text-foreground">BITCOINS @</span>
          <br />
          <span className="text-gradient-blue glow-text">INFINITE GAMES</span>
        </h1>
        
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed font-body">
          Bitcoin integrated in <a href="https://www.infinita.city/games/landing" target="_blank" rel="noopener noreferrer" className="text-[hsl(200_80%_55%)] hover:text-[hsl(200_80%_55%/0.8)] underline underline-offset-2 transition-colors">Infinite Games</a> championships, technically and culturally. Learn Bitcoin, use Bitcoin, win fun and prizes — join or watch anytime.
        </p>

        {/* Email + Let's play on same row */}
        <div className="flex flex-col sm:flex-row gap-2 max-w-lg mx-auto items-center justify-center">
          <form onSubmit={handleHeroEmail} className="flex gap-2 flex-1 w-full sm:w-auto">
            <Input
              type="email"
              placeholder="Interested? Drop your email"
              value={heroEmail}
              onChange={(e) => setHeroEmail(e.target.value)}
              className="flex-1 bg-card/50 border-border backdrop-blur-sm"
              required
            />
            <Button type="submit" disabled={heroSubmitting} className="bg-emerald-500 hover:bg-emerald-600 text-white px-4">
              <Send className="w-4 h-4" />
            </Button>
          </form>
          
          <button
            onClick={scrollToCountdown}
            className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-primary/10 border border-primary/30 shadow-sm hover:bg-primary/20 hover:border-primary/50 transition-all duration-300 cursor-pointer group shrink-0"
          >
            <span className="text-primary font-display font-bold text-sm uppercase tracking-wider group-hover:tracking-widest transition-all">Let's play</span>
            <ChevronDown className="w-4 h-4 text-primary animate-bounce" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default Hero;
