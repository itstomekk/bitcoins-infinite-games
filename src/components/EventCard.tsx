import { Calendar, ExternalLink } from "lucide-react";

interface EventCardProps {
  title: string;
  dates: string;
  icon: React.ReactNode;
  description: string;
  delay?: number;
  link?: string;
}

const EventCard = ({ title, dates, icon, description, delay = 0, link }: EventCardProps) => {
  const CardWrapper = link ? 'a' : 'div';
  const cardProps = link ? { href: link, target: "_blank", rel: "noopener noreferrer" } : {};
  
  return (
    <CardWrapper 
      {...cardProps}
      className="group relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm p-6 transition-all duration-500 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 block"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      <div className="relative z-10">
        {/* Icon */}
        <div className="mb-4 inline-flex items-center justify-center w-14 h-14 rounded-xl bg-gradient-to-br from-primary/15 to-secondary/10 text-primary group-hover:scale-110 transition-transform duration-300">
          {icon}
        </div>
        
        {/* Title with external link indicator */}
        <div className="flex items-center gap-2 mb-2">
          <h3 className="font-display text-xl font-bold text-foreground group-hover:text-primary transition-colors duration-300">
            {title}
          </h3>
          {link && (
            <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
          )}
        </div>
        
        {/* Dates */}
        <div className="flex items-center gap-2 text-secondary mb-3">
          <Calendar className="w-4 h-4" />
          <span className="text-sm font-semibold tracking-wide">{dates}</span>
        </div>
        
        {/* Description */}
        <p className="text-muted-foreground text-sm leading-relaxed">
          {description}
        </p>
      </div>
      
      {/* Corner accent */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-bl-3xl" />
    </CardWrapper>
  );
};

export default EventCard;
