import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { ExternalLink, MapPin, Clock, Calendar } from "lucide-react";

export interface EventFullDetails {
  time?: string;
  location?: string;
  sections: { heading: string; content: string }[];
  bring?: string[];
  prizes?: string[];
  notes?: string[];
  website?: string;
}

interface EventDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  month: string;
  day: string;
  description: string;
  icon: React.ReactNode;
  accentColor: string;
  fullDetails?: EventFullDetails;
  link?: string;
  practiceLink?: string;
  backLink?: string;
}

/** Turn URLs in text into clickable links */
const Linkify = ({ text }: { text: string }) => {
  const urlRegex = /(https?:\/\/[^\s)]+)/g;
  const parts = text.split(urlRegex);
  return (
    <>
      {parts.map((part, i) =>
        urlRegex.test(part) ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:opacity-80 break-all"
            style={{ color: "inherit" }}
            onClick={(e) => e.stopPropagation()}
          >
            {part}
          </a>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
};

const EventDetailDialog = ({
  open,
  onOpenChange,
  title,
  month,
  day,
  description,
  icon,
  accentColor,
  fullDetails,
  link,
  practiceLink,
  backLink,
}: EventDetailDialogProps) => {
  const externalUrl = link || practiceLink || backLink || fullDetails?.website;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-card border-border">
        <DialogHeader>
          <div className="flex items-center gap-4 mb-2">
            <div
              className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: `linear-gradient(135deg, ${accentColor}25, ${accentColor}08)`,
                color: accentColor,
              }}
            >
              {icon}
            </div>
            <div>
              <DialogTitle className="font-display text-2xl md:text-3xl font-bold text-foreground">
                {title}
              </DialogTitle>
              <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {month} {day}, 2026
                </span>
                {fullDetails?.time && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {fullDetails.time}
                  </span>
                )}
              </div>
              {fullDetails?.location && (
                <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
                  <MapPin className="w-3.5 h-3.5" />
                  {fullDetails.location}
                </div>
              )}
            </div>
          </div>
          <DialogDescription className="text-base text-muted-foreground mt-2">
            {description}
          </DialogDescription>
        </DialogHeader>

        {fullDetails && (
          <div className="space-y-5 mt-2">
            {fullDetails.sections.map((section, i) => (
              <div key={i}>
                <h4
                  className="font-display text-lg font-bold mb-2"
                  style={{ color: accentColor }}
                >
                  {section.heading}
                </h4>
                <div className="text-sm text-foreground/90 leading-relaxed whitespace-pre-line">
                  <Linkify text={section.content} />
                </div>
              </div>
            ))}

            {fullDetails.bring && fullDetails.bring.length > 0 && (
              <div>
                <h4 className="font-display text-lg font-bold mb-2" style={{ color: accentColor }}>
                  Bring
                </h4>
                <ul className="list-disc list-inside text-sm text-foreground/90 space-y-1">
                  {fullDetails.bring.map((item, i) => (
                    <li key={i}><Linkify text={item} /></li>
                  ))}
                </ul>
              </div>
            )}

            {fullDetails.prizes && fullDetails.prizes.length > 0 && (
              <div>
                <h4 className="font-display text-lg font-bold mb-2" style={{ color: accentColor }}>
                  Prizes
                </h4>
                <ul className="list-disc list-inside text-sm text-foreground/90 space-y-1">
                  {fullDetails.prizes.map((item, i) => (
                    <li key={i}><Linkify text={item} /></li>
                  ))}
                </ul>
              </div>
            )}

            {fullDetails.notes && fullDetails.notes.length > 0 && (
              <div>
                <h4 className="font-display text-lg font-bold mb-2 text-muted-foreground">
                  Notes
                </h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  {fullDetails.notes.map((item, i) => (
                    <li key={i}>• <Linkify text={item} /></li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {externalUrl && (
          <div className="mt-4 pt-4 border-t border-border">
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 font-semibold text-sm transition-opacity hover:opacity-80"
              style={{ color: accentColor }}
            >
              {practiceLink ? "Practice here" : "Learn more"} <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EventDetailDialog;
