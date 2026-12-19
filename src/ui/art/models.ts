import type { Brush, Draw } from './pixels';

// Each lab has a family of familiars. The masks paint one side of the face,
// then individual headgear, eyes and asymmetrical details identify each model.
function mask({ s }: Brush, rows: string[], colors: string, y = 2) {
  const mapped = rows.map((half) => {
    const left = half
      .padEnd(12, '.')
      .replaceAll('X', colors[0])
      .replaceAll('A', colors[1])
      .replaceAll('H', colors[2]);
    return left + [...left].reverse().join('');
  });
  s(0, y, mapped);
}

function fox(b: Brush, colors: string) {
  mask(
    b,
    [
      '...XX',
      '...XHX',
      '...XHHX',
      '...XcAHX',
      '...XmdAHXXXX',
      '...XmmAHAAAH',
      '...XmmAHHHHA',
      '...XXHHAAAHH',
      '..XHHAAAHAAA',
      '..XHAAAAAAAX',
      '.XAAAcckkAAA',
      '.XAcccwkkAcc',
      '.Xcccwkkkccc',
      '..Xwwwccccck',
      '...Xwwwwcckk',
      '.....Xcccccc',
      '......XXXXXX',
      '......TCCCCC',
      '.......TTTTS',
      '........TTTT',
    ],
    colors,
  );
  b.p(7, 12, 'i');
  b.p(15, 12, 'i');
}
function loom(b: Brush, colors: string) {
  mask(
    b,
    [
      '...XH',
      '...XHHX',
      '...XAAAX',
      '...XHHHHX',
      '..XXHAAAHXXX',
      '..XAHAAAAHHH',
      '..XAAXkkkXAA',
      '.XAXkHHHAkkX',
      '.XAkHccwwHkk',
      '.XXHcwkkwcck',
      '.XXcwkkkkwck',
      '..Xcckkkccck',
      '..XXcccccckg',
      '...XXHHHHXkg',
      '....XXAAAXXk',
      '....XAXHAAAH',
      '.....XAHXHHX',
      '......XXAXXA',
      '......ogggXX',
      '......ttt...',
    ],
    colors,
  );
  b.p(6, 11, 'i');
  b.p(16, 11, 'i');
}
function gale(b: Brush, colors: string) {
  mask(
    b,
    [
      '.........HHX',
      '.......HHHAX',
      '...HH.AHHAXH',
      '.XAAHHAAAXAH',
      '..XAHHAAHHAA',
      '...XAAHHAAAX',
      '....XAHHHHHH',
      '...HHHAAXXXX',
      '..XHAAXkkkkk',
      '.XHAAkkHkkkk',
      '..XAXkkHHkkk',
      '...XXkkHHkkk',
      '.XHHXkkkkkkk',
      '..XAHXkkkXkk',
      '....XXAXXXAX',
      '.....XHAHHHH',
      '......XAAXHA',
      '.......XXXAH',
      '........XXAX',
      '.........XX.',
    ],
    colors,
  );
  b.p(7, 11, 'w');
  b.p(15, 11, 'w');
}
function quill(b: Brush) {
  mask(
    b,
    [
      '........XHHA',
      '.....XXHHHAA',
      '....XHHAAAXX',
      '...XHHAXXXXX',
      '...XHAXaaaXX',
      '..XHAXnnbbnX',
      '..XAAnnkibak',
      '.XAXnnnkkbak',
      '.XAXknnkkann',
      '.XXkkknnnnng',
      '..Xkkkkknngo',
      '...Xkkkkkkkg',
      '....XXkkkkkk',
      '.....XHccAtX',
      '.....XAkgXkk',
      '....XAnkgXnk',
      '....XkkkgXkk',
      '....XXnnXXXX',
    ],
    'noy',
    4,
  );
  b.l(15, 12, 20, 3, 'h');
  b.f([17, 7, 18, 3, 22, 2, 21, 6, 18, 9], 'g');
  b.l(18, 7, 21, 3, 'w');
}
function kestrel(b: Brush) {
  mask(
    b,
    [
      '......XXHHHH',
      '.....XHHAAAA',
      '..XHHHAAAAXX',
      '.XAAAXXAAAAX',
      '..XAAHHHAAAX',
      '..XXAHHHHHAA',
      '...XXkwwHHHX',
      '...XckkkcwHH',
      '..XHcckkccww',
      '.XAHHccccccg',
      '..XAXHHcckgo',
      '...XAAAHHkgt',
      '....XAAAHHkk',
      '.....XXHHHcc',
      '....XAXXcHHc',
      '....XAAXXAcH',
      '.....XXXXXAA',
      '........XXXX',
    ],
    'nBS',
    4,
  );
  b.p(6, 11, 'w');
  b.p(16, 11, 'w');
}
function orrery(b: Brush, colors: string) {
  const { e, r, p, l } = b;
  e(11, 12, 9, 9, colors[0]);
  e(11, 11, 9, 8, colors[1]);
  e(11, 11, 7, 7, colors[2]);
  e(11, 11, 6, 6, 'k');
  e(11, 11, 5, 4, 'i');
  e(11, 11, 3, 4, colors[1]);
  e(11, 11, 2, 3, 'k');
  r(9, 9, 2, 2, 'w');
  p(12, 13, colors[2]);
  l(4, 6, 8, 3, 'w');
  l(14, 18, 18, 15, colors[0]);
}
function lumen(b: Brush, colors: string) {
  mask(
    b,
    [
      '..H',
      '..HH......H',
      '..AHH...XHHX',
      '..AAHHXXHHHH',
      '..XAAHHXHAAH',
      '...XAAHHAAAH',
      '...XXAAHHAAH',
      '..XHAAXXHAAH',
      '.XHAXkkkXHHH',
      '..XXkkHHkkXH',
      '..XAXkHHkkkX',
      '...XAXHHkkkX',
      '..XHXkkkkkkH',
      '...XAHXXkkHH',
      '...XHAAHXHHX',
      '....XAHHAXXA',
      '.....XHXAHHA',
      '....XXAXXHHX',
      '...XHAX.XAAH',
      '...AXX...XXA',
    ],
    colors,
  );
  b.p(6, 11, 'w');
  b.p(16, 11, 'w');
}
function goggles(b: Brush, edge: string, lens: string) {
  b.r(3, 11, 18, 2, 'k');
  for (const x of [7, 16]) {
    b.e(x, 12, 4, 4, 'k');
    b.e(x, 12, 3, 3, edge);
    b.e(x, 12, 2, 2, lens);
    b.l(x - 1, 12, x, 11, 'w');
    b.p(x + 1, 13, 'i');
  }
}
function star({ l, p }: Brush, x: number, y: number, ink: string) {
  l(x - 1, y, x + 1, y, ink);
  l(x, y - 2, x, y + 2, ink);
  p(x, y, 'w');
}

