// Nonogram solver — DP exact line solver + dirty-flag propagation + probing
// + cell-branch DFS. Deterministic: no clock, no randomness, work budgets
// only (small <=30: 20,000 / medium <=50: 150,000 / big: 30,000 line solves).
// Always emits a valid-format grid for every instance (unknowns as '.').
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Grid cells: 0 = unknown, 1 = filled, -1 = empty.
type Grid = Int8Array[];
type Clues = number[][];
type Puzzle = { W: number; H: number; rowClues: Clues; colClues: Clues };
type Status = 'solved' | 'stuck' | 'contradiction';
type State = { work: number; budget: number };

const INPUT = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Prefix count of empty (-1) cells: pe[i] = empties in s[0..i).
function emptyPrefix(s: Int8Array): Int32Array {
  const pe = new Int32Array(s.length + 1);
  for (let i = 0; i < s.length; i++) pe[i + 1] = pe[i] + (s[i] === -1 ? 1 : 0);
  return pe;
}

// fit[i][j] = the first j blocks fit inside cells [0..i).
//   fit[i][0]: no block yet, so every cell so far must not be filled.
//   fit[i][j]: either cell i-1 stays empty, or block j-1 ends exactly at i
//   (block cells contain no empty cell, and the cell before the block —
//   unless the block starts the line — is empty and the earlier blocks fit).
function fitTable(s: Int8Array, c: number[], pe: Int32Array): Uint8Array[] {
  const n = s.length, k = c.length;
  const fit: Uint8Array[] = [];
  for (let i = 0; i <= n; i++) fit.push(new Uint8Array(k + 1));
  fit[0][0] = 1;
  for (let i = 1; i <= n; i++) {
    fit[i][0] = (fit[i - 1][0] && s[i - 1] !== 1) ? 1 : 0;
    for (let j = 1; j <= k; j++) {
      let v = (fit[i - 1][j] && s[i - 1] !== 1) ? 1 : 0;
      if (!v) {
        const len = c[j - 1];
        if (i >= len && pe[i] - pe[i - len] === 0) {
          if (i - len === 0) { if (j === 1) v = 1; }
          else if (s[i - len - 1] !== 1 && fit[i - len - 1][j - 1]) v = 1;
        }
      }
      fit[i][j] = v;
    }
  }
  return fit;
}

// Exact line solver. Returns the forced cells (0 = still unknown) or null
// when the line contradicts its clue. A cell is forced filled when some
// placement covers it and no placement leaves it empty, and vice versa.
function lineSolve(s: Int8Array, c: number[]): Int8Array | null {
  const n = s.length, k = c.length;
  const pe = emptyPrefix(s);
  const fwd = fitTable(s, c, pe);
  if (!fwd[n][k]) return null;
  // Suffix table via the reversed line: rev[i][j] = the last j blocks fit
  // inside the last i cells. So "blocks j..k-1 fit in cells [p..n)" is
  // rev[n - p][k - j].
  const rs = new Int8Array(n);
  for (let i = 0; i < n; i++) rs[i] = s[n - 1 - i];
  const rc = c.slice().reverse();
  const rev = fitTable(rs, rc, emptyPrefix(rs));

  const out = new Int8Array(n);
  // Mark every cell covered by at least one legal placement of some block.
  const diff = new Int32Array(n + 1);
  for (let j = 0; j < k; j++) {
    const len = c[j];
    for (let t = 0; t + len <= n; t++) {
      const pre = t === 0 ? j === 0 : (s[t - 1] !== 1 && fwd[t - 1][j]);
      if (!pre) continue;
      if (pe[t + len] - pe[t] !== 0) continue; // block must hold no empty cell
      const e = t + len;
      const suf = e === n ? j === k - 1 : (s[e] !== 1 && rev[n - e - 1][k - j - 1]);
      if (!suf) continue;
      diff[t]++; diff[e]--;
    }
  }
  let run = 0;
  for (let p = 0; p < n; p++) {
    run += diff[p];
    if (s[p] !== 0) continue;
    const canFill = run > 0;
    let canEmpty = false;
    for (let j = 0; j <= k; j++) {
      if (fwd[p][j] && rev[n - p - 1][k - j]) { canEmpty = true; break; }
    }
    if (canFill && !canEmpty) out[p] = 1;
    else if (canEmpty && !canFill) out[p] = -1;
  }
  return out;
}

function cloneGrid(g: Grid): Grid { return g.map((row) => row.slice()); }

