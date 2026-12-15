export function generatePosterSvgDataUrl({
  title,
  type,
  city,
  venue,
}: {
  title: string;
  type: "concert" | "comic_con" | "other";
  accentColor?: string;
  city: string;
  venue: string;
}) {
  const safeTitle = title.replace(/[&<>"]/g, "");
  const safeCity = city.replace(/[&<>"]/g, "");
  const safeVenue = venue.replace(/[&<>"]/g, "");
  const label =
    type === "comic_con" ? "COMIC CON" : type === "concert" ? "CONCERT" : "EVENT";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
    <rect width="600" height="800" fill="#141414"/>
    <rect x="24" y="24" width="552" height="752" fill="none" stroke="#F5F4F0" stroke-opacity="0.16" stroke-width="1"/>
    <line x1="24" y1="96" x2="576" y2="96" stroke="#F5F4F0" stroke-opacity="0.14" stroke-width="1"/>
    <line x1="24" y1="620" x2="576" y2="620" stroke="#F5F4F0" stroke-opacity="0.14" stroke-width="1"/>
    <circle cx="300" cy="358" r="142" fill="none" stroke="#F5F4F0" stroke-opacity="0.2" stroke-width="1"/>
    <circle cx="300" cy="358" r="96" fill="none" stroke="#F5F4F0" stroke-opacity="0.1" stroke-width="1" stroke-dasharray="4 6"/>
    <line x1="158" y1="358" x2="442" y2="358" stroke="#F5F4F0" stroke-opacity="0.12" stroke-width="1"/>
    <line x1="300" y1="216" x2="300" y2="500" stroke="#F5F4F0" stroke-opacity="0.12" stroke-width="1"/>
    <text x="44" y="68" fill="#A8A8A8" font-family="monospace" font-size="13" letter-spacing="3">${label}</text>
    <text x="556" y="68" text-anchor="end" fill="#6B6B6B" font-family="monospace" font-size="12" letter-spacing="2">NO. 01</text>
    <text x="44" y="672" fill="#F5F4F0" font-family="Georgia,serif" font-size="40">${safeTitle.slice(0, 22)}</text>
    <text x="44" y="714" fill="#A8A8A8" font-family="Georgia,serif" font-size="30">${safeTitle.slice(22, 46)}</text>
    <text x="44" y="754" fill="#6B6B6B" font-family="monospace" font-size="13" letter-spacing="1">${safeVenue.slice(0, 32)} / ${safeCity.toUpperCase()}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
