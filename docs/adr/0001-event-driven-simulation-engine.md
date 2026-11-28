# Event-driven simulation engine, not per-level formulas

The tool computes its numbers by simulating a player: it jumps time forward to the moment the next Level becomes affordable, buys it, and repeats until the Big goal. For one Generator this gives the same numbers as the closed-form formulas (Cost = Base cost × Growth rate^(Level−1), Time to next upgrade = Cost ÷ Production), but the same engine also has to handle several Generators competing for the same Currency (v2), Prestige (v3) and an AI player that chooses what to buy. Per-level formulas cannot do those, so the engine would have been rewritten later.

## Consequences

- Each chart still shows its closed-form formula next to it, because the tool is also for learning the math. The simulation is checked against those formulas in tests.
