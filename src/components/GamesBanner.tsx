import { useEffect, useRef, useState } from "react";
import gamesBanner from "@/assets/games-banner.png";
import BitcoinIcon from "./BitcoinIcon";
import { Palmtree } from "lucide-react";

const GamesBanner = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.05 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`relative w-full overflow-hidden transition-opacity duration-1000 ease-out ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <img
        src={gamesBanner}
        alt="Bitcoins @ Infinite Games – chess, poker, karting, dice and more"
        className="w-full block"
        loading="lazy"
      />
      {/* Footer overlay on the image */}
      <div className="absolute inset-0 flex items-end">
        <div className="w-full py-8 px-6 bg-gradient-to-t from-background/80 via-background/40 to-transparent">
          <div className="container mx-auto max-w-6xl">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-3">
                <BitcoinIcon className="w-8 h-8 text-primary" />
                <div>
                  <span className="font-display text-xl font-bold text-foreground">Bitcoins @ Infinite Games</span>
                  <p className="text-xs text-muted-foreground">Roatán, Honduras</p>
                </div>
              </div>
              <div className="flex flex-col items-center md:items-end gap-1 text-sm text-muted-foreground">
                <p className="flex items-center gap-2">
                  <Palmtree className="w-4 h-4 text-[hsl(15_85%_55%)]" />
                  <span>
                    Co-organized by{" "}
                    <a
                      href="https://thebitcoindistrict.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[hsl(35_90%_55%)] hover:underline font-medium"
                    >
                      Bitcoin District
                    </a>
                  </span>
                </p>
                <p>
                  Infinite Games by{" "}
                  <a
                    href="https://www.infinita.city"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[hsl(15_85%_55%)] hover:underline font-medium"
                  >
                    Infinita City
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GamesBanner;
