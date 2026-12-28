const EXP: number[] = [];
const LOG: number[] = [];
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

const gfMul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

const rsGenerator = (degree: number): number[] => {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    poly.forEach((c, j) => {
      next[j] ^= c;
      next[j + 1] ^= gfMul(c, EXP[i]);
    });
    poly = next;
  }
  return poly;
};

const rsRemainder = (data: number[], gen: number[]): number[] => {
  const res = new Array(gen.length - 1).fill(0);
  for (const byte of data) {
    const factor = byte ^ res[0];
    res.shift();
    res.push(0);
    for (let i = 0; i < res.length; i++) res[i] ^= gfMul(gen[i + 1], factor);
  }
  return res;
};

interface BlockSpec { count: number; total: number; ecPerBlock: number }

const BLOCKS: Record<number, BlockSpec[]> = {
  1: [{ count: 1, total: 26, ecPerBlock: 10 }],
  2: [{ count: 1, total: 44, ecPerBlock: 16 }],
  3: [{ count: 1, total: 70, ecPerBlock: 26 }],
  4: [{ count: 2, total: 50, ecPerBlock: 18 }],
  5: [{ count: 2, total: 67, ecPerBlock: 24 }],
  6: [{ count: 4, total: 43, ecPerBlock: 16 }],
  7: [{ count: 4, total: 49, ecPerBlock: 18 }],
  8: [{ count: 2, total: 60, ecPerBlock: 22 }, { count: 2, total: 61, ecPerBlock: 22 }],
  9: [{ count: 3, total: 58, ecPerBlock: 22 }, { count: 2, total: 59, ecPerBlock: 22 }],
  10: [{ count: 4, total: 69, ecPerBlock: 26 }, { count: 1, total: 70, ecPerBlock: 26 }],
};

const ALIGNMENT: Record<number, number[]> = {
  1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
  6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
};

const bch = (data: number, dataBits: number, gen: number, genDegree: number) => {
  let rem = data << genDegree;
  for (let i = dataBits + genDegree - 1; i >= genDegree; i--) {
    if ((rem >> i) & 1) rem ^= gen << (i - genDegree);
  }
  return ((data << genDegree) | (rem & ((1 << genDegree) - 1)));
};

const formatBits = (mask: number) => (bch(mask, 5, 0x537, 10) ^ 0x5412) & 0x7fff;

const versionBits = (version: number) => bch(version, 6, 0x1f25, 12);

const maskFn = (mask: number, r: number, c: number) => {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
};