export const models: Record<string, Draw> = {
  ember: (b) => fox(b, 'Roy'),
  hearthforge: (b) => {
    fox(b, 'mFg');
    goggles(b, 'g', 'T');
    b.r(6, 19, 12, 2, 'R');
    b.l(15, 19, 20, 21, 'F', 2);
    b.p(4, 6, 'g');
  },
  hearthkernel: (b) => {
    fox(b, 'tgh');
    b.r(4, 6, 16, 3, 'n');
    b.r(6, 7, 12, 1, 'C');
    b.r(10, 5, 4, 5, 'T');
    b.r(11, 6, 2, 3, 'M');
    b.r(1, 10, 4, 6, 'B');
    b.r(2, 11, 2, 3, 'S');
    b.r(19, 10, 4, 6, 'B');
    b.l(20, 15, 15, 17, 'k');
    b.r(14, 16, 3, 2, 'a');
  },
  hearthcloud: (b) => {
    fox(b, 'vpi');
    b.e(11, 5, 5, 2, 'S');
    b.e(11, 4, 3, 2, 'i');
    b.e(8, 5, 2, 1, 'w');
    b.e(15, 5, 2, 1, 'i');
    b.l(6, 19, 17, 19, 'p');
    star(b, 20, 17, 'y');
  },
  loom8: (b) => loom(b, 'TGL'),
  loommoe: (b) => {
    loom(b, 'TGM');
    b.e(11, 6, 4, 3, 'T');
    b.e(11, 6, 3, 2, 'g');
    b.r(10, 4, 2, 4, 'n');
    b.p(10, 5, 'i');
    b.l(2, 9, 1, 4, 'g');
    b.l(21, 9, 22, 4, 'g');
    b.p(1, 3, 'C');
    b.p(22, 3, 'C');
  },
  tapestry: (b) => {
    loom(b, 'dho');
    b.f([4, 5, 12, 1, 19, 5, 12, 8], 'm');
    b.l(5, 5, 11, 2, 'g');
    b.l(12, 2, 18, 5, 'g');
    b.r(10, 4, 4, 3, 'C');
    b.p(11, 4, 'w');
    b.r(3, 15, 2, 6, 'R');
    b.r(19, 15, 2, 6, 'R');
    b.l(2, 20, 5, 20, 'g');
    b.l(18, 20, 21, 20, 'g');
  },
  loommain: (b) => {
    loom(b, 'nTG');
    b.r(2, 3, 20, 5, 'n');
    b.r(3, 4, 18, 2, 'a');
    b.r(4, 4, 4, 2, 'M');
    b.r(9, 4, 3, 2, 'L');
    b.r(16, 4, 3, 2, 'g');
    b.l(5, 18, 18, 18, 'C');
  },
  loomopen: (b) => {
    loom(b, 'BGM');
    b.l(5, 8, 2, 4, 'T', 2);
    b.e(2, 4, 2, 2, 'L');
    b.l(18, 9, 21, 4, 'T', 2);
    b.e(21, 4, 2, 2, 'M');
    b.f([8, 6, 12, 1, 16, 6, 12, 9], 'T');
    b.f([10, 5, 12, 3, 14, 5, 12, 7], 'w');
    b.l(7, 18, 16, 18, 'M');
  },
  galemini: (b) => gale(b, 'TSC'),
  galethink: (b) => {
    gale(b, 'TGM');
    b.e(12, 4, 6, 3, 'g');
    b.e(12, 4, 5, 2, 'T');
    b.e(12, 4, 4, 1, 'n');
    star(b, 12, 5, 'C');
    b.p(4, 16, 'w');
  },
  galeultra: (b) => {
    gale(b, 'BSC');
    b.f([4, 7, 2, 1, 8, 6, 11, 2, 14, 6, 21, 1, 19, 8, 11, 9], 'v');
    b.l(3, 2, 7, 6, 'P');
    b.l(15, 6, 20, 2, 'P');
    b.r(10, 5, 3, 4, 'w');
    b.l(8, 18, 15, 18, 'V');
  },
  northvector: (b) => {
    gale(b, 'nBC');
    b.f([3, 7, 11, 3, 21, 5, 16, 8, 12, 7, 5, 10], 'a');
    b.l(3, 7, 11, 3, 'i');
    b.l(4, 13, 8, 10, 'C');
    b.l(8, 10, 11, 13, 'C');
    b.l(11, 13, 16, 10, 'C');
    b.l(16, 10, 19, 12, 'C');
    b.r(2, 14, 3, 3, 'o');
  },
  northreasoner: (b) => {
    gale(b, 'vVC');
    b.l(5, 5, 11, 2, 'S');
    b.l(11, 2, 18, 6, 'S');
    b.l(5, 5, 18, 6, 'S');
    for (const [x, y] of [
      [5, 5],
      [11, 2],
      [18, 6],
    ]) {
      b.e(x, y, 2, 2, 'B');
      b.p(x, y, 'w');
    }
    b.r(10, 16, 4, 2, 'C');
    b.p(12, 15, 'w');
  },
  quill: (b) => quill(b),
  ledger30: (b) => {
    quill(b);
    b.r(4, 5, 12, 2, 'h');
    b.r(6, 2, 8, 4, 'd');
    b.r(6, 4, 8, 1, 'g');
    b.e(7, 11, 4, 4, 'g');
    b.e(7, 11, 3, 3, 'n');
    b.l(5, 11, 7, 9, 'i');
    b.p(8, 12, 'S');
    b.l(4, 14, 3, 19, 'g');
  },
  quillcc: (b) => {
    quill(b);
    b.r(1, 8, 3, 8, 'a');
    b.r(2, 9, 2, 4, 'C');
    b.r(5, 3, 10, 3, 'B');
    b.r(7, 3, 7, 1, 'S');
    b.s(4, 10, ['.C.....C..C..C', '..C...C..C..C.', '...C..C..C..C.', '..C...C..C..C.', '.C.....C..C..C']);
  },
  quillagent: (b) => {
    quill(b);
    b.r(4, 8, 16, 6, 'k');
    b.r(5, 9, 14, 3, 'T');
    b.l(6, 10, 17, 10, 'M');
    b.l(12, 12, 15, 9, 'i');
    b.l(4, 20, 14, 15, 'g', 2);
    b.r(8, 17, 2, 3, 'o');
    b.e(18, 18, 3, 3, 'h');
    b.e(18, 18, 2, 2, 'n');
    b.p(18, 18, 'C');
  },
  kestrel: (b) => kestrel(b),
  archive: (b) => {
    kestrel(b);
    b.f([1, 6, 11, 2, 22, 6, 12, 10], 'n');
    b.l(2, 6, 11, 2, 'S');
    b.l(11, 2, 21, 6, 'b');
    b.p(11, 6, 'y');
    b.l(2, 6, 2, 14, 'g');
    b.r(1, 13, 3, 4, 'o');
    b.r(8, 18, 8, 2, 'R');
  },
  kestreltape: (b) => {
    kestrel(b);
    b.r(3, 5, 18, 4, 'n');
    for (const x of [6, 17]) {
      b.e(x, 6, 4, 4, 'a');
      b.e(x, 6, 3, 3, 'i');
      b.e(x, 6, 2, 2, 'n');
      b.p(x, 6, 'g');
    }
    b.l(9, 5, 14, 5, 'S');
    b.l(20, 8, 21, 18, 'b');
  },
  kestrelinf: (b) => {
    kestrel(b);
    b.f([1, 1, 7, 6, 9, 9, 4, 8], 'C');
    b.f([22, 1, 16, 6, 14, 9, 19, 8], 'P');
    b.s(5, 3, [
      '.CCC......PPP.',
      'C...C....P...P',
      'C....C..P....P',
      'C.....PP.....P',
      'C....P..C....P',
      '.PPPP....CCCC.',
    ]);
    b.l(7, 18, 11, 21, 'P');
    b.l(12, 21, 17, 18, 'C');
  },
  orrery: (b) => {
    orrery(b, 'mpc');
    b.l(2, 8, 2, 13, 'g');
    b.l(20, 8, 20, 13, 'g');
    b.r(9, 20, 5, 2, 'g');
    star(b, 18, 4, 'y');
  },
  orrerydeep: (b) => {
    orrery(b, 'vVP');
    b.f([2, 17, 8, 17, 12, 21, 5, 20], 'p');
    b.f([13, 21, 17, 16, 22, 15, 20, 20], 'C');
    b.l(5, 5, 10, 1, 'g');
    b.l(10, 1, 16, 3, 'g');
    b.e(10, 2, 2, 2, 'p');
    b.p(10, 1, 'i');
    b.r(11, 9, 1, 5, 'P');
  },
  orreryoracle: (b) => {
    orrery(b, 'Rog');
    b.f([2, 7, 1, 2, 9, 5, 12, 1, 15, 5, 21, 2, 20, 8, 13, 6, 9, 6], 'g');
    b.e(12, 4, 2, 2, 'm');
    b.p(12, 4, 'w');
    b.l(6, 16, 3, 21, 'o');
    b.l(17, 16, 20, 21, 'o');
    star(b, 12, 18, 'y');
  },
  orrerymulti: (b) => {
    orrery(b, 'vpi');
    for (const [x, y, color] of [
      [4, 6, 'S'],
      [18, 5, 'p'],
      [11, 19, 'C'],
    ] as const) {
      b.e(x, y, 3, 3, 'n');
      b.e(x, y, 2, 2, color);
      b.p(x - 1, y - 1, 'w');
      b.p(x, y, 'k');
    }
    star(b, 20, 15, 'g');
  },
  lumenpro: (b) => {
    lumen(b, 'vVP');
    star(b, 11, 7, 'y');
  },
  lumenmax: (b) => {
    lumen(b, 'vPi');
    b.r(5, 3, 14, 2, 'g');
    b.r(8, 2, 8, 1, 'w');
    b.l(3, 1, 6, 7, 'y');
    b.l(20, 1, 17, 7, 'y');
    b.l(2, 16, 6, 18, 'P');
    b.l(17, 18, 21, 16, 'P');
    star(b, 12, 7, 'g');
    star(b, 12, 18, 'i');
  },
  lumenomni: (b) => {
    lumen(b, 'vpy');
    b.f([5, 6, 5, 1, 10, 4, 12, 1, 14, 4, 19, 1, 18, 7, 11, 9], 'g');
    b.r(10, 4, 4, 4, 'v');
    b.r(11, 5, 2, 2, 'i');
    b.l(3, 13, 1, 17, 'g');
    b.l(20, 13, 22, 17, 'g');
    b.e(11, 18, 3, 3, 'p');
    star(b, 11, 18, 'y');
  },
  lumencray: (b) => {
    lumen(b, 'BVC');
    b.r(5, 4, 14, 5, 'n');
    for (let x = 6; x < 19; x += 3) {
      b.r(x, 3, 2, 5, 'P');
      b.p(x, 4, 'w');
    }
    b.r(1, 10, 4, 6, 'v');
    b.r(19, 10, 4, 6, 'v');
    b.l(2, 11, 2, 14, 'C');
    b.l(20, 11, 20, 14, 'C');
    b.r(9, 18, 6, 2, 'S');
  },
  lumenfrontier: (b) => {
    lumen(b, 'vVi');
    b.f([5, 5, 11, 1, 18, 5, 12, 10], 'V');
    b.f([7, 5, 11, 2, 16, 5, 12, 8], 'C');
    b.l(11, 3, 11, 7, 'w');
    star(b, 2, 12, 'g');
    star(b, 21, 12, 'g');
    b.l(3, 16, 11, 21, 'p');
    b.l(12, 21, 20, 16, 'C');
    b.e(11, 18, 3, 3, 'v');
    star(b, 11, 18, 'i');
  },
  cogmk1: (b) => {
    b.r(4, 6, 16, 13, 't');
    b.r(5, 5, 14, 12, 'h');
    b.l(6, 5, 17, 5, 'y');
    b.r(1, 9, 3, 7, 'g');
    b.r(20, 9, 3, 7, 'o');
    b.r(11, 3, 2, 4, 'd');
    b.e(12, 3, 2, 2, 'F');
    b.p(11, 2, 'y');
    goggles(b, 'g', 'n');
    b.r(7, 17, 10, 4, 'd');
    for (let x = 8; x < 17; x += 2) b.r(x, 18, 1, 2, 'i');
  },
  glitch8: (b) => {
    b.r(4, 3, 16, 15, 'G');
    b.r(5, 2, 13, 15, 'M');
    b.r(6, 5, 12, 9, 'k');
    b.r(3, 10, 4, 3, 'p');
    b.r(17, 8, 5, 2, 'C');
    b.s(7, 7, ['.LL....LL.', 'L........L', '....LL....', '..L....L..', '...LLLL...']);
    b.r(2, 15, 9, 2, 'C');
    b.r(15, 14, 6, 2, 'v');
    b.r(7, 18, 11, 3, 'T');
    b.r(9, 19, 4, 1, 'L');
    b.p(2, 5, 'P');
    b.p(20, 19, 'g');
  },
  miranano: (b) => {
    b.l(12, 9, 17, 3, 'S', 2);
    b.e(18, 3, 2, 2, 'p');
    b.p(18, 2, 'w');
    b.e(11, 13, 9, 8, 'S');
    b.e(11, 12, 9, 7, 'i');
    b.e(12, 12, 7, 5, 'n');
    b.r(8, 10, 2, 4, 'C');
    b.r(14, 10, 2, 4, 'C');
    b.r(11, 14, 2, 1, 'p');
    b.r(1, 10, 3, 6, 'B');
    b.r(20, 10, 3, 6, 'B');
    b.r(2, 11, 1, 3, 'C');
    b.r(20, 11, 1, 3, 'C');
    b.r(9, 19, 5, 2, 'w');
  },
  apprentice: (b) => {
    b.r(5, 7, 14, 12, 'n');
    b.r(6, 6, 12, 11, 'a');
    b.r(7, 8, 10, 7, 'k');
    b.r(9, 10, 2, 3, 'i');
    b.r(14, 10, 2, 3, 'i');
    b.r(11, 3, 2, 4, 'b');
    b.r(10, 2, 4, 2, 'g');
    b.r(3, 10, 2, 5, 'b');
    b.r(19, 10, 2, 5, 'b');
    b.r(8, 19, 8, 2, 'a');
    b.r(11, 16, 2, 1, 'g');
  },
};
