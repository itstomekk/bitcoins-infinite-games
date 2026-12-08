import BitcoinIcon from "./BitcoinIcon";
import districtLogo from "@/assets/bitcoin-district-logo.png";
import amityageLogo from "@/assets/amityage-logo.png";
import infinitaLogo from "@/assets/infinita-logo.png";
import blazarLogo from "@/assets/blazar-logo.png";

const partners = [
  {
    name: "Bitcoin District",
    url: "https://thebitcoindistrict.com",
    logo: <img src={districtLogo} alt="Bitcoin District" className="h-10 md:h-14" />,
  },
  {
    name: "Infinita City",
    url: "https://infinita.city",
    logo: <img src={infinitaLogo} alt="Infinita City" className="h-7 md:h-10" />,
  },
  {
    name: "AmityAge",
    url: "https://amityage.com",
    logo: <img src={amityageLogo} alt="AmityAge" className="h-7 md:h-10" />,
  },
  {
    name: "Blazar",
    url: "https://blazar.lat",
    logo: <img src={blazarLogo} alt="Blazar" className="h-3 md:h-4" />,
  },
  {
    name: "Bitcoin",
    url: "https://bitcoin.org/bitcoin.pdf",
    logo: <BitcoinIcon className="w-8 h-8 md:w-10 md:h-10 text-white" />,
  },
];

const PartnerLogos = () => {
  return (
    <div className="mt-16 -mx-6 bg-[hsl(266_98%_59%)] py-6">
      <div className="flex items-center justify-between px-8 md:px-16 lg:px-24">
        {partners.map((partner) => (
          <a
            key={partner.name}
            href={partner.url}
            target="_blank"
            rel="noopener noreferrer"
            className="opacity-70 hover:opacity-100 transition-opacity duration-300"
            title={partner.name}
          >
            {partner.logo}
          </a>
        ))}
      </div>
    </div>
  );
};

export default PartnerLogos;
