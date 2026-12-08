import BitcoinIcon from "./BitcoinIcon";
import { Palmtree } from "lucide-react";

const Footer = () => {
  return (
    <footer className="relative py-16 px-6 border-t border-border bg-card accent-zone-bottom">
      <div className="container mx-auto max-w-6xl">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          {/* Logo / Branding */}
          <div className="flex items-center gap-3">
            <BitcoinIcon className="w-8 h-8 text-primary" />
            <div>
              <span className="font-display text-xl font-bold text-foreground">Bitcoins @ Infinite Games</span>
              <p className="text-xs text-muted-foreground">Roatán, Honduras</p>
            </div>
          </div>
          
          {/* Organizers info */}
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
    </footer>
  );
};

export default Footer;
