import { ExternalLink, Send, ChevronDown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Input } from "./ui/input";
import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { toast } from "@/hooks/use-toast";
import { z } from "zod";
import { supabase } from "@/lib/db";
import { useIsMobile } from "@/hooks/use-mobile";
import Leaderboard from "./Leaderboard";
import EventDetailDialog from "./EventDetailDialog";
import { games, accentColors } from "@/data/games";
import GameIcon from "./GameIcon";

// Email validation schema
const emailSchema = z.object({
  email: z.string()
    .trim()
    .email({ message: "Please enter a valid email" })
    .max(255, { message: "Email too long" })
});

// Use centralized data
const events = games.filter(g => g.slug !== "dicemine");

// Countdown component with milliseconds
const Countdown = () => {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, milliseconds: 0 });
  
  useEffect(() => {
    // March 18, 4:00 PM Honduras time (CST, UTC-6)
    const targetDate = new Date('2026-03-18T22:00:00Z');
    
    const calculateTimeLeft = () => {
      const now = new Date();
      const difference = targetDate.getTime() - now.getTime();
      
      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
          milliseconds: difference % 1000,
        });
      }
    };
    
    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 50);
    
    return () => clearInterval(timer);
  }, []);
  
  return (
    <div className="flex items-center gap-4 text-foreground">
      <div className="text-center">
        <div className="text-2xl md:text-3xl font-bold font-display">{timeLeft.days}</div>
        <div className="text-xs text-muted-foreground uppercase">Days</div>
      </div>
      <span className="text-xl text-muted-foreground">:</span>
      <div className="text-center">
        <div className="text-2xl md:text-3xl font-bold font-display">{timeLeft.hours}</div>
        <div className="text-xs text-muted-foreground uppercase">Hours</div>
      </div>
      <span className="text-xl text-muted-foreground">:</span>
      <div className="text-center">
        <div className="text-2xl md:text-3xl font-bold font-display">{timeLeft.minutes}</div>
        <div className="text-xs text-muted-foreground uppercase">Min</div>
      </div>
      <span className="text-xl text-muted-foreground">:</span>
      <div className="text-center">
        <div className="text-2xl md:text-3xl font-bold font-display">{timeLeft.seconds}</div>
        <div className="text-xs text-muted-foreground uppercase">Sec</div>
      </div>
      <span className="text-xl text-muted-foreground/50">.</span>
      <div className="text-center opacity-50">
        <div className="text-lg md:text-xl font-bold font-display w-12">{String(timeLeft.milliseconds).padStart(3, '0')}</div>
        <div className="text-[10px] text-muted-foreground uppercase">Ms</div>
      </div>
    </div>
  );
};

