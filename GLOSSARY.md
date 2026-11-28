# RTG Idle Balancer

A tool for balancing idle/incremental games: it shows how costs, production and time grow as a player buys upgrades, and how long the player takes to reach the game's big goal.

## Language

### Economy

**Currency**:
The single resource the player earns over time and spends on upgrades.
_Avoid_: Money, coins, gold (use the game's own name only in the game, not in the tool)

**Generator**:
A thing that produces Currency every second, and gets stronger as its Level rises.
_Avoid_: Building, producer, worker, lumberjack

**Level**:
How many times a Generator has been upgraded. Buying one Level is the only kind of purchase.
_Avoid_: Owned, count, amount, rank

**Cost**:
The Currency price of the next Level of a Generator. It grows by the Growth rate with every Level.
_Avoid_: Price, upgrade price

**Base cost**:
The Cost of a Generator's first Level.

**Growth rate**:
The multiplier applied to Cost for each Level (for example 1.15 means each Level costs 15% more than the last).
_Avoid_: Cost multiplier, exponent, ratio

**Production**:
The Currency a Generator makes per second at its current Level.
_Avoid_: Income, yield, rate (alone)

**Milestone**:
A Level at which a Generator's Production is multiplied (for example ×2 at Levels 25, 50 and 100).
_Avoid_: Bonus level, breakpoint, tier

**Prestige**:
Resetting progress to zero in exchange for a permanent bonus that makes the next run faster.
_Avoid_: Rebirth, ascension, reset (alone)

**Bulk buy**:
Buying several Levels of one Generator in a single purchase (×10, or as many as the player can afford).
_Avoid_: Multi-buy, buy max (as a term)

### Goals and timing

**Total earned**:
All the Currency the player has ever earned, including what was already spent.
_Avoid_: Lifetime currency, score

**Big goal**:
The Total earned that counts as finishing the game's main challenge (for example one million trees chopped).
_Avoid_: Target, win condition, held balance

**Time to next upgrade**:
How long the player waits, from buying one Level, until they can afford the next one.
_Avoid_: Wait time, cooldown

**Payback**:
How long a Level takes to earn back its own Cost through the Production it adds. A lower Payback means a better buy.
_Avoid_: ROI, efficiency, return
