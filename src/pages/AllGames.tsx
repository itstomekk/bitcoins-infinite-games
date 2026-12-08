import { Link } from "react-router-dom";
import { games, accentColors } from "@/data/games";
import GameIcon from "@/components/GameIcon";
import Footer from "@/components/Footer";
import { Calendar, Clock, MapPin, ExternalLink, ArrowLeft, Gift } from "lucide-react";

const AllGames = () => {
  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto max-w-3xl px-6 py-16 pb-24">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-10"
        >
          <ArrowLeft className="w-4 h-4" /> Back to home
        </Link>

        <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-2">
          All Games
        </h1>
        <p className="text-muted-foreground mb-12">
          🎁 2.5 BTC pool + prizes · 12 championships · March 4–22, 2026 · Próspera, Roatán
        </p>

        <div className="space-y-16">
          {games.map((game, index) => {
            const accentColor = accentColors[index] || accentColors[0];
            const fd = game.fullDetails;
            const externalUrl = game.link || game.practiceLink || game.backLink || fd.website;

            return (
              <article key={game.slug} id={game.slug} className="scroll-mt-20">
                {/* Header */}
                <div className="flex items-start gap-4 mb-4">
                  <div
                    className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${accentColor}25, ${accentColor}08)`,
                      color: accentColor,
                    }}
                  >
                    <GameIcon name={game.iconName} className="w-8 h-8" />
                  </div>
                  <div>
                    <Link
                      to={`/${game.slug}`}
                      className="font-display text-2xl font-bold text-foreground hover:opacity-80 transition-opacity"
                    >
                      {game.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {game.month} {game.day}
                      </span>
                      {fd.time && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {fd.time}
                        </span>
                      )}
                      {fd.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {fd.location}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Description */}
                <p className="text-muted-foreground leading-relaxed mb-4">
                  {game.description}
                </p>

                {/* Quick details */}
                <div className="text-sm text-foreground/80 mb-4">
                  <span className="text-muted-foreground">Format:</span>{" "}
                  <span className="font-medium">{game.details.format}</span>
                  {game.details.players && (
                    <>
                      {" · "}
                      <span className="text-muted-foreground">Players:</span>{" "}
                      <span className="font-medium">{game.details.players}</span>
                    </>
                  )}
                  {game.details.prizes && (
                    <>
                      {" · "}
                      <span className="font-medium" style={{ color: accentColor }}>
                        <Gift className="w-3.5 h-3.5 inline mr-0.5" />
                        {game.details.prizes}
                      </span>
                    </>
                  )}
                </div>

                {/* Sections */}
                <div className="space-y-4">
                  {fd.sections.map((section, i) => (
                    <div key={i}>
                      <h3
                        className="font-display text-base font-bold mb-1"
                        style={{ color: accentColor }}
                      >
                        {section.heading}
                      </h3>
                      <div className="text-sm text-foreground/85 leading-relaxed whitespace-pre-line">
                        {section.content}
                      </div>
                    </div>
                  ))}

                  {fd.bring && fd.bring.length > 0 && (
                    <div>
                      <h3 className="font-display text-base font-bold mb-1" style={{ color: accentColor }}>
                        Bring
                      </h3>
                      <ul className="list-disc list-inside text-sm text-foreground/85 space-y-0.5">
                        {fd.bring.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {fd.prizes && fd.prizes.length > 0 && (
                    <div>
                      <h3 className="font-display text-base font-bold mb-1" style={{ color: accentColor }}>
                        Prizes
                      </h3>
                      <ul className="list-disc list-inside text-sm text-foreground/85 space-y-0.5">
                        {fd.prizes.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Links */}
                <div className="flex items-center gap-4 mt-4 text-sm">
                  {externalUrl && (
                    <a
                      href={externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium hover:opacity-80 transition-opacity"
                      style={{ color: accentColor }}
                    >
                      {game.practiceLink ? "Practice" : "Website"}{" "}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <Link
                    to={`/${game.slug}`}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    View page →
                  </Link>
                </div>

                {/* Divider */}
                {index < games.length - 1 && (
                  <div className="mt-10 border-b border-border" />
                )}
              </article>
            );
          })}
        </div>
      </div>
      <Footer />
    </main>
  );
};

export default AllGames;
