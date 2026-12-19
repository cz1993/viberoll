import { Icon } from '../Icon';

// Art for the first crafts. The small map marks, the Codex and the large
// collectible use the same silhouette, with material colour inside the tier rim.
const flake = (
  <>
    <path fill="#252446" d="M1 10h1V8h1V6h2V4h3V3h3V2h4v4h-1v4h-2v2h-2v1H7v1H3v-1H1z" />
    <path fill="#7a84ad" d="M2 10h1V8h1V6h2V5h2V4h3V3h3v3h-1v4h-2v2H8v1H4v-1H2z" />
    <path fill="#c0d9ec" d="M2 10h1V8h1V6h2V5h2V4h3V3h3v1h-2v1h-2v1H9v1H7v2H5v2H2z" />
    <path fill="#effcfc" d="M4 7V6h2V5h2V4h3V3h3v1h-3v1H8v1H6v1zM2 10h1V8h1v2z" />
    <path fill="#525685" d="M4 11h3V9h2V7h3V6h1v4h-2v2H8v1H4z" />
    <path fill="#8995ba" d="M6 12v-1h3V9h2V8h1v2h-2v1H9v1z" />
  </>
);
const art: Record<string, React.ReactElement> = {
  'diamond-gem': flake,
  zap: (
    <>
      {flake}
      <path fill="#ffbd57" d="M3 0h1v2h2v1H4v2H3V3H1V2h2zM13 10h1v2h2v1h-2v2h-1v-2h-2v-1h2zM9 1h1v1H9z" />
    </>
  ),
  drop: (
    <>
      <path fill="#969abe" d="M2 7h2V4h2V3h5v2h2v3h1v4h-2v1H4v-1H1V9h1z" />
      <path fill="#484560" d="M3 7h2V5h2V4h3v1h2v3h1v4H4v-1H2V9h1z" />
      <path fill="#222037" d="M3 8h3v2h2V8h2V7h2v3h1v2H4v-1H3z" />
      <path fill="#ff8047" d="M4 8h1v1H4zm6 2h2v1h-2zM2 13h1v1H2zM13 3h1v1h-1z" />
    </>
  ),
  tree: (
    <>
      <path fill="#489d72" d="M6 12H4V9H2V5h1v1h2v1h1V2h1v2h2v3h1V5h2V4h3v1h-1v3h-2v2h-2v2H9v3H6z" />
      <path
        fill="#bdec6b"
        d="M2 5h1v1h2v1h1v2H5V8H3V7H2zM6 2h1v2h1v5H7V7H6zM9 8h1V5h2V4h3v1h-2v1h-1v1h-1v1h-1v2H9z"
      />
      <path fill="#e3833a" d="M5 11h5v2H5zM6 13h1v2H6z" />
      <path fill="#ffda70" d="M5 11h4v1H5z" />
    </>
  ),
  'colors-swatch': (
    <>
      <path fill="#f5933b" d="M2 9h2V7h2V5h3V4h3v2h1v3h2v3h-2v1H3v-1H1v-2h1z" />
      <path fill="#b14233" d="M2 10h3V9h3V7h2V5h2v3h1v2h2v2h-2v1H4v-1H2z" />
      <path fill="#ffce6e" d="M2 9h2V7h2V5h3V4h3v1H9v1H7v2H5v1H3v1H2z" />
      <path fill="#6d2d47" d="M4 11h5v-1h2V8h1v2h-1v2H4zM13 12h2v1h-2z" />
    </>
  ),
  fire: (
    <>
      <path fill="#ed4c27" d="M8 1h1v2h2v3h1v2h1V6h1v6h-2v2H5v-1H3v-3H2V7h2v1h1V6h2V5h1z" />
      <path fill="#ffad2e" d="M8 4h1v2h1v4h1v-2h1v4h-1v1H5v-1H4V9h2V7h2z" />
      <path fill="#fff0a1" d="M7 12V9h1v1h1v2h1v2H6v-2zM4 3h1v1H4z" />
    </>
  ),
};
export function ArtifactArt({ name, size }: { name: string; size: number }) {
  return art[name] ? (
    <svg
      className="craft"
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
    >
      {art[name]}
    </svg>
  ) : (
    <Icon name={name} size={size} />
  );
}
