import { ChevronDown, HelpCircle } from "lucide-react";
import { Link } from "react-router-dom";

const faqItems = [
  {
    q: "What is Bitcoins @ Infinite Games?",
    a: "Bitcoins @ Infinite Games is a multi-disciplinary tournament series taking place in Próspera, Roatán — a Caribbean island — from March 4–22, 2026. It is an offline Bitcoin tournament built around competition, experimentation, and real-world Bitcoin usage.\n\nThe event brings together multiple championships across strategic, physical, digital, and creative disciplines. Each competition awards satoshi points (sats). Participation guarantees a minimum number of points, while higher placements earn progressively more. Points accumulate across all contests and determine the overall leaderboard and general classification winner.\n\nThe total prize pool across all competitions is 2.1+ BTC, with the Bitcoin 960 Chess Championship awarding 2 BTC. A final ceremony and leaderboard awards take place before the Chess Championship begins.\n\nThe format combines competitive structure with open participation. You can compete in one discipline or several. The event is designed to demonstrate how Bitcoin can function as a coordination and incentive system in a live environment — not as theory, but in practice.",
    aboutLink: true
  },
  {
    q: "How does the scoring and leaderboard system work?",
    a: "Each championship operates independently with its own rules and format, but all contribute to a shared point system.\n\n• Participation guarantees a minimum of 21 sat points.\n• Top placements earn more points.\n• Points accumulate across competitions.\n• The overall leaderboard determines the general classification winner.\n\nThis means that consistent participation across multiple disciplines may be more advantageous than winning a single contest. The structure rewards both performance and engagement."
  },
  {
    q: "What competitions are included?",
    a: "The event includes 12 championships: Vibe Coding Jam (Mar 4), Bitcoin Poker Championship (Mar 4–7), Block Height Run (Mar 8), Ping Pong Championship (Mar 9–12), Satoshi Speedway (Mar 9–13), Dice Mine (Mar 13), Perfect Circle on Pi Day (Mar 14), Chain Duel (Mar 14–15), Rock Paper Scissors (Mar 14–15), Proof of Sail (Mar 14–15), Open Mic & Mini Conference (Mar 15), and Bitcoin 960 Chess Championship (Mar 16–22). Each competition contributes to the cumulative leaderboard."
  },
  {
    q: "Do I need to be professional at any game?",
    a: "No. The level across competitions is intentionally accessible. The format encourages healthy competition while remaining open to participants of varying skill levels. Some events will naturally attract experienced players, particularly Chess and Poker, but all disciplines are structured to allow broad participation."
  },
  {
    q: "Do I need to understand Bitcoin to participate?",
    a: "No prior Bitcoin knowledge is required. Wallet setup, Lightning payments, and self-custody basics are available on site at the Bitcoin Center. The event is designed to teach Bitcoin usage through experience. Participants learn by interacting with wallets, sat-based scoring, and real-world payment flows."
  },
  {
    q: "How are prizes paid?",
    a: "Prizes are paid in Bitcoin via Lightning and on-chain transactions. Participants use their own wallets. Self-custodial wallets such as Phoenix (Lightning) and BlueWallet (on-chain) are recommended. A wallet help desk will be available throughout the event to assist newcomers with setup and basic education."
  },
  {
    q: "Is there an entry fee?",
    a: "Most competitions are open without mandatory entry fees unless specified individually within a specific championship. Pre-registration may grant additional sat points. Participants are free to join individual contests or engage across multiple disciplines."
  },
  {
    q: "Where is the event held and why Próspera?",
    a: "The event takes place in Próspera on Roatán, Honduras — a special economic zone with regulatory autonomy and an emerging Bitcoin-focused ecosystem. Próspera provides an environment where Bitcoin usage can be integrated into local commerce, scoring systems, events, and community coordination. The event is organized within the broader Bitcoin District initiative, which focuses on developing a Bitcoin-native economy through merchant adoption, workshops, events, and entrepreneurship."
  },
  {
    q: "Is this a Bitcoin conference?",
    a: "No. The event is competition-driven. While there is a mini conference and open mic day on March 15, the core structure centers on participation, gameplay, and tournament performance rather than panel discussions."
  },
  {
    q: "Can I participate casually or just watch?",
    a: "Yes. Participants may compete seriously, join casually, or spectate. Most competitions are designed to be open and observable. The structure encourages engagement at different levels — from competitive play to informal participation."
  },
  {
    q: "Who should I contact for additional questions?",
    a: "For further information — including practical questions not covered here — contact: hello@thebitcoinindustry.com"
  },
];

const FAQ = () => {
  return (
    <div id="faq" className="py-16 px-6">
      <div className="container mx-auto max-w-5xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <HelpCircle className="w-6 h-6 text-[hsl(353_96%_64%)]" />
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground">
              Frequently Asked Questions
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {faqItems.map((item, i) => (
            <details key={i} className="group border border-border rounded-lg bg-card/60 backdrop-blur-sm self-start">
              <summary className="cursor-pointer px-5 py-4 font-display font-semibold text-foreground hover:text-primary transition-colors list-none flex items-center justify-between">
                {item.q}
                <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform group-open:rotate-180 shrink-0 ml-2" />
              </summary>
              <div className="px-5 pb-4 text-muted-foreground text-sm leading-relaxed whitespace-pre-line">
                {item.a}
                {'aboutLink' in item && item.aboutLink && (
                  <span className="block mt-2">
                    <Link to="/about" className="text-[hsl(200_80%_55%)] hover:underline font-medium">
                      Read the full article about the tournament →
                    </Link>
                  </span>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FAQ;
