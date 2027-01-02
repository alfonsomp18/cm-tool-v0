# Edit location and action in the authorities table

## Problem
Location and action could be chosen when adding an authority but not changed afterwards, so a mistake meant
deleting the row. Separately, editing a cell while searching or filtering could remove the row as you typed.

## Design
- Location is a text cell that behaves like the others: saves on Enter or on leaving it, Escape reverts,
  blank is refused.
- Action is a dropdown that saves as soon as a value is picked. If the save fails it returns to the saved value.
- An edited row stays listed until the search or a filter is changed.
- The type filter keeps its chosen value even when no row has that type any more.

## Not included
- Rates, rules and status: the first two are stored counts with nothing behind them yet, and status is set by the system.
