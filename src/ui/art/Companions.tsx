import { memo } from 'react';

// Each row is a native sprite row. Coalesce adjacent pixels into a path per ink
// so the browser can composite whole poses, including on the small HUD portrait.
const palette: Record<string, string> = {
  k: '#14122d',
  m: '#321b3b',
  n: '#252151',
  v: '#494086',
  b: '#465cd1',
  i: '#688bff',
  h: '#90ceff',
  a: '#7a3650',
  r: '#c53d35',
  f: '#f36930',
  o: '#ff9d38',
  g: '#ffc351',
  y: '#ffec8b',
  s: '#ba6570',
  p: '#ffb979',
  c: '#ffe2a8',
  w: '#fff8da',
  d: '#844438',
  t: '#bd6436',
  u: '#f79848',
  j: '#223055',
  e: '#455987',
  l: '#849bd2',
  x: '#a0ebff',
};

function pose(rows: string[]) {
  const paths = new Map<string, string>();
  rows.forEach((row, y) => {
    for (const run of row.matchAll(/([a-z])\1*/g)) {
      const ink = run[1];
      paths.set(
        ink,
        (paths.get(ink) ?? '') + 'M' + run.index + ' ' + y + 'h' + run[0].length + 'v1H' + run.index + 'Z',
      );
    }
  });
  return [...paths].map(([ink, d]) => <path key={ink} fill={palette[ink]} d={d} />);
}

const tail = pose([
  '...........kk',
  '..........kwk',
  '.........kwwk',
  '........kwwwck',
  '......kkwwccck',
  '.....kwwcwcook',
  '....kccoccoook',
  '...kgocoooofk',
  '..kgooooofffk',
  '.kgooooffffrk',
  'kgooooffffrk',
  'kfoffffrrak',
  'krffrrraakk',
  'kaaaaamkk',
  '.kkkkkk',
]);
const foxBody = pose([
  '.....kkkkkk',
  '....kpooffrkk',
  '...kycpgooffrk',
  '..kywwcpggoofrk',
  '..kwwccpgooffrk',
  '..kwccpfgooffrrk',
  '..kccprfgooffrrk',
  '..kprrfogoffrrak',
  '..karakoffrrrak',
  '..kdkakfrraaakk',
  '.kppdkmppppdak',
  '.kkkkkkkkkkkk',
]);
const foxHead = pose([
  '...kk..........kk',
  '...kck........kck',
  '..kookk......kook',
  '..korrgk....kgrok',
  '..kgmadgkkkkgdmak',
  '..kgmargggggormak',
  '..kggooooooooffrk',
  '..kgooooggooofffk',
  '.kgoooooggooooffrk',
  '.kgccoooogpgooffrk',
  '.kwcoofoofopccffrk',
  'kwwwccooocccwwwpck',
  'kkwwwwcccwwwwwcck',
  '.kmwwwwwwwwccpkk',
  '..kkcccccpcpkk',
  '....kkkkkkk',
]);

export const Fox = memo(function Fox() {
  return (
    <svg className="fox" viewBox="0 0 33 29" aria-hidden="true" shapeRendering="crispEdges">
      <g transform="translate(19 12)">
        <g className="fox-tail">{tail}</g>
      </g>
      <g transform="translate(5 15)">{foxBody}</g>
      <path fill="#1b2852" d="M7 14h12v4h-3v1H9v-1H7Z" />
      <path fill="#41c8d8" d="M7 15h11v1h-2v1H9v-1H7Z M17 16h3v1h2v2h-3v-1h-2Z" />
      <path fill="#ffd25f" d="M9 17h2v2H9Z" />
      <g transform="translate(1 2)">
        <g className="fox-head">
          {foxHead}
          <path className="fox-eyes" fill="#1c1229" d="M3 9h2v3H3zM10 9h2v3h-2z" />
          <path fill="#20122a" d="M6 12h2v1H6z" />
        </g>
      </g>
    </svg>
  );
});

