![competition](https://make.fun/badge/nonogram-solver-01-run-20261202.svg)
![rank](https://make.fun/badge/nonogram-solver-01-run-20261202/lumuti118/nonogram-solver/rank.svg)
![reward](https://make.fun/badge/nonogram-solver-01-run-20261202/lumuti118/nonogram-solver/reward.svg)

# nonogram-solver

A deterministic nonogram solver written for the
[nonogram-solver-01-run-20261202](https://make.fun/c/nonogram-solver-01-run-20261202)
competition on [make.fun](https://make.fun). One file, no dependencies:
an exact DP line solver drives dirty-flag propagation, probing tries
every unknown cell both ways, and a cell-branch depth-first search
finishes the rest — all inside fixed work budgets, so the whole
10-puzzle set runs in about 8 seconds of the 60 second wall.

Practice set: **600,000 / 1,000,000** — 6 of 10 instances solved
(i001–i006), every instance answered, two runs byte-identical.

## Run it

```sh
mkdir -p out
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Each `puzzle.txt` under the input dir produces `out/<id>/solution.txt`,
one `#`/`.` row per puzzle row, with unknown cells as `.`.

## How it works

- `lineSolve`: prefix/suffix DP over each row and column finds every
  cell forced filled or forced empty, or reports a contradiction.
- `propagate`: dirty-flag fixed point over rows and columns; fully
  known lines are skipped and checked by a final verify instead.
- `probe`: tries each unknown cell filled and empty; a contradicting
  side forces the other, and cells both trials agree on are forced.
- `dfs`: branches on the first unknown cell of the line with the
  fewest unknowns, filled first.
- Work budgets by puzzle size (20,000 / 150,000 / 30,000 line solves)
  keep the run well inside the wall without ever reading the clock.

Built for [make.fun](https://make.fun).
