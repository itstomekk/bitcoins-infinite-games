// Single source of truth for all game/event data
export interface GameSection {
  heading: string;
  content: string;
}

export interface GameData {
  slug: string;
  title: string;
  month: string;
  day: string;
  iconName: string; // icon component name for dynamic rendering
  description: string;
  link?: string;
  practiceLink?: string;
  backLink?: string;
  details: {
    type?: string;
    format: string;
    prizes?: string;
    players?: string;
  };
  fullDetails: {
    time?: string;
    location?: string;
    sections: GameSection[];
    bring?: string[];
    prizes?: string[];
    notes?: string[];
    website?: string;
  };
}

export const games: GameData[] = [
  {
    slug: "poker",
    title: "Bitcoin Poker",
    month: "MAR",
    day: "4-7",
    iconName: "Spade",
    description: "Four days of Texas Hold'em played in sats.",
    link: "/poker",
    backLink: "https://btcpokerchamp.com/",
    details: {
      format: "4 days of growing stakes",
      prizes: "satpoints + pool + 0.21 BTC",
      players: "Cap 30",
    },
    fullDetails: {
      location: "Pergolas Bar, Las Verandas – Pristine Bay, Próspera",
      website: "https://btcpokerchamp.com",
      sections: [
        {
          heading: "Structure",
          content:
            "March 4 — 25,000 SAT tournament (win Championship seat)\nMarch 5 — 100,000 SAT tournament (win Championship seat)\nMarch 6 — 200,000 SAT tournament (win Championship seat)\n\nMarch 7 — CHAMPIONSHIP FINAL\n• 1,000,000 SAT entry\n• 21,000,000 SAT guaranteed prize pool\n• The biggest tournament of the series",
        },
      ],
      bring: ["A Lightning wallet"],
      notes: [
        "Sign-ups + updates: Bitcoin Games Telegram group — https://t.me/+JCe8KvCwL78yNjBk",
      ],
    },
  },
  {
    slug: "pingpong",
    title: "Ping Pong",
    month: "MAR",
    day: "9-12",
    iconName: "PingPong",
    link: "/pingpong",
    description:
      "Friendly league format: everyone plays everyone. Open to all skill levels.",
    details: {
      format: "League + Finals",
      players: "Cap 32",
    },
    fullDetails: {
      time: "3:00 PM – 7:00 PM daily",
      location: "P1 Makerspace – Duna",
      sections: [
        {
          heading: "Format",
          content:
            "• Up to 32 players\n• Flexible scheduling during the daily window\n• Minimum required number of matches (details in Telegram)\n• Top 4 advance to Finals\n• Finals: Thursday, March 12 at 7:00 PM\n\nMatch rules: sets to 21 points, best of 5 sets (first to 3 sets wins).",
        },
        {
          heading: "Sign-ups",
          content:
            "Sign-ups close March 8 at 8:00 PM.\nRegister via Telegram group + email on the website.",
        },
      ],
      notes: [
        "Rackets provided (you may bring your own).",
        "Sign-ups + updates: Bitcoin Games Telegram group — https://t.me/+JCe8KvCwL78yNjBk",
      ],
      prizes: [
        "Hardware prizes",
        "Satoshi Points (participation + placement)",
        "Points count toward overall Champions Leaderboard (cash prizes)",
      ],
    },
  },
  {
    slug: "speedway",
    title: "Satoshi Speedway",
    month: "MAR",
    day: "9-12",
    iconName: "Car",
    link: "/speedway",
    description:
      "Mario Kart: Double Dash time trials. Set your best time, climb the leaderboard, top 8 race in the Finals.",
    details: {
      format: "Leaderboard + Finals",
    },
    fullDetails: {
      time: "3:00 PM – 7:00 PM (qualifiers)",
      location: "P1 Makerspace – Duna",
      sections: [
        {
          heading: "How It Works",
          content:
            "During Ping Pong days, there will be a dedicated station with Mario Kart: Double Dash for time trials / best times.\n\n• Set your best time during the qualification window\n• Leaderboard tracks fastest times\n• Top 8 advance to Finals",
        },
        {
          heading: "Finals",
          content: "Finals: Thursday, March 12 at 7:00 PM\nLocation: Dome",
        },
      ],
      notes: [
        "Sign-ups + updates: Bitcoin Games Telegram group — https://t.me/+JCe8KvCwL78yNjBk",
      ],
    },
  },
  {
    slug: "blockheight",
    title: "Blockheight Run",
    month: "MAR",
    day: "10",
    iconName: "Mountain",
    link: "/blockheight",
    description:
      "A run measured by Bitcoin time. You start when a block is mined — and stop when three blocks have passed.",
    details: {
      format: "Pristine Bay hillrun",
    },
    fullDetails: {
      time: "Meet 6:30 AM, start after first block",
      location: "Pristine Bay Gate",
      sections: [
        {
          heading: "How It Works",
          content:
            "You start running when a Bitcoin block is mined — and you stop when three blocks have passed.\n\nThat means the run lasts a random time (roughly 15–90 minutes). Nobody knows in advance.\n\nSimple goal: whoever runs the furthest distance wins.",
        },
      ],
      bring: ["Comfortable running shoes", "Water (recommended)"],
      notes: [
        "Sign-ups + updates: Bitcoin Games Telegram group — https://t.me/+JCe8KvCwL78yNjBk",
      ],
    },
  },
  {
    slug: "vibecoding",
    title: "Vibe Coding Jam",
    month: "MAR",
    day: "11",
    iconName: "Code",
    link: "/vibecoding",
    description: "Come build, learn, or just see what vibe coding is about.",
    details: {
      format: "Workshops + minihackathon",
    },
    fullDetails: {
      time: "4:00 PM – 8:00 PM",
      location: "P1 Makerspace – Conference Room (Duna)",
      sections: [
        {
          heading: "What Happens",
          content:
            "4:00–5:00 PM — Setup hour\nTwo days before the event you'll get setup instructions. We use this hour to make sure everyone is aligned on the same AI setup and tools, then we reveal the challenge.\n\n5:00–7:30 PM — Build / co-work\nVibe code a small app (or apps) related to the challenge. Solo or in teams.\n\n7:30–8:00 PM — Mini pitch contest\nShow what you built. Audience + jury vote.",
        },
        {
          heading: "Who It's For",
          content:
            "Everyone.\n\n• If you can code — build and ship.\n• If you can't — come learn what vibe coding is, join a team, and participate.",
        },
      ],
      bring: ["Your own laptop + charger"],
      notes: [
        "Sign-ups + updates: Bitcoin Games Telegram group — https://t.me/+JCe8KvCwL78yNjBk",
      ],
    },
  },
  {
    slug: "dicemine",
    title: "Dice Mine",
    month: "MAR",
    day: "14",
    iconName: "Dice5",
    link: "/dicemine",
    description:
      "In the year 2077, when computers are gone, Bitcoin is still mined — with dice. Fast tabletop game for intuition of mining.",
    details: {
      format: "Tabletop high-score",
    },
    fullDetails: {
      time: "3:00 PM – 4:30 PM",
      location: "Dome",
      sections: [
        {
          heading: "About",
          content:
            "Dice Mine is a fast tabletop game that gives you intuition for mining (hashing, difficulty, blocks) through quick rounds and simple rules. Everyone can jump in — we explain it on the spot.",
        },
        {
          heading: "Game Style",
          content:
            "• Speed counting\n• Reaction time\n• Timed rounds\n• High-score format",
        },
      ],
      notes: [
        "Sign-ups + updates: Bitcoin Games Telegram group — https://t.me/+JCe8KvCwL78yNjBk",
      ],
    },
  },
  {
    slug: "perfectcircle",
    title: "Perfect Circle",
    month: "MAR",
    day: "14",
    iconName: "Circle",
    link: "/perfectcircle",
    description:
      "Pi Day side quest: draw the best freehand circle you can. Pure human skill vs mathematical ideal.",
    details: {
      format: "Whiteboard freehand, judged by algorithm",
    },
    fullDetails: {
      time: "3:00 PM – 4:30 PM",
      location: "Dome",
      sections: [
        {
          heading: "Pi Day Challenge",
          content: "Celebrate Pi Day by drawing a perfect freehand circle.",
        },
        {
          heading: "How It Works",
          content:
            "• You get 3 attempts\n• Draw your circle on the whiteboard\n• A computer algorithm evaluates circularness\n• Highest precision wins\n\nPure human skill vs mathematical ideal.",
        },
      ],
      prizes: [
        "Hardware prizes",
        "Satoshi Points",
        "Points count toward Champions Leaderboard (cash prizes)",
      ],
      notes: [
        "Sign-ups + updates: Bitcoin Games Telegram group — https://t.me/+JCe8KvCwL78yNjBk",
      ],
    },
  },
  {
    slug: "chainduel",
    title: "Chainduel",
    month: "MAR",
    day: "14",
    iconName: "Snake",
    link: "/chainduel",
    description:
      "Classic Snake from old-school phones — now multiplayer. 1v1 duels where the goal is simple: stay alive longer than your opponent.",
    practiceLink: "https://game.chainduel.net/",
    details: {
      format: "1v1 bracket, max 16 players",
    },
    fullDetails: {
      time: "4:30 PM – 6:00 PM",
      location: "Dome",
      sections: [
        {
          heading: "Format",
          content:
            "• Max 16 players\n• First come, first served (no pre sign-ups)\n• Show up at 4:30 PM to secure a spot\n• Finals: Sunday during Open Mic (Dome)",
        },
      ],
      website: "https://game.chainduel.net/",
      notes: [
        "Sign-ups + updates (all games): https://t.me/+JCe8KvCwL78yNjBk",
      ],
    },
  },
  {
    slug: "rps",
    title: "Rock Paper Scissors",
    month: "MAR",
    day: "14",
    iconName: "Hand",
    link: "/rps",
    description:
      "The classic hand game — quick, social, and surprisingly intense.",
    details: {
      format: "Cup / bracket, max 16 players",
    },
    fullDetails: {
      time: "6:00 PM",
      location: "Dome",
      sections: [
        {
          heading: "Rules",
          content:
            "Rock beats Scissors. Scissors beats Paper. Paper beats Rock.\n\n• Max 16 players\n• First come, first served\n• Cup / bracket format\n• Match format: 3 sets, each set is best-of-5 throws\n• Finals: Sunday during Open Mic (Dome)",
        },
      ],
      notes: [
        "Sign-ups + updates (all games): https://t.me/+JCe8KvCwL78yNjBk",
      ],
    },
  },
  {
    slug: "sail",
    title: "Proof of Sail",
    month: "MAR",
    day: "14-15",
    iconName: "Sailboat",
    link: "/sail",
    description:
      "Learn the basics of sailing on a small catamaran — then complete your timed challenge on the water.",
    details: {
      format: "Lessons + timed challenge",
    },
    fullDetails: {
      time: "Meet at 9:00 AM (Sat + Sun)",
      location: "Scuba shop (exact pin TBD)",
      sections: [
        {
          heading: "What Happens",
          content:
            "MITH team will teach fundamentals, take the group out, and then each participant completes one timed task (sail out and back with required maneuvers) under Dušan's supervision.\n\nIt's safe, beginner-friendly, and meant to be fun — you'll learn something real and still earn points.",
        },
      ],
      notes: [
        "Sign-ups + updates (all games): https://t.me/+JCe8KvCwL78yNjBk",
      ],
    },
  },
  {
    slug: "chess",
    title: "Bitcoin960 Chess",
    month: "MAR",
    day: "16-22",
    iconName: "ChessKnight",
    link: "/chess",
    description:
      "Chess960 (Fischer Random): 960 starting positions — less memorization, more real thinking.",
    backLink: "https://btc960champ.com/",
    details: {
      type: "Fischer Random (Chess960)",
      format: "Open → Double Elim → Finals",
      prizes: "satpoints + 2 BTC total prize pool",
    },
    fullDetails: {
      location: "Dome",
      website: "https://btc960champ.com/",
      sections: [
        {
          heading: "Tournament Format",
          content:
            "Days 1–2: The Open\nEveryone is welcome. Top 12 finalists from the Open advance to the main tournament.\n\nDay 3: Double Elimination\n32 players battle in one long day of double elimination. If a game ends in a draw, players enter Armageddon.\n\nThe 32 players consist of:\n• 10 winners from the Online Qualifier\n• 10 invited Grandmasters\n• 12 finalists from the Open\n\nDays 4–5: Finals\nTop 6 survivors play a round-robin (everyone vs everyone). Final standings by accumulated points.",
        },
      ],
      notes: [
        "Exact schedule, time control, and rules are on the website.",
        "Sign-ups + updates (all games): https://t.me/+JCe8KvCwL78yNjBk",
      ],
    },
  },
  {
    slug: "openmic",
    title: "🏆 FINAL BLOCK w/ Open Mic",
    month: "MAR",
    day: "18",
    iconName: "Mic",
    link: "/openmic",
    description:
      "An evening mini-conference on money + social games — plus an open stage and finals.",
    details: {
      format: "10 minutes on stage, rated by the audience",
    },
    fullDetails: {
      time: "4:00 PM – 9:00 PM",
      location: "Dome",
      sections: [
        {
          heading: "Format",
          content:
            "• 10-minute talks on any topic (ideas, demos, stories, experiments)\n• Audience scores talks for points and rewards\n• Apply through Telegram",
        },
        {
          heading: "Confirmed Keynotes",
          content: "• Jaron Brook\n• Ken Lee Schooland\n• Jose Tor",
        },
        {
          heading: "Finals During Open Mic",
          content:
            "Between sessions we'll host finals for:\n• Chainduel\n• Satoshi Speedway (Mario Kart)\n• Rock Paper Scissors",
        },
      ],
      notes: [
        "Sign-ups + updates (all games): https://t.me/+JCe8KvCwL78yNjBk",
      ],
    },
  },
];

// Gradient accent colors for each card position
export const accentColors = [
  "#fdb327",
  "#fb8c27",
  "#fb4857",
  "#e84393",
  "#df2bcb",
  "#8b2ffd",
  "#6c5ce7",
  "#5b7bd5",
  "#3db88c",
  "#25a5a5",
  "#2d9e8f",
  "#25878c",
];

export function getGameBySlug(slug: string): GameData | undefined {
  return games.find((g) => g.slug === slug);
}
