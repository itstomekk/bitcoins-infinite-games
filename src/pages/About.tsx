import { useEffect, useState } from "react";
import { MapPin, HelpCircle, Send } from "lucide-react";
import BitcoinIcon from "@/components/BitcoinIcon";
import RoatanMap from "@/components/RoatanMap";
import Accommodation from "@/components/Accommodation";
import FAQ from "@/components/FAQ";
import GamesBanner from "@/components/GamesBanner";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { z } from "zod";
import { supabase } from "@/lib/db";

const emailSchema = z.object({
  email: z.string().trim().email({ message: "Please enter a valid email" }).max(255, { message: "Email too long" })
});

const ArticleEmailForm = () => {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = emailSchema.safeParse({ email });
    if (!result.success) {
      toast({ title: "Invalid email", description: result.error.errors[0].message, variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      const signupId = crypto.randomUUID();
      const { error } = await supabase.from('email_signups').insert({ id: signupId, email: result.data.email, source: 'about-article' });
      if (error) throw error;
      // The new-signup notification email is now sent by the server (functions/api/db/[table].ts).
      toast({ title: "You're in!", description: "We'll send you updates about Bitcoin Games." });
      setEmail("");
    } catch {
      toast({ title: "Something went wrong", description: "Please try again later.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="my-12 p-8 rounded-2xl bg-card border border-border text-center">
      <h3 className="font-display text-xl font-bold text-foreground mb-3">Stay Updated</h3>
      <p className="text-muted-foreground mb-5 text-sm">Get tournament updates, schedules, and participation details.</p>
      <form onSubmit={handleSubmit} className="flex gap-2 max-w-sm mx-auto">
        <Input type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} className="flex-1 bg-card border-border" required />
        <Button type="submit" disabled={isSubmitting} className="bg-emerald-500 hover:bg-emerald-600 text-white px-4">
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );
};

const About = () => {
  useEffect(() => {
    // Hide SEO content after React hydration
    const seoAbout = document.getElementById('seo-content-about');
    if (seoAbout) seoAbout.style.display = 'none';
    
    // Update document title and meta for this page
    document.title = "What Are Bitcoin Games? Inside the Bitcoin Tournament in Próspera";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', 'Bitcoin Games is a multi-disciplinary Bitcoin tournament in Próspera, Roatán. March 4–22, 2026. Poker, chess, racing, sailing, and more. 2.1+ BTC in prizes.');
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', 'https://games.thebitcoindistrict.com/about');
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', 'https://games.thebitcoindistrict.com/about');
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', 'What Are Bitcoin Games? Inside the Bitcoin Tournament in Próspera');
    
    return () => {
      document.title = "Bitcoins @ Infinite Games 2026 — Bitcoin Tournament in Próspera, Roatán";
      if (metaDesc) metaDesc.setAttribute('content', 'Bitcoins @ Infinite Games is an offline Bitcoin tournament series in Próspera, Roatán. March 4–22, 2026. 12 competitions, 2.1+ BTC in prizes. Poker, chess, racing, and more.');
      if (canonical) canonical.setAttribute('href', 'https://games.thebitcoindistrict.com/');
      if (ogUrl) ogUrl.setAttribute('content', 'https://games.thebitcoindistrict.com/');
      if (ogTitle) ogTitle.setAttribute('content', 'Bitcoins @ Infinite Games 2026 — Bitcoin Tournament in Próspera, Roatán');
    };
  }, []);

  return (
    <main className="min-h-screen overflow-x-hidden bg-background">
      {/* Header / Nav */}
      <header className="py-6 px-6 border-b border-border">
        <div className="container mx-auto max-w-4xl flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <BitcoinIcon className="w-6 h-6 text-primary" />
            <span className="font-display text-lg font-bold text-foreground">Bitcoins @ Infinite Games</span>
          </Link>
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            ← Back to Home
          </Link>
        </div>
      </header>

      {/* Blog Post Content */}
      <article className="py-16 px-6">
        <div className="container mx-auto max-w-3xl">
          <div className="mb-10">
            <p className="text-primary font-display text-sm font-semibold uppercase tracking-wider mb-3">Bitcoin Tournament Guide</p>
            <h1 className="font-display text-4xl md:text-5xl font-extrabold text-foreground mb-6 leading-tight">
              What Are Bitcoin Games? Inside the Bitcoin Tournament in Próspera
            </h1>
            <p className="text-muted-foreground text-lg leading-relaxed">
              March 4–22, 2026 · Próspera, Roatán, Honduras
            </p>
          </div>

          <div className="prose prose-invert max-w-none space-y-6 text-muted-foreground text-lg leading-relaxed">
            <p>
              <strong className="text-foreground">Bitcoin Games</strong> — officially called{" "}
              <a href="https://games.thebitcoindistrict.com/" className="text-primary hover:underline">Bitcoins @ Infinite Games</a>{" "}
              — is a multi-disciplinary Bitcoin tournament taking place in{" "}
              <a href="https://prospera.co/" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Próspera</a>{" "}
              on the Caribbean island of Roatán. It brings together competitive play, structured championships, and real-world Bitcoin usage in a single coordinated event.
            </p>

            <p>
              The concept is simple: multiple independent competitions, one shared satoshi-based points system, and an overall leaderboard that determines a general classification winner. Some participants join for chess. Others for poker, racing, physical challenges, or creative contests. All of them contribute to the same tournament structure.
            </p>

            <p>
              Often described informally as a "Bitcoin Olympics," the event combines different disciplines under one scoring framework. The focus is not on discussion panels or theory. It is on participation, structure, and measurable performance.
            </p>

            <p>
              This article explains how the Bitcoin tournament works, what competitions are included, and why{" "}
              <a href="https://prospera.co/" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Próspera</a>{" "}
              is the setting for this format.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              The Structure of the Bitcoin Tournament
            </h2>
            <p>
              Bitcoin Games is built around a cumulative scoring system. Each competition operates independently with its own format and rules. At the same time, every championship awards satoshi points (sats). Participation guarantees a minimum number of points. Higher placements receive more. These points accumulate across the entire event and determine the overall leaderboard.
            </p>
            <p>
              The total prize pool across all competitions is <strong className="text-foreground">2.1+ BTC</strong>. The Bitcoin 960 Chess Championship alone accounts for 2 BTC of that total. Other competitions distribute smaller BTC allocations and structured point awards.
            </p>
            <p>
              The structure rewards consistency across disciplines. A participant who performs steadily in several competitions may outperform someone who wins a single event but does not participate elsewhere.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Bitcoin Poker Championship (March 4–7)
            </h2>
            <p>
              The Bitcoin Poker Championship is a structured Texas Hold'em tournament played in sats. The field is limited, with fixed seats and multiple days of play. Poker fits naturally into a Bitcoin tournament environment. It combines probability, discipline, and risk management — qualities that align well with competitive structures.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Ping Pong Championship (March 9–12)
            </h2>
            <p>
              The Ping Pong Championship is open to all skill levels. It includes elimination brackets and a sat-based handicap structure designed to balance competition across participants. Matches are scored conventionally, but outcomes feed into the shared Bitcoin tournament leaderboard.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Satoshi Speedway (March 9–13)
            </h2>
            <p>
              Satoshi Speedway is a competitive racing format structured around leaderboard times and cup-style eliminations. Performance determines ranking. Ranking determines sat point allocation.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Block Height Run (March 10)
            </h2>
            <p>
              Block Height Run is a timed physical challenge measured against Bitcoin block intervals. Participants run within a defined time window linked to block production. The competition translates a core Bitcoin mechanic — block timing — into a physical format.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Vibe Coding Jam (March 11)
            </h2>
            <p>
              The event opens with a coding session focused on experimentation. Participants are invited to integrate Bitcoin into creative ideas — tools, interfaces, scoring mechanisms, or small applications. The format resembles a compact hack session rather than a formal hackathon.
            </p>

            <ArticleEmailForm />

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Dice Mine (March 13)
            </h2>
            <p>
              Dice Mine is a tabletop speed game inspired by mining logic. Participants compete under time pressure, translating counting and probability into structured performance.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Perfect Circle (March 14)
            </h2>
            <p>
              Held on Pi Day, Perfect Circle is a precision challenge. Participants attempt to draw the most accurate freehand circle. Submissions are judged algorithmically. This competition demonstrates that the Bitcoin tournament format is not limited to conventional sports or digital games.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Chain Duel (March 14–15)
            </h2>
            <p>
              Chain Duel is a structured Snake tournament using elimination brackets. Players compete head-to-head, advancing through rounds based on performance. Placement translates directly into sat points and leaderboard movement.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Rock Paper Scissors Championship (March 14–15)
            </h2>
            <p>
              This championship applies a double-elimination bracket to one of the simplest competitive games. Even minimalistic games can function within a larger Bitcoin tournament framework when scoring and ranking are clearly defined.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Proof of Sail (March 14–15)
            </h2>
            <p>
              Proof of Sail combines workshops and a timed sailing challenge. Participants first learn core skills, then apply them in a competitive format. This discipline expands the event beyond purely digital or tabletop formats.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Open Mic & Mini Conference (March 15)
            </h2>
            <p>
              The Open Mic day introduces a limited speaking format with keynote sessions and participant contributions. While not central to the tournament structure, it allows reflection and discussion within the broader event schedule.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Bitcoin 960 Chess Championship (March 16–22)
            </h2>
            <p>
              The Bitcoin 960 Chess Championship is the largest and most competitive discipline within Bitcoin Games. Using Fischer Random (Chess960), the tournament eliminates memorized opening theory and emphasizes adaptable skill. Randomized starting positions shift focus toward creativity and strategic calculation.
            </p>
            <p>
              The championship carries a <strong className="text-foreground">2 BTC</strong> prize pool and attracts high-level competitors. It runs over multiple days and follows structured tournament rules. Chess has long-standing tournament traditions. Integrating Bitcoin into a championship-level chess format demonstrates how structured competitive systems and Bitcoin-based incentives can coexist without altering the integrity of the game itself.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Where the Tournament Takes Place
            </h2>
            <p>
              Bitcoin Games takes place in{" "}
              <a href="https://prospera.co/" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Próspera</a>{" "}
              on Roatán, Honduras. Próspera operates as a special economic zone with regulatory autonomy and a growing Bitcoin-focused ecosystem. Hosting a Bitcoin tournament inside this environment allows scoring systems, payments, prizes, and merchant interactions to operate within a coherent local framework.
            </p>
            <p>
              The tournament is organized within the broader{" "}
              <a href="https://thebitcoindistrict.com/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Bitcoin District</a>{" "}
              initiative, which focuses on developing Bitcoin-native commerce, events, and entrepreneurship.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              How Prizes and Scoring Work
            </h2>
            <p>
              Across all competitions: participation guarantees a minimum of <strong className="text-foreground">21 sat points</strong>. Higher placements earn progressively more. Points accumulate across disciplines. The overall leaderboard determines the general classification winner. Total prize pool: <strong className="text-foreground">2.1+ BTC</strong>. Bitcoin 960 Chess Championship: <strong className="text-foreground">2 BTC</strong>.
            </p>
            <p>
              Prizes are paid in Bitcoin via Lightning and on-chain transactions. Participants use their own wallets. Wallet onboarding and assistance are available on site.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              A Coordinated Bitcoin Tournament
            </h2>
            <p>
              Bitcoin Games is best understood not as a single competition, but as a structured system. Different disciplines operate independently. The leaderboard connects them. Bitcoin provides the scoring and incentive layer.
            </p>
            <p>
              The result is a coordinated Bitcoin tournament that spans digital, physical, strategic, and creative domains. Participants may specialize or diversify. Spectators may observe individual championships or follow the cumulative ranking. Every action feeds into a measurable system.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-12 mb-4">
              Learn More
            </h2>
            <p>
              Explore the main event page:{" "}
              <a href="https://games.thebitcoindistrict.com/" className="text-primary hover:underline">games.thebitcoindistrict.com</a>
            </p>
            <p>
              The ecosystem behind the tournament:{" "}
              <a href="https://thebitcoindistrict.com/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">thebitcoindistrict.com</a>
            </p>
            <p>
              More about Próspera:{" "}
              <a href="https://prospera.co/" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">prospera.co</a>
            </p>

            <div className="mt-12 p-8 rounded-2xl bg-card border border-border text-center">
              <h3 className="font-display text-xl font-bold text-foreground mb-3">Ready to play?</h3>
              <p className="text-muted-foreground mb-5">
                Sign up on the main page and we'll get you into the games.
              </p>
              <Link
                to="/#take-part"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary/10 border border-primary/30 text-primary font-display font-bold text-sm uppercase tracking-wider hover:bg-primary/20 transition-all"
              >
                Take Part
              </Link>
            </div>
          </div>
        </div>
      </article>

      {/* Shared video background sections - same as main page */}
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
    </main>
  );
};

export default About;