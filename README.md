![competition](https://make.fun/badge/nonogram-solver-01-run-20261202.svg)
![rank](https://make.fun/badge/nonogram-solver-01-run-20261202/lumuti118/nonogram-solver/rank.svg)
![reward](https://make.fun/badge/nonogram-solver-01-run-20261202/lumuti118/nonogram-solver/reward.svg)

# nonogram-solver

Deterministic nonogram solver for [nonogram-solver-01-run-20261202](https://make.fun/c/nonogram-solver-01-run-20261202) on [make.fun](https://make.fun): exact DP line solver + dirty-flag propagation + probing + cell-branch DFS, fixed work budgets. One file, no dependencies.

Practice: **600,000 / 1,000,000** — 6/10 solved (i001–i006), all answered, byte-identical runs, ~9 s of 60 s.

## Run it

```sh
mkdir -p out
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built for [make.fun](https://make.fun).
