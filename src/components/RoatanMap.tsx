import { MapPin } from "lucide-react";

const RoatanMap = () => {
  return (
    <div className="py-16 px-6">
      <div className="container mx-auto max-w-4xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <MapPin className="w-6 h-6 text-primary" />
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground">
              Find us on <span className="text-gradient-gold">Roatán</span>
            </h2>
          </div>
          <p className="text-muted-foreground max-w-lg mx-auto">
            <a href="https://prospera.co" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors underline underline-offset-2">Próspera</a> is a private city and special economic jurisdiction on Roatán, Honduras — offering regulatory autonomy and governance innovation.
          </p>
        </div>
        
        <div className="rounded-2xl overflow-hidden border border-border shadow-lg">
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d120889.85989575745!2d-86.5458901!3d16.3461599!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8f6a5a84b20f25e5%3A0xa65b0c0d80e9cf6f!2sRoat%C3%A1n!5e0!3m2!1sen!2sus!4v1703347200000!5m2!1sen!2sus"
            width="100%"
            height="400"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title="Roatán, Honduras Map"
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
};

export default RoatanMap;
