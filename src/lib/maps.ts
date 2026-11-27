type Place = { venue?: string | null; address?: string | null; location?: string | null; latitude?: number | null; longitude?: number | null };

export function hasPlace(p: Place) {
  return !!(p.address || p.location || p.venue || (p.latitude != null && p.longitude != null));
}

function coords(p: Place) {
  return p.latitude != null && p.longitude != null ? `${p.latitude},${p.longitude}` : null;
}

/** A keresésre használt szöveg: koordináta, ha van, különben „helyszín, cím, város”. */
export function placeQuery(p: Place) {
  return coords(p) ?? [p.venue, p.address, p.location].filter(Boolean).join(", ");
}

export function placeLabel(p: Place) {
  return [p.venue, p.address, p.location].filter(Boolean).join(", ");
}

/** Google Maps: útvonaltervezés a helyszínre (mobilon a Google Maps alkalmazást nyitja). */
export function googleMapsNavUrl(p: Place) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(placeQuery(p))}&travelmode=driving`;
}

/** Waze: navigáció indítása (mobilon a Waze alkalmazást nyitja). */
export function wazeNavUrl(p: Place) {
  const c = coords(p);
  return c ? `https://waze.com/ul?ll=${encodeURIComponent(c)}&navigate=yes` : `https://waze.com/ul?q=${encodeURIComponent(placeQuery(p))}&navigate=yes`;
}

/** Beágyazható térkép (API-kulcs nélkül). */
export function mapEmbedUrl(p: Place) {
  return `https://maps.google.com/maps?q=${encodeURIComponent(placeQuery(p))}&z=15&output=embed`;
}