// Calendar-style Card Component - hover on desktop, click opens dialog
const CalendarCard = ({ event, index }: { event: typeof events[0]; index: number }) => {
    const isLeft = index % 2 === 0;
  const accentColor = accentColors[index] || accentColors[0];
  const [isFlipped, setIsFlipped] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const isMobile = useIsMobile();
  const iconElement = <GameIcon name={event.iconName} />;

  const handleCardClick = () => {
    if (isMobile) {
      setIsFlipped(!isFlipped);
    } else {
      setDialogOpen(true);
    }
  };
  
  return (
    <>
      <div id={event.slug} className={`relative flex items-center ${isLeft ? 'md:justify-end' : 'md:justify-start'} justify-center`}>
        {/* Timeline dot with accent color */}
        <div 
          className="absolute left-1/2 -translate-x-1/2 w-5 h-5 rounded-full border-4 border-background z-10 hidden md:block" 
          style={{ backgroundColor: accentColor }}
        />
        
        {/* Container for card + date badge */}
        <div className={`flex items-center gap-4 w-full md:w-auto ${isLeft ? 'md:flex-row-reverse md:mr-[calc(50%+2rem)]' : 'md:flex-row md:ml-[calc(50%+2rem)]'}`}>
          {/* Desktop date badge */}
          <div className={`hidden md:flex items-center absolute ${isLeft ? 'left-[calc(50%+2rem)]' : 'right-[calc(50%+2rem)]'}`}>
            <div 
              className="px-4 py-2 backdrop-blur-sm rounded-lg text-base font-bold whitespace-nowrap border"
              style={{ 
                backgroundColor: `${accentColor}20`,
                borderColor: `${accentColor}40`,
                color: accentColor
              }}
            >
              {event.month} {event.day}
            </div>
          </div>
          
          {/* Card */}
          <div 
            className="[perspective:1000px] w-full md:w-[440px] cursor-pointer select-none"
            onClick={handleCardClick}
            onMouseEnter={() => !isMobile && setIsFlipped(true)}
            onMouseLeave={() => !isMobile && setIsFlipped(false)}
          >
            <div 
              className="relative w-full min-h-[240px] md:min-h-[220px] transition-all duration-500 [transform-style:preserve-3d]"
              style={{ transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
            >
              {/* Front Side */}
              <div className="absolute inset-0 [backface-visibility:hidden]">
                <div className={`h-full rounded-xl overflow-hidden border shadow-sm p-4 md:p-6 relative ${
                  event.slug === 'openmic' 
                    ? 'bg-gradient-to-br from-[#fdb327] via-[#f0a020] to-[#d4941a] border-[#fdb327]/50' 
                    : 'bg-card border-border'
                }`}>
                  {/* Mobile date badge */}
                  <div className="mb-3 text-center md:hidden">
                    <span
                      className="inline-block px-4 py-1.5 rounded-full text-sm font-bold"
                      style={{ 
                        backgroundColor: `${accentColor}15`,
                        color: accentColor
                      }}
                    >
                      {event.month} {event.day}
                    </span>
                  </div>
                  <div className={`flex items-center gap-3 md:gap-5 ${isLeft ? 'md:flex-row' : 'md:flex-row-reverse'} flex-col md:flex-row`}>
                    <div 
                      className="w-16 h-16 md:w-20 md:h-20 rounded-xl flex items-center justify-center shrink-0"
                      style={{ 
                        background: `linear-gradient(135deg, ${accentColor}20, ${accentColor}08)`,
                        color: accentColor
                      }}
                    >
                      {iconElement}
                    </div>
                    <div className={`flex-1 ${isLeft ? 'md:text-left' : 'md:text-right'} text-center md:text-left`}>
                      <h3 className={`font-display text-lg md:text-xl font-bold mb-1 md:mb-2 ${event.slug === 'openmic' ? 'text-gray-900' : 'text-foreground'}`}>
                        {event.title}
                      </h3>
                      <p className={`text-xs md:text-base leading-relaxed ${event.slug === 'openmic' ? 'text-gray-800' : 'text-muted-foreground'}`}>{event.description}</p>
                    </div>
                  </div>
                  {isMobile ? (
                    <div className="absolute bottom-2 right-4 text-xs text-muted-foreground/50">
                      tap to flip
                    </div>
                  ) : (
                    <div className="absolute bottom-2 right-4 text-xs text-muted-foreground/50">
                      click for details
                    </div>
                  )}
                </div>
              </div>
              
              {/* Back Side */}
              <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <div 
                  className="h-full rounded-xl p-4 md:p-6 border shadow-lg flex flex-col items-center text-center"
                  style={{ 
                    background: `linear-gradient(135deg, ${accentColor}15, ${accentColor}05)`,
                    borderColor: `${accentColor}40`
                  }}
                >
                  <h4 className="font-display text-lg md:text-xl font-bold text-foreground mb-2 md:mb-3 leading-tight">{event.title}</h4>
                  <div className="space-y-2 text-sm md:text-base flex-1 w-full">
                    {event.details.type && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Type:</span>
                        <span className="text-foreground font-medium text-right">{event.details.type}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Format:</span>
                      <span className="text-foreground font-medium text-right">{event.details.format}</span>
                    </div>
                    {event.details.prizes && (event.slug === "chess" || event.slug === "poker") && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Prizes:</span>
                        <span className="font-semibold text-right" style={{ color: accentColor }}>{event.details.prizes}</span>
                      </div>
                    )}
                    {event.details.players && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Players:</span>
                        <span className="text-foreground font-medium text-right">{event.details.players}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-center gap-1 mt-3">
                    {event.link?.startsWith('/') ? (
                      <a
                        href={event.link}
                        className="inline-flex items-center justify-center gap-1.5 text-base font-medium transition-colors hover:opacity-80"
                        style={{ color: accentColor }}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          window.location.href = event.link!;
                        }}
                      >
                        View leaderboard →
                      </a>
                    ) : event.fullDetails ? (
                      <button
                        className="inline-flex items-center justify-center gap-1.5 text-base font-medium transition-colors hover:opacity-80"
                        style={{ color: accentColor }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDialogOpen(true);
                        }}
                      >
                        Click for details →
                      </button>
                    ) : null}
                    <button
                      className="inline-flex items-center justify-center gap-1.5 text-sm font-medium transition-colors hover:opacity-80 text-muted-foreground hover:text-foreground"
                      onClick={(e) => {
                        e.stopPropagation();
                        const el = document.getElementById('take-part');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }}
                    >
                      Leave email to sign up ↓
                    </button>
                  </div>
                  {isMobile && (
                    <div className="mt-2 text-xs text-muted-foreground/50">
                      tap to flip back
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detail Dialog */}
      <EventDetailDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={event.title}
        month={event.month}
        day={event.day}
        description={event.description}
        icon={iconElement}
        accentColor={accentColor}
        fullDetails={event.fullDetails}
        link={event.link}
        practiceLink={event.practiceLink}
        backLink={event.backLink}
      />
    </>
  );
};

const TAKEPART_SUBMITTED_KEY = "bg_takepart_email_submitted";

const TakePartForm = () => {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alreadySubmitted, setAlreadySubmitted] = useState(() => sessionStorage.getItem(TAKEPART_SUBMITTED_KEY) === "1");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (alreadySubmitted) {
      toast({
        title: "Already signed up",
        description: "You've already submitted your email this session.",
        variant: "destructive",
      });
      return;
    }

    const result = emailSchema.safeParse({ email });
    if (!result.success) {
      toast({
        title: "Invalid email",
        description: result.error.errors[0].message,
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase
        .from('email_signups')
        .insert({ email: result.data.email });

      if (error) throw error;

      toast({
        title: "You're in!",
        description: "We'll be in touch with game details soon.",
      });
      setEmail("");
      sessionStorage.setItem(TAKEPART_SUBMITTED_KEY, "1");
      setAlreadySubmitted(true);
    } catch (error) {
      console.error("Error submitting email:", error);
      toast({
        title: "Something went wrong",
        description: "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 w-full max-w-sm">
      <Input
        type="email"
        placeholder="your@email.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="flex-1 bg-card border-border"
        required
      />
      <Button 
        type="submit" 
        disabled={isSubmitting || alreadySubmitted}
        className="bg-emerald-500 hover:bg-emerald-600 text-white px-4"
      >
        <Send className="w-4 h-4" />
      </Button>
    </form>
  );
};

// Bouncing arrow component
const BouncingArrow = () => {
  const [bounce, setBounce] = useState(false);
  
  useEffect(() => {
    const interval = setInterval(() => {
      setBounce(true);
      setTimeout(() => setBounce(false), 300);
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  return (
    <ChevronDown 
      className={`w-8 h-8 text-[hsl(353_96%_64%)] transition-transform duration-300 ${bounce ? '-translate-y-2' : ''}`} 
    />
  );
};

const Events = () => {
  return (
    <section id="events" className="relative py-24 px-6 bg-background accent-zone-mid">
      <div className="relative z-10 container mx-auto max-w-5xl">
        {/* Section header */}
        <div className="text-center mb-16">
          <h2 className="font-display text-3xl md:text-5xl font-bold text-foreground mb-2">
            <span className="text-gradient-teal">SATIFY GAMERS</span>
          </h2>
          <div className="font-display text-xl font-bold mb-2 space-y-0 leading-tight">
            <p style={{ color: "#fdb327" }}>🎁 2.5 BTC pool + prizes</p>
            <p style={{ color: "#fb8c27" }}>12 championships</p>
            <p style={{ color: "#fb4857" }}>compete in any</p>
            <p style={{ color: "#df2bcb" }}>collect satpoints</p>
            <p style={{ color: "#8b2ffd" }}>win the Championslist</p>
          </div>
        </div>
        
        {/* Vertical Timeline - ONLY covers events + countdown + arrow */}
        <div className="relative">
          {/* Central timeline line - ends at the bouncing arrow */}
          <div className="absolute left-1/2 top-0 w-0.5 bg-gradient-to-b from-[hsl(42_98%_57%)] via-[hsl(353_96%_64%)] to-[hsl(310_74%_52%)] -translate-x-1/2 hidden md:block" style={{ height: 'calc(100% - 0px)' }} />
          
          {/* All event cards */}
          <div className="flex flex-col gap-14">
            {events.map((event, index) => (
              <CalendarCard key={event.title} event={event} index={index} />
            ))}
          </div>
          
          {/* Arrow - end of timeline */}
          <div id="timeline-arrow" className="flex justify-center mt-8">
            <BouncingArrow />
          </div>
        </div>
        
        {/* Countdown - before Take Part */}
        <div id="countdown" className="flex flex-col items-center mt-10 gap-2">
          <p className="text-muted-foreground text-xs uppercase tracking-wider font-semibold">Countdown to FINAL BLOCK</p>
          <Countdown />
        </div>
        
        {/* Take Part - Featured CTA */}
        <div id="take-part" className="flex flex-col items-center mt-10 gap-4">
          <div className="w-full max-w-2xl rounded-2xl bg-gradient-to-br from-primary/20 via-secondary/15 to-accent/20 border-2 border-primary/30 p-10 md:p-14 flex flex-col items-center gap-5 shadow-lg shadow-primary/10">
            <h3 className="font-display text-2xl md:text-3xl font-bold text-foreground tracking-wide">TAKE PART</h3>
            <p className="text-muted-foreground text-base text-center max-w-md leading-relaxed">
              Win individual tournaments and their prizes; collect satpoints and compete for 21,000,000 sat in the Leaderboard.
            </p>
            <TakePartForm />
            <p className="text-muted-foreground text-sm text-center max-w-md">
              Drop your email to sign up, and we'll take care of your game.
            </p>
          </div>
          <a
            href="https://t.me/+JCe8KvCwL78yNjBk"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full max-w-2xl rounded-2xl border-2 border-[#229ED9]/30 bg-[#229ED9]/10 hover:bg-[#229ED9]/20 transition-colors p-5 flex items-center justify-center gap-3 group"
          >
            <Send className="w-5 h-5 text-[#229ED9]" />
            <span className="font-display text-lg font-bold text-foreground group-hover:text-[#229ED9] transition-colors">Join Players' Telegram Chat</span>
          </a>
        </div>

        {/* Info boxes between TAKE PART and CHAMPIONSLIST */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
          <div className="rounded-xl border border-border bg-card/60 backdrop-blur-sm p-6 text-center">
            <div className="text-2xl mb-2">⚡</div>
            <h4 className="font-display text-base font-bold text-foreground mb-2">Satpoints</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Every game awards satpoints for participation and placement (21–100 per game). Points from all games are summed into the Championslist — the overall ranking of Bitcoin Games.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card/60 backdrop-blur-sm p-6 text-center">
            <div className="text-2xl mb-2">🏆</div>
            <h4 className="font-display text-base font-bold text-foreground mb-2">Championslist & Prizes</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              The top players on the Championslist win bitcoin in reward — 0.21 BTC in total! Every game also awards hardware prizes (usually top 3) or bitcoins — in case of poker and chess.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card/60 backdrop-blur-sm p-6 text-center">
            <div className="text-2xl mb-2">📬</div>
            <h4 className="font-display text-base font-bold text-foreground mb-2">Updates & Sign-ups</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Leave your e-mail to sign up for the Bitcoin Games and receive an invite to the{" "}
              <a href="https://t.me/+JCe8KvCwL78yNjBk" target="_blank" rel="noopener noreferrer" className="text-[#229ED9] hover:underline font-medium">Telegram group</a>
              {" "}— where rules, updates and chat are shared.
            </p>
          </div>
        </div>

        {/* Leaderboard - OUTSIDE timeline */}
        <Leaderboard />
      </div>
    </section>
  );
};

export default Events;