function copyGrid(dst: Grid, src: Grid): void {
  for (let y = 0; y < dst.length; y++) dst[y].set(src[y]);
}

function isSolved(g: Grid): boolean {
  for (const row of g) for (const v of row) if (v === 0) return false;
  return true;
}

// Dirty-flag propagation: solve dirty rows, then dirty columns, repeat
// while anything changed. A line that is already fully known is skipped
// (costs no work) — its clue is checked by the final verify instead.
// Each lineSolve counts 1 work unit, charged BEFORE solving; over budget
// returns 'stuck' so the caller gives up on this instance.
function propagate(g: Grid, P: Puzzle, st: State, dirtyR: Uint8Array, dirtyC: Uint8Array): Status {
  const { W, H, rowClues, colClues } = P;
  let changed = true;
  while (changed) {
    changed = false;
    for (let y = 0; y < H; y++) {
      if (!dirtyR[y]) continue;
      dirtyR[y] = 0;
      let unknown = 0;
      for (let x = 0; x < W; x++) if (g[y][x] === 0) unknown++;
      if (unknown === 0) continue;
      st.work++;
      if (st.work > st.budget) return 'stuck';
      const r = lineSolve(g[y], rowClues[y]);
      if (r === null) return 'contradiction';
      for (let x = 0; x < W; x++) {
        if (g[y][x] === 0 && r[x] !== 0) { g[y][x] = r[x]; dirtyC[x] = 1; changed = true; }
      }
    }
    for (let x = 0; x < W; x++) {
      if (!dirtyC[x]) continue;
      dirtyC[x] = 0;
      let unknown = 0;
      for (let y = 0; y < H; y++) if (g[y][x] === 0) unknown++;
      if (unknown === 0) continue;
      st.work++;
      if (st.work > st.budget) return 'stuck';
      const col = new Int8Array(H);
      for (let y = 0; y < H; y++) col[y] = g[y][x];
      const r = lineSolve(col, colClues[x]);
      if (r === null) return 'contradiction';
      for (let y = 0; y < H; y++) {
        if (g[y][x] === 0 && r[y] !== 0) { g[y][x] = r[y]; dirtyR[y] = 1; changed = true; }
      }
    }
  }
  // Fully-known lines were skipped above, so a grid with no unknowns left
  // is solved only if every line actually matches its clue.
  if (!isSolved(g)) return 'stuck';
  return verifyGrid(g, P) ? 'solved' : 'contradiction';
}

// Does a finished line's run-lengths equal its clue?
function lineMatches(line: Int8Array, clue: number[]): boolean {
  const runs: number[] = [];
  let run = 0;
  for (const v of line) {
    if (v === 1) run++;
    else if (run > 0) { runs.push(run); run = 0; }
  }
  if (run > 0) runs.push(run);
  if (runs.length !== clue.length) return false;
  for (let i = 0; i < runs.length; i++) if (runs[i] !== clue[i]) return false;
  return true;
}

function verifyGrid(g: Grid, P: Puzzle): boolean {
  const { W, H, rowClues, colClues } = P;
  for (let y = 0; y < H; y++) if (!lineMatches(g[y], rowClues[y])) return false;
  const col = new Int8Array(H);
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) col[y] = g[y][x];
    if (!lineMatches(col, colClues[x])) return false;
  }
  return true;
}

// One assumption trial: clone, set the cell, propagate with only that
// cell's row and column dirty.
function trial(g: Grid, P: Puzzle, st: State, y: number, x: number, v: number): { grid: Grid; status: Status } {
  const t = cloneGrid(g);
  t[y][x] = v;
  const dirtyR = new Uint8Array(P.H); dirtyR[y] = 1;
  const dirtyC = new Uint8Array(P.W); dirtyC[x] = 1;
  return { grid: t, status: propagate(t, P, st, dirtyR, dirtyC) };
}

