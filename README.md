# Future Systems Lab

Three interactive experiments in energy storage, industrial monitoring and autonomous navigation. Built with JavaScript and SVG, with no build step, external API or tracking. The examples use synthetic data. Pasted readings stay in your browser.

| Project | Decision | Method |
|---|---|---|
| [Solar battery optimizer](https://vamshireddypakala12.github.io/future-systems-lab/#grid) | When should a battery charge? | Finite-horizon dynamic programming |
| [Machine fault detector](https://vamshireddypakala12.github.io/future-systems-lab/#sensor) | Is this a transient spike or persistent drift? | Median absolute deviation and persistence |
| [Mars rover planner](https://vamshireddypakala12.github.io/future-systems-lab/#rover) | When is a detour worthwhile? | A* with alternative cost functions |

## Reproduce the experiments

Open index.html in a modern browser. Run the tests with Node.js 20 or newer from the repository root.

~~~sh
node --test tests.js
~~~

### Solar battery optimizer

At 10 kWh capacity, 8 kW peak solar and 55 cents per evening kWh, the simulated daily bill drops from €19.10 to €13.48. Set capacity to zero to verify the baseline.

The solver works backward from an empty battery at midnight. For every hour and charge level, it tries each feasible next level and minimizes the current import bill plus the remaining cost. It then follows the stored decisions forward. Storage changes in whole kWh, up to three per hour. Charge and discharge each retain 95%. The model assumes perfect forecasts and free curtailment. It does not estimate payback or degradation.

### Machine fault detector

Compare the single spike at persistence 1 and 3. Then try gradual drift. The first 20 points provide a fixed reference to avoid adapting to a developing problem. The detector flags consecutive absolute deviations beyond the selected multiple of scaled MAD. A constant baseline cannot estimate noise and produces a validation message.

Paste 24–500 comma- or whitespace-separated readings in mm/s without headers. Use a known healthy reference period. A flagged sample warrants investigation, and does not identify a fault cause or predict remaining life.

### Mars rover planner

With seed 7 the energy-aware route uses 57 simulated units compared with 88 for a shortest path. Switch the route priority to compare step counts. The terrain is a repeatable 24 × 14 grid with blocked craters. A* uses Manhattan distance because each legal move costs at least one unit. Some seeds have no solution. The planner ignores slopes, turning costs and uncertainty in terrain sensing.

## Code map

- [models.js](models.js) contains the algorithms and deterministic scenario generator.
- [app.js](app.js) connects the controls to metrics and SVG charts.
- [tests.js](tests.js) checks energy conservation, reference cases, alert timing, unreachable targets and route comparisons across 50 maps.
- [index.html](index.html) contains the responsive layout and styling.

[Pakala Sai Vamshi · Portfolio](https://vamshireddypakala12.github.io/portfolio/)
