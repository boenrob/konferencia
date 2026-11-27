import { MapPin, Navigation } from "lucide-react";
import { googleMapsNavUrl, mapEmbedUrl, placeLabel, wazeNavUrl } from "@/lib/maps";
import { ShareButton } from "./share-button";

type Place = { title: string; venue: string | null; address: string | null; location: string | null; latitude: number | null; longitude: number | null };

export function NavigationButtons({ c }: { c: Place }) {
  const google = googleMapsNavUrl(c);
  const waze = wazeNavUrl(c);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <a href={google} target="_blank" rel="noopener noreferrer" className="btn-secondary"><Navigation className="h-4 w-4 text-brand-700" />Google Maps</a>
        <a href={waze} target="_blank" rel="noopener noreferrer" className="btn-secondary"><Navigation className="h-4 w-4 text-sky-500" />Waze</a>
      </div>
      <ShareButton url={google} title={c.title} text={`${c.title} – helyszín: ${placeLabel(c)}\nWaze: ${waze}\nGoogle Maps:`} />
    </div>
  );
}

export function VenueMap({ c }: { c: Place }) {
  return (
    <div className="card overflow-hidden">
      <iframe
        title={`Térkép: ${placeLabel(c)}`}
        src={mapEmbedUrl(c)}
        className="h-72 w-full border-0 sm:h-80"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <div>
            {c.venue && <p className="font-semibold">{c.venue}</p>}
            <p className="text-sm text-slate-600">{[c.address, c.location].filter(Boolean).join(", ")}</p>
          </div>
        </div>
        <div className="sm:w-80"><NavigationButtons c={c} /></div>
      </div>
    </div>
  );
}
