import { useParams, Link } from "react-router-dom";
import { getGameBySlug, accentColors, games } from "@/data/games";
import GameIcon from "@/components/GameIcon";
import Footer from "@/components/Footer";
import { Calendar, Clock, MapPin, ExternalLink, ArrowLeft, Gift } from "lucide-react";

const GamePage = () => {
  const { slug } = useParams<{ slug: string }>();
  const game = slug ? getGameBySlug(slug) : undefined;
  const gameIndex = games.findIndex((g) => g.slug === slug);
  const accentColor = accentColors[gameIndex] || accentColors[0];

  if (!game) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold text-foreground mb-4">Game not found</h1>
          <Link to="/" className="text-primary hover:underline">← Back to home</Link>
        </div>
      </main>
    );
  }

  const fd = game.fullDetails;
  const externalUrl = game.link || game.practiceLink || game.backLink || fd.website;

  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto max-w-3xl px-6 py-16 pb-24">
        {/* Back link */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-10"
        >
          <ArrowLeft className="w-4 h-4" /> All games
        </Link>

        {/* Header */}
        <div className="flex items-start gap-5 mb-10">
          <div
            className="w-16 h-16 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: `linear-gradient(135deg, ${accentColor}25, ${accentColor}08)`,
              color: accentColor,
            }}
          >
            <GameIcon name={game.iconName} />
          </div>
          <div>
            <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">
              {game.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {game.month} {game.day}, 2026
              </span>
              {fd.time && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {fd.time}
                </span>
              )}
              {fd.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  {fd.location}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Description */}
        <p className="text-lg text-muted-foreground leading-relaxed mb-10">
          {game.description}
        </p>

        {/* Details grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-10">
          <div className="rounded-xl bg-card border border-border p-4">
            <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Format</div>
            <div className="text-foreground font-medium text-sm">{game.details.format}</div>
          </div>
          {game.details.players && (
            <div className="rounded-xl bg-card border border-border p-4">
              <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Players</div>
              <div className="text-foreground font-medium text-sm">{game.details.players}</div>
            </div>
          )}
          {game.details.prizes && (
            <div className="rounded-xl bg-card border border-border p-4">
              <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Prizes</div>
              <div className="font-semibold text-sm" style={{ color: accentColor }}>
                <Gift className="w-3.5 h-3.5 inline mr-1" />
                {game.details.prizes}
              </div>
            </div>
          )}
        </div>

        {/* Full details sections */}
        <div className="space-y-8">
          {fd.sections.map((section, i) => (
            <div key={i}>
              <h2
                className="font-display text-xl font-bold mb-3"
                style={{ color: accentColor }}
              >
                {section.heading}
              </h2>
              <div className="text-foreground/90 leading-relaxed whitespace-pre-line">
                {section.content}
              </div>
            </div>
          ))}

          {fd.bring && fd.bring.length > 0 && (
            <div>
              <h2 className="font-display text-xl font-bold mb-3" style={{ color: accentColor }}>
                Bring
              </h2>
              <ul className="list-disc list-inside text-foreground/90 space-y-1">
                {fd.bring.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {fd.prizes && fd.prizes.length > 0 && (
            <div>
              <h2 className="font-display text-xl font-bold mb-3" style={{ color: accentColor }}>
                Prizes
              </h2>
              <ul className="list-disc list-inside text-foreground/90 space-y-1">
                {fd.prizes.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {fd.notes && fd.notes.length > 0 && (
            <div className="text-sm text-muted-foreground space-y-1 pt-4 border-t border-border">
              {fd.notes.map((note, i) => (
                <p key={i}>
                  {note.includes("https://") ? (
                    <>
                      {note.split("https://")[0]}
                      <a
                        href={`https://${note.split("https://")[1]}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        https://{note.split("https://")[1]}
                      </a>
                    </>
                  ) : (
                    note
                  )}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* External link */}
        {externalUrl && (
          <div className="mt-10 pt-6 border-t border-border">
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 font-semibold transition-opacity hover:opacity-80"
              style={{ color: accentColor }}
            >
              {game.practiceLink ? "Practice here" : "Learn more"}{" "}
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )}
      </div>
      <Footer />
    </main>
  );
};

export default GamePage;
