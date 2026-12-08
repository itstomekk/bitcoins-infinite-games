import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import Index from "./pages/Index";
import About from "./pages/About";
import Screen from "./pages/Screen";
import TV from "./pages/TV";
import NotFound from "./pages/NotFound";

import GameLeaderboardPage from "./pages/GameLeaderboardPage";
import AllGames from "./pages/AllGames";
import PingPong from "./pages/PingPong";
import PingPongAdmin from "./pages/PingPongAdmin";
import PingPongTV from "./pages/PingPongTV";
import PingPongFinals from "./pages/PingPongFinals";
import PingPongFinalsTV from "./pages/PingPongFinalsTV";
import VibeCoding from "./pages/VibeCoding";
import VibeCodingVote from "./pages/VibeCodingVote";
import LeaderboardPage from "./pages/LeaderboardPage";
import LeaderboardAdmin from "./pages/LeaderboardAdmin";
import Unsubscribe from "./pages/Unsubscribe";
import Duna from "./pages/Duna";
import DunaTV from "./pages/DunaTV";
import DunaAdmin from "./pages/DunaAdmin";
import AdminGate from "./components/AdminGate";

const queryClient = new QueryClient();




const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/about" element={<About />} />
            <Route path="/screen" element={<Screen />} />
            <Route path="/tv" element={<TV />} />
            <Route path="/allgames" element={<AllGames />} />
            <Route path="/pingpong" element={<PingPong />} />
            <Route path="/pingpong/admin" element={<AdminGate><PingPongAdmin /></AdminGate>} />
            <Route path="/pingpong/tv" element={<PingPongTV />} />
            <Route path="/pingpong/tv/2" element={<PingPongFinalsTV />} />
            <Route path="/pingpong/finals" element={<AdminGate><PingPongFinals /></AdminGate>} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/leaderboard/admin" element={<AdminGate><LeaderboardAdmin /></AdminGate>} />
            
            <Route path="/poker" element={<GameLeaderboardPage />} />
            <Route path="/speedway" element={<GameLeaderboardPage />} />
            <Route path="/blockheight" element={<GameLeaderboardPage />} />
            <Route path="/vibecoding" element={<VibeCoding />} />
            <Route path="/vibecoding/vote" element={<VibeCodingVote />} />
            <Route path="/dicemine" element={<GameLeaderboardPage />} />
            <Route path="/perfectcircle" element={<GameLeaderboardPage />} />
            <Route path="/chainduel" element={<GameLeaderboardPage />} />
            <Route path="/rps" element={<GameLeaderboardPage />} />
            <Route path="/sail" element={<GameLeaderboardPage />} />
            <Route path="/chess" element={<GameLeaderboardPage />} />
            <Route path="/openmic" element={<GameLeaderboardPage />} />
            <Route path="/duna" element={<Duna />} />
            <Route path="/duna/tv" element={<DunaTV />} />
            <Route path="/duna/admin" element={<AdminGate><DunaAdmin /></AdminGate>} />
            <Route path="/unsubscribe" element={<Unsubscribe />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