const buildMatrix = (version: number, codewords: number[]) => {
  const size = version * 4 + 17;
  const modules: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (r: number, c: number, v: boolean, isFunc = true) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    modules[r][c] = v;
    if (isFunc) reserved[r][c] = true;
  };

  const finder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const dark = (r >= 0 && r <= 6 && c >= 0 && c <= 6)
          ? (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4))
          : false;
        set(top + r, left + c, dark);
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }

  const centers = ALIGNMENT[version];
  for (const r of centers) {
    for (const c of centers) {
      if ((r <= 8 && c <= 8) || (r <= 8 && c >= size - 9) || (r >= size - 9 && c <= 8)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }

  for (let i = 0; i <= 8; i++) {
    if (i !== 6) set(8, i, false);
    if (i !== 6) set(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    set(8, size - 1 - i, false);
    set(size - 1 - i, 8, false);
  }

  if (version >= 7) {
    const vbits = versionBits(version);
    for (let i = 0; i < 18; i++) {
      const bit = ((vbits >> i) & 1) === 1;
      const r = Math.floor(i / 3);
      const c = size - 11 + (i % 3);
      set(r, c, bit);
      set(c, r, bit);
    }
  }

  let bitIndex = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      const row = Math.floor(vert / 2) % 2 === 0 ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (reserved[row][c]) continue;
        const bit = bitIndex < totalBits && ((codewords[bitIndex >> 3] >> (7 - (bitIndex & 7))) & 1) === 1;
        modules[row][c] = bit;
        bitIndex++;
      }
    }
  }

  const drawFormat = (m: boolean[][], mask: number) => {
    const bits = formatBits(mask);
    const put = (r: number, c: number, bit: boolean) => { m[r][c] = bit; };
    for (let i = 0; i <= 5; i++) put(8, i, ((bits >> i) & 1) === 1);
    put(8, 7, ((bits >> 6) & 1) === 1);
    put(8, 8, ((bits >> 7) & 1) === 1);
    put(7, 8, ((bits >> 8) & 1) === 1);
    for (let i = 9; i < 15; i++) put(14 - i, 8, ((bits >> i) & 1) === 1);
    for (let i = 0; i < 8; i++) put(size - 1 - i, 8, ((bits >> i) & 1) === 1);
    for (let i = 8; i < 15; i++) put(8, size - 15 + i, ((bits >> i) & 1) === 1);
    put(8, size - 8, true);
  };

  const penalty = (m: boolean[][]) => {
    let score = 0;
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 1; c < size; c++) {
        if (m[r][c] === m[r][c - 1]) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (m[r][c] === m[r - 1][c]) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
      }
    }
    let dark = 0;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (m[r][c]) dark++;
    score += Math.floor(Math.abs(dark * 100 / (size * size) - 50) / 5) * 10;
    return score;
  };

  let best: boolean[][] | null = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const m = modules.map((row, r) => row.map((v, c) => (reserved[r][c] ? v : v !== maskFn(mask, r, c))));
    drawFormat(m, mask);
    const p = penalty(m);
    if (p < bestScore) { bestScore = p; best = m; }
  }
  return best || modules;
};

const encodeData = (text: string, version: number, specs: BlockSpec[]): number[] | null => {
  const bits: number[] = [];
  const push = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  const bytes = new TextEncoder().encode(text);
  const countBits = version < 10 ? 8 : 16;
  const totalDataCodewords = specs.reduce((sum, s) => sum + s.count * (s.total - s.ecPerBlock), 0);
  if (bytes.length > (1 << countBits) - 1 || 4 + countBits + bytes.length * 8 > totalDataCodewords * 8) return null;
  push(0b0100, 4);
  push(bytes.length, countBits);
  bytes.forEach((b) => push(b, 8));
  const capacityBits = totalDataCodewords * 8;
  push(0, Math.min(4, capacityBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    data.push(b);
  }
  const pads = [0xec, 0x11];
  let p = 0;
  while (data.length < totalDataCodewords) data.push(pads[p++ % 2]);

  const blocks: { data: number[]; ec: number[] }[] = [];
  let offset = 0;
  for (const spec of specs) {
    for (let i = 0; i < spec.count; i++) {
      const d = data.slice(offset, offset + spec.total - spec.ecPerBlock);
      offset += d.length;
      blocks.push({ data: d, ec: rsRemainder(d, rsGenerator(spec.ecPerBlock)) });
    }
  }
  const interleaved: number[] = [];
  const maxData = Math.max(...blocks.map((b) => b.data.length));
  const maxEc = Math.max(...blocks.map((b) => b.ec.length));
  for (let i = 0; i < maxData; i++) blocks.forEach((b) => { if (i < b.data.length) interleaved.push(b.data[i]); });
  for (let i = 0; i < maxEc; i++) blocks.forEach((b) => { if (i < b.ec.length) interleaved.push(b.ec[i]); });
  return interleaved;
};

export const generateQrMatrix = (text: string): boolean[][] => {
  for (let version = 1; version <= 10; version++) {
    const specs = BLOCKS[version];
    const codewords = encodeData(text, version, specs);
    if (codewords) return buildMatrix(version, codewords);
  }
  throw new Error('QR content too long');
};

export const qrMatrixToSvg = (matrix: boolean[][], size = 240): string => {
  const n = matrix.length;
  const quiet = 4;
  const total = n + quiet * 2;
  let path = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) path += `M${c + quiet} ${r + quiet}h1v1h-1z`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${size}" height="${size}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
};
