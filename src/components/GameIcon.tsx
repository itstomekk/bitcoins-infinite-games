import { Spade, Car, Dice5, Hand, Code, Mountain, Circle, Sailboat, Mic } from "lucide-react";
import { SnakeIcon, ChessKnightIcon, PingPongIcon } from "./icons";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Spade,
  Car,
  Dice5,
  Hand,
  Code,
  Mountain,
  Circle,
  Sailboat,
  Mic,
  Snake: SnakeIcon,
  ChessKnight: ChessKnightIcon,
  PingPong: PingPongIcon,
};

interface GameIconProps {
  name: string;
  className?: string;
}

const GameIcon = ({ name, className = "w-16 h-16" }: GameIconProps) => {
  const Icon = iconMap[name];
  if (!Icon) return null;
  return <Icon className={className} />;
};

export default GameIcon;
