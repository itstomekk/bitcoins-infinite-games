import { Spade, Car, Dice5, Hand, Code, Mountain, Circle, Sailboat, Mic } from "lucide-react";
import { SnakeIcon, PingPongIcon, ChessKnightIcon } from "@/components/icons";
import BitcoinIcon from "@/components/BitcoinIcon";
import bitcoinDistrictLogo from "@/assets/bitcoin-district-logo.png";
import gamesBanner from "@/assets/games-banner.png";

const events = [
  { title: "Bitcoin Poker", date: "Mar 4–7", icon: <Spade className="w-5 h-5" />, color: "#fdb327", description: "Four days of Texas Hold'em played in sats. Growing stakes, counting, bluffing, and sharp decisions. Cap 30 players." },
  { title: "Ping Pong", date: "Mar 9–12", icon: <PingPongIcon className="w-5 h-5" />, color: "#fb8c27", description: "Friendly league format: everyone plays everyone. Open to all skill levels. Top 4 advance to Finals. Cap 32." },
  { title: "Satoshi Speedway", date: "Mar 9–12", icon: <Car className="w-5 h-5" />, color: "#fb4857", description: "Mario Kart: Double Dash time trials. Set your best time, climb the leaderboard, top 8 race in the Finals." },
  { title: "Blockheight Run", date: "Mar 10", icon: <Mountain className="w-5 h-5" />, color: "#e84393", description: "A run measured by Bitcoin time. Start when a block is mined — stop when three blocks pass. Furthest distance wins." },
  { title: "Vibe Coding Jam", date: "Mar 11", icon: <Code className="w-5 h-5" />, color: "#df2bcb", description: "Come build, learn, or just see what vibe coding is about. Workshops and minihackathon format. Everyone welcome." },
  { title: "Dice Mine", date: "Mar 14", icon: <Dice5 className="w-5 h-5" />, color: "#8b2ffd", description: "In the year 2077, when computers are gone, Bitcoin is mined with dice. Fast tabletop game for intuition of mining." },
  { title: "Perfect Circle", date: "Mar 14", icon: <Circle className="w-5 h-5" />, color: "#6c5ce7", description: "Pi Day challenge: draw the best freehand circle you can. 3 attempts, judged by algorithm. Pure human skill vs math." },
  { title: "Chainduel", date: "Mar 14", icon: <SnakeIcon className="w-5 h-5" />, color: "#5b7bd5", description: "Classic Snake 1v1 duels — stay alive longer than your opponent. Cup format, max 16 players." },
  { title: "Rock Paper Scissors", date: "Mar 14", icon: <Hand className="w-5 h-5" />, color: "#3db88c", description: "The classic hand game — quick, social, and surprisingly intense. Cup / bracket, max 16 players." },
  { title: "Proof of Sail", date: "Mar 14–15", icon: <Sailboat className="w-5 h-5" />, color: "#25a5a5", description: "Learn the basics of sailing on a small catamaran — then complete your timed challenge on the water." },
  { title: "Bitcoin960 Chess", date: "Mar 16–22", icon: <ChessKnightIcon className="w-5 h-5" />, color: "#25878c", description: "Chess960 (Fischer Random) championship with 2 BTC prize pool. 960 starting positions, one Bitcoin champion. The main event." },
  { title: "🏆 FINAL BLOCK w/ Open Mic", date: "Mar 18", icon: <Mic className="w-5 h-5" />, color: "#d4a017", description: "Evening mini-conference on money + social games. Keynotes, open stage, and finals for Chainduel, Speedway & RPS." },
];

const Screen = () => {
  return (
    <div className="bg-white text-black min-h-screen print:min-h-0" style={{ width: '210mm', minHeight: '297mm', margin: '0 auto', padding: '12mm 15mm' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3 pb-3 border-b-2 border-black">
        <div className="flex items-center gap-3">
          <img src={bitcoinDistrictLogo} alt="Bitcoin District" className="h-10 w-auto shrink-0" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 leading-none mb-0.5">JOIN</p>
            <h1 className="text-xl font-bold tracking-tight leading-tight" style={{ fontFamily: 'Poppins, sans-serif' }}>
              BITCOINS @ INFINITE GAMES
            </h1>
            <p className="text-xs text-gray-600">March 4–22, 2026</p>
          </div>
        </div>
        <div className="shrink-0 flex items-center gap-3">
          <div className="text-right">
            <p className="text-xs text-gray-500">games.thebitcoindistrict.com</p>
            <p className="font-bold text-black text-sm">2.5 BTC pool + prizes</p>
          </div>
          <img 
            src={`https://api.qrserver.com/v1/create-qr-code/?size=64x64&data=https://games.thebitcoindistrict.com&format=svg`}
            alt="QR Code"
            className="w-14 h-14"
          />
        </div>
      </div>

      {/* Banner Image */}
      <div className="flex justify-center mb-3">
        <img src={gamesBanner} alt="Infinite Games" className="w-[80%] rounded" />
      </div>

      {/* Events List */}
      <div className="space-y-0">
        {events.map((event) => (
          <div
            key={event.title}
            className="flex items-start gap-3 py-2.5 border-b border-gray-200"
          >
            {/* Date */}
            <div className="w-20 shrink-0 text-right pr-2 pt-0.5">
              <span className="text-xs font-bold" style={{ color: event.color }}>
                {event.date}
              </span>
            </div>

            {/* Icon */}
            <div
              className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5"
              style={{ backgroundColor: `${event.color}20`, color: event.color }}
            >
              {event.icon}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-bold leading-tight">{event.title}</h3>
              <p className="text-[10px] text-gray-600 leading-snug mt-0.5">{event.description}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="mt-6 pt-3 border-t-2 border-black flex flex-col gap-2 text-xs text-gray-600">
        <p>Every game has its own prizes and awards points — these count to the leaderboard. Top #1–21 win lots of sats!</p>
        <div className="flex items-center justify-end gap-2">
          <span className="text-xs text-gray-500">Sign up:</span>
          <BitcoinIcon className="w-4 h-4 text-[#f7931a]" />
          <p className="font-bold text-black">games.thebitcoindistrict.com</p>
        </div>
      </div>

      {/* Print styles */}
      <style>{`
        @media print {
          body { margin: 0; padding: 0; }
          @page { size: A4; margin: 0; }
        }
      `}</style>
    </div>
  );
};

export default Screen;