// Probing: for each unknown cell, try it filled and empty.
//   - one side solves -> adopt it, done.
//   - one side contradicts -> the other side is forced, adopt and keep going.
//   - both contradict -> the puzzle as assumed is impossible.
//   - both stuck -> force every cell the two trials agree on, re-propagate.
// A change does NOT restart the pass: the scan continues at the next cell
// and a fresh full pass runs only if the pass moved anything.
function probe(g: Grid, P: Puzzle, st: State): Status {
  const { W, H } = P;
  const allRows = (): Uint8Array => { const a = new Uint8Array(H); a.fill(1); return a; };
  const allCols = (): Uint8Array => { const a = new Uint8Array(W); a.fill(1); return a; };
  let s = propagate(g, P, st, allRows(), allCols());
  if (s !== 'stuck') return s;
  let moved = true;
  while (moved) {
    moved = false;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (g[y][x] !== 0) continue;
        if (st.work > st.budget) return 'stuck';
        const a = trial(g, P, st, y, x, 1);
        if (a.status === 'solved') { copyGrid(g, a.grid); return 'solved'; }
        const b = trial(g, P, st, y, x, -1);
        if (st.work > st.budget) return 'stuck';
        if (b.status === 'solved' && a.status === 'contradiction') { copyGrid(g, b.grid); return 'solved'; }
        if (a.status === 'contradiction' && b.status === 'contradiction') return 'contradiction';
        let changed = false;
        if (a.status === 'contradiction') { copyGrid(g, b.grid); changed = true; }
        else if (b.status === 'contradiction') { copyGrid(g, a.grid); changed = true; }
        else {
          for (let yy = 0; yy < H; yy++) {
            for (let xx = 0; xx < W; xx++) {
              if (g[yy][xx] === 0 && a.grid[yy][xx] !== 0 && a.grid[yy][xx] === b.grid[yy][xx]) {
                g[yy][xx] = a.grid[yy][xx]; changed = true;
              }
            }
          }
          if (changed) {
            const s2 = propagate(g, P, st, allRows(), allCols());
            if (s2 !== 'stuck') return s2;
          }
        }
        if (changed) moved = true;
      }
    }
  }
  return isSolved(g) ? 'solved' : 'stuck';
}

// First unknown cell of the row or column with the fewest unknowns.
function branchCell(g: Grid, P: Puzzle): [number, number] | null {
  const { W, H } = P;
  let best: [number, number] | null = null;
  let bestN = Infinity;
  for (let y = 0; y < H; y++) {
    let n = 0, fx = -1;
    for (let x = 0; x < W; x++) if (g[y][x] === 0) { n++; if (fx < 0) fx = x; }
    if (n > 0 && n < bestN) { bestN = n; best = [fx, y]; }
  }
  for (let x = 0; x < W; x++) {
    let n = 0, fy = -1;
    for (let y = 0; y < H; y++) if (g[y][x] === 0) { n++; if (fy < 0) fy = y; }
    if (n > 0 && n < bestN) { bestN = n; best = [x, fy]; }
  }
  return best;
}

// Probe, then branch on one cell (filled first, then empty) until solved,
// contradicted, or out of work budget.
function dfs(g: Grid, P: Puzzle, st: State): Grid | null {
  const s = probe(g, P, st);
  if (st.work > st.budget) return null;
  if (s === 'contradiction') return null;
  if (s === 'solved') return g;
  const cell = branchCell(g, P);
  if (!cell) return null;
  const [bx, by] = cell;
  for (const v of [1, -1]) {
    const t = cloneGrid(g);
    t[by][bx] = v;
    const r = dfs(t, P, st);
    if (r) return r;
    if (st.work > st.budget) return null;
  }
  return null;
}

// Work budget by puzzle size: big instances are hopeless inside the wall,
// so they get a token budget only.
function budgetFor(P: Puzzle): number {
  const m = Math.max(P.W, P.H);
  return m <= 30 ? 20000 : m <= 50 ? 150000 : 30000;
}

function solve(P: Puzzle): Grid {
  const g: Grid = [];
  for (let y = 0; y < P.H; y++) g.push(new Int8Array(P.W));
  const st: State = { work: 0, budget: budgetFor(P) };
  return dfs(g, P, st) ?? g;
}

function parseClue(line: string): number[] {
  const t = line.trim();
  return t === '0' ? [] : t.split(/\s+/).map(Number);
}

for (const id of readdirSync(INPUT).sort()) {
  const lines = readFileSync(INPUT + '/' + id + '/puzzle.txt', 'utf8').split('\n');
  const [W, H] = lines[0].split(' ').map(Number);
  const P: Puzzle = {
    W, H,
    rowClues: lines.slice(1, 1 + H).map(parseClue),
    colClues: lines.slice(1 + H, 1 + H + W).map(parseClue),
  };
  const g = solve(P);
  const out = g.map((row) => {
    let s = '';
    for (const v of row) s += v === 1 ? '#' : '.';
    return s;
  }).join('\n') + '\n';
  mkdirSync(OUTPUT + '/' + id, { recursive: true });
  writeFileSync(OUTPUT + '/' + id + '/solution.txt', out);
}
