# PlayData · Northwest Arkansas

PlayData is a static site for interactive data stories. Its first story follows Northwest Arkansas population growth over ten elapsed years, from July 1, 2015 to July 1, 2025.

## Run and maintain

Open `index.html` in a browser. There are no dependencies, build steps, API keys, or network calls required to render the chart. Keep `index.html`, `chart.js`, and `nwa-population.csv` together at the site root. Serve the same directory on any static host. For a data update, replace the CSV and the matching CSV snapshot in `chart.js`, then review the date ranges, chart ticks, and headline figures in both site files.

## Interaction and visual design

- The landing view combines an editorial headline, a regional population statistic, and a dark green chart with high-contrast lime marks. The page stacks at narrow widths.
- The population chart uses year on the horizontal axis and residents on the vertical axis. Eleven July 1 estimates cover ten elapsed years. The labeled 450,000–650,000 scale focuses on the observed range. Line segments connect observations without smoothing.
- The migration chart uses the year ending June 30 on the horizontal axis and net migrants on a zero-based vertical axis. Each bar is a full 12-month period. The selected bar reveals the net domestic and international estimates.
- Play reveals observations in order. Pause leaves the full series visible at the selected year. Pointer input and the native year slider select individual observations. The slider supports keyboard commands and announces its value. Reduced-motion mode keeps the full chart visible during year-by-year playback.
- A text readout, expandable data table, and downloadable CSV provide access to values independently of the plotted marks.

## Data and calculation

| Display series | Source | Reproduction |
| --- | --- | --- |
| 2015–2019 population | [Arkansas Intercensal County Population Estimates](https://www2.census.gov/programs-surveys/popest/tables/2010-2020/intercensal/county/co-est2020int-pop-05.xlsx) | Sum the July 1 estimates for Benton (05007), Madison (05087), and Washington (05143) counties for each year. |
| 2020–2025 population | [Census Vintage 2025 metro estimates and components CSV](https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/metro/totals/cbsa-est2025-alldata.csv) | Use the metro total row for CBSA 22220 and columns `POPESTIMATE2020` through `POPESTIMATE2025`. The three county components sum to the metro estimate for each year. |
| 2021–2025 net migration | [Vintage 2025 metro data dictionary](https://www2.census.gov/programs-surveys/popest/technical-documentation/file-layouts/2020-2025/CBSA-EST2025-ALLDATA.pdf) | Read `NETMIG`, `DOMESTICMIG`, and `INTERNATIONALMIG` by year from the same metro CSV. Omit the partial April–June 2020 period. Blank migration values indicate years outside the displayed series. |

Each series uses the present-day three-county metro geography throughout. Net migration is the balance of arrivals and departures. Total population change also includes births, deaths, and a Census residual. The migration totals are estimates of net movement rather than gross arrivals.

- Population increase = 622,177 − 492,646 = 129,531.
- Percent growth = 129,531 ÷ 492,646 ≈ 26.3%.
- Five-year net migration = 10,979 + 12,325 + 10,073 + 13,274 + 11,696 = 58,347.
