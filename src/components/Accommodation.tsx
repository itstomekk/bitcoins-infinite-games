import { Bed, ExternalLink, Star } from "lucide-react";
import { Button } from "./ui/button";

const accommodations = [
  {
    name: "Beta Hostel",
    description: "simple, social, budget-friendly.",
    price: "40,000 sat / night",
    url: "https://www.infinita.city/visit",
    recommended: false,
  },
  {
    name: "Duna Studio",
    description: "private, spacious, great for couples.",
    price: "100,000 sat / night",
    url: "https://www.dunaresidences.com/",
    recommended: true,
  },
  {
    name: "Pristine Bay",
    description: "luxurious, further, 3 bedrooms.",
    price: "500,000 sat / night",
    url: "https://pristinebay.com/",
    recommended: false,
  },
];

const Accommodation = () => {
  return (
    <div className="py-24 px-6 pb-32">
      <div className="relative z-10 container mx-auto max-w-6xl">
        {/* Section header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 mb-4">
            <Bed className="w-6 h-6 text-[hsl(15_85%_55%)]" />
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground">
              STAY IN A <span className="text-gradient-coral">FREE ZONE</span>
            </h2>
          </div>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Try short living on Próspera, Roatán. Be part of the Bitcoin District.
          </p>
        </div>
        
        {/* Accommodation cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          {accommodations.map((acc) => (
            <div 
              key={acc.name}
              className={`relative bg-card/95 backdrop-blur-sm rounded-2xl p-6 border shadow-sm hover:shadow-md transition-shadow ${
                acc.recommended ? 'border-primary ring-2 ring-primary/30' : 'border-border'
              }`}
            >
              {acc.recommended && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                  <Star className="w-3 h-3" /> Recommended
                </div>
              )}
              <h3 className="font-display text-xl font-bold text-foreground mb-1">
                {acc.name}
              </h3>
              <a
                href={acc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-secondary hover:underline inline-flex items-center gap-1 mb-3"
              >
                Visit website <ExternalLink className="w-3 h-3" />
              </a>
              <p className="text-muted-foreground mb-4">
                {acc.description}
              </p>
              <p className="font-display text-lg font-bold text-foreground">
                {acc.price}
              </p>
            </div>
          ))}
        </div>
        
        {/* Note */}
        <div className="text-center mb-8">
          <p className="text-[hsl(15_85%_55%)] italic text-sm">
            Prices for minimum 7 nights stay. Monthly options are also available.
          </p>
        </div>
        
        {/* CTA */}
        <div className="flex justify-center">
          <Button variant="hero" size="lg" asChild>
            <a 
              href="https://btcpay.coincharge.io/apps/3nf94TNmYVDaoQTGfjSnz9qk5t2L/pos" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2"
            >
              Book Accommodation
              <ExternalLink className="w-4 h-4" />
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Accommodation;