const hood = pose([
  '.........kkkkkkkkk',
  '......kkkhhhiiiiipkk',
  '....kkhiibbbbbbbiiipkk',
  '...kihibbvvvvvbbbbbiiuk',
  '..kihibbvnnvvvbbbbbbipk',
  '.kihibbvvnbbbbiippppgggk',
  '.khibbvvvbbbiipgtttttgggk',
  'khibbvvvbbiipptmmkkkkkttgk',
  'kibbvvvbbiipdmmkkkkkkkkmgk',
  'kibvvnvbiipdmkkkkkkkkkkkmk',
  'kbbvnnvbipdmkkkjjjjjkkkkmk',
  'kbvvnnvipdmkkkjjjjjjjkkkkk',
  'kvvnnnvipdmkkjjjjjjjjkkkkk',
  '.kvnnnvidmkkkjjjjjjjjkkkmk',
  '.knnnnvbdmkkkkjjjjjjkkkkak',
  '..knnnvvvamkkkkkkkkkkkmak',
  '...kknnvbaammmmmmmmmmaakk',
  '.....kkkkkrrrrffffffkkk',
]);
const coat = pose([
  '.....kbbbbbnnvvvbppk',
  '....kibbvvnnkkkvvoiikk',
  '...kibbvvnnktdkbbvvvbpk',
  '..kibbvnnnktdkvbvnnvibpk',
  '..kbbvvnnktdkvbvnnnvibpk',
  '.kibvvnnkudkvvbvnnvibipk',
  '.kbvvnnkudkvvbbvvbibbpkk',
  '.kvvnnkudkvvbbvnbbpkkkkk',
  'kvvnnktdkvvbbvvnkvkkkkkdk',
  'kvnnktdkvvbbvvnkkkddttddk',
  'knnktdkkkbbbvvkkkdtduuudk',
  '.kkdkkvvvbbbbkkkkkddtddk',
  '...kkkkkkkkkkk..kkkkkkk',
]);
const pack = pose([
  '...kkkkkk',
  '..kuddddak',
  '.kuttddddak',
  'kudddaaaakk',
  'ktakkkkkdkk',
  'kakdgdkmtak',
  'kakkdkkmdak',
  'ktdaaaaadak',
  'kttdddddak',
  '.kddaaakk',
  '..kkkkk',
]);
const computer = pose([
  '.......kkkkkkkkkkkkk',
  '......khlllllllllllk',
  '......kleeellleeeekk',
  '.....kleeellxleeek',
  '.....kleeelxxxleek',
  '....kleeellxleeek',
  '....kleeellleeeek',
  '...kleeelleeeeek',
  'kkkkjjjjjjjjjjjk',
  'klhhxxxxxxlllllk',
  '.kkkkkkkkkkkkkk',
]);

export const Traveller = memo(function Traveller() {
  return (
    <svg viewBox="0 0 44 36" className="traveller" shapeRendering="crispEdges" aria-hidden="true">
      <g transform="translate(6 21)">{coat}</g>
      <g transform="translate(2 21)">{pack}</g>
      <g className="scarf">
        <path fill="#341832" d="M14 17H7v2H3v-1H0v5h3v1h6v-2h6z" />
        <path fill="#ed4733" d="M15 18H8v2H2v-1H1v3h3v1h5v-2h6z" />
        <path fill="#ffae51" d="M14 18H8v1h6z" />
      </g>
      <g className="traveller-head">
        <g transform="translate(4 2)">{hood}</g>
        <path fill="#48182b" d="M11 17h6v1h12v5h-4v1H15v-1h-3v-2h-2v-3h1z" />
        <path fill="#e83c33" d="M11 18h5v1h5v1h7v2h-4v1h-8v-1h-3v-1h-2z" />
        <path fill="#ff9952" d="M12 18h4v1h6v1h5v1h-7v-1h-6v-1h-2z" />
        <g className="traveller-eyes">
          <path fill="#ffac38" d="M20 12h2v4h-2zM26 12h2v4h-2z" />
          <path fill="#fff9af" d="M20 12h2v3h-2zM26 12h2v3h-2z" />
        </g>
      </g>
      <path className="typing-hand" fill="#ffcb87" d="M21 28v-2h3v1h2v2h-5z" />
      <g transform="translate(23 22)">{computer}</g>
    </svg>
  );
});
