# Messkonzept 8 Cost Card

A dashboard card for Home Assistant that shows the **electricity costs of a two-meter cascade with two tariffs**: what the heat pump and the household cost, what the PV system saved and what the feed-in earned – per day, month or year.

*Deutsch: [README.de.md](README.de.md)* · Sister card for the power flow: [messkonzept8-card](https://github.com/orohde/messkonzept8-card) · Website: [worldgate.de](https://worldgate.de/en/home-assistant-en/)

![A month of electricity costs by tariff, with what the PV system contributed](docs/card-en.png)

## Why?

In a cascade ("Messkonzept 8" in Germany) two meters sit one behind the other, and often each has its own supply contract:

```
grid ── Z1 ──┬── heat pump             → heat pump tariff, energy = Z1 − Z2
             └── Z2 ──┬── PV, battery
                      └── household    → household tariff, energy = Z2
```

Home Assistant's Energy dashboard knows one price per grid connection. This card calculates with both – and only needs the meter readings you already have.

## What it shows

- **Electricity costs** for the period, split into heat pump, household and standing charges, each with energy and price.
- **Refunds** as rows of their own: power somebody else pays for, such as an employer for the company car's wallbox.
- **What PV contributed:** self-consumed power in the household, own power used by the heat pump, and the feed-in, each in kilowatt hours and money.
- **History as bars:** costs per hour, day or month, stacked by tariff.
- **Key figures:** real price per kilowatt hour (everything paid divided by the grid import), costs without PV, the bottom line.
- **Price history:** prices with a "valid from" date, so a price change or a new supplier is calculated correctly for every day – also months and years back.
- **Comparison with last year** for months and years: as a key figure ("last year to date") and as a line on every bar.
- **Credits** such as a sign-up bonus as rows of their own.
- **Meter check:** implausible jumps (a meter drops to 0 for a moment and jumps back) are left out and named; a meter that has stopped delivering values is pointed out.
- Optionally a **forecast** to the end of the month or year – following last year's course where there is one.
- A **switch** for day / month / year and arrows to browse earlier periods.
- Tapping a row opens the history of the related meter.
- German and English, following the language set in Home Assistant.
- A visual editor – no YAML required.

## Requirements

The card reads from Home Assistant's **long-term statistics**. Every meter must therefore be a sensor with `state_class: total` or `total_increasing` – the same condition as for the Energy dashboard. It needs meter readings, not momentary power:

| Register | Used for |
|---|---|
| Z1 import | total grid import |
| Z1 export | feed-in to the grid |
| Z2 import | grid power used by the household |
| Z2 export | surplus leaving the household through Z2 |
| PV production | self-consumed power |

Z1 import and Z2 import alone are enough for the cost side; the other three are only needed for the PV side.

## Installation

### Marketplace (Home Assistant 2026.11 and later) or HACS

[![Open in Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=orohde&repository=messkonzept8-cost-card&category=plugin)

1. Open **Settings → Marketplace** (older versions: HACS).
2. Choose **Add from link** (HACS: *Custom repositories*) and enter `orohde/messkonzept8-cost-card`, type *Dashboard*.
3. Install **Messkonzept 8 Cost Card** and reload the browser.

### By hand

1. Copy `messkonzept8-cost-card.js` to `/config/www/`.
2. Under **Settings → Dashboards → Resources** add `/local/messkonzept8-cost-card.js?v=1` as a *JavaScript module*.
3. Increase the number after `?v=` after every update, otherwise the browser keeps the old file for up to a month.

Then add the **Messkonzept 8 – Costs** card to a dashboard. In a sections view it looks best in a section spanning two columns; from about 620 px, costs and PV sit side by side.

## Configuration

Everything can be set in the visual editor. As YAML:

```yaml
type: custom:messkonzept8-cost-card
period: month                              # day, month or year when opened
z1:
  import: sensor.z1_import                 # meter reading in kWh
  export: sensor.z1_export
z2:
  import: sensor.z2_import
  export: sensor.z2_export
heat_pump:
  supplier: Supplier A                     # optional, shown next to the name
  price_entity: input_number.price_hp      # energy price from a helper …
  base_fee: 9.50                           # standing charge per month
household:
  supplier: Supplier B
  price: 0.329                             # … or as a fixed number per kWh
  base_fee: 13.90
  yearly_fee: 48                           # e.g. metering
feed_in:
  price: 0.0786                            # compensation per kWh
pv:
  energy: sensor.pv_production
refunds:                                   # optional, as many as needed
  - name: Company car wallbox
    energy: sensor.wallbox_energy          # meter reading in kWh
    price: 0.31                            # refund per kWh
    icon: mdi:ev-station
credits:                                   # optional: one-off credits
  - name: Sign-up bonus
    date: "2026-03-01"
    amount: 75
```

### Prices

Every price can be a **fixed number** or come from a **sensor or helper** (`…_entity`). The latter is more convenient: when the price changes, adjusting the helper is enough.

- Fixed numbers are in the main currency per kWh, so `0.329` for 32.9 ct.
- For sensors and helpers the unit decides: `ct/kWh` is divided by 100, everything else counts as main currency per kWh.

### Price history

If a price changes – or the supplier – enter the prices with the day from which they apply. The card then uses the right price for every hour or day, also for periods in the past:

```yaml
household:
  supplier: Supplier B
  prices:
    - from: "2025-09-13"
      price: 0.23
      base_fee: 16.29
    - from: "2026-12-01"                   # new supplier
      price: 0.3314
      base_fee: 14.02
```

- An entry applies from its day until the next one; the newest one applies until you add another. Future prices can be entered in advance.
- Each entry may contain `price`, `base_fee` and `yearly_fee`; a value left out is taken from the entry before.
- Before the first entry, `price` / `price_entity` and the other plain options apply.
- `feed_in` knows a price history as well (only `price`).
- The price shown next to a row is the average over the period, weighted by energy.

### Prices from a tariff sensor

Instead of listing the prices in the card, a tariff can point to a sensor that carries the price history as an attribute – for example one from a small integration where the prices are kept in one place for all cards:

```yaml
heat_pump:
  tariff: sensor.tariff_heat_pump_energy_price
```

- The sensor's state is the energy price valid today (per kWh, as with `price_entity`).
- Its attribute `prices` is a list of `from`, `price`, `base_fee`, `yearly_fee` and optionally `supplier`, as in the price history above; it replaces the card's own `prices`.
- An optional attribute `credits` (list of `date`, `name`, `amount`) is added to the card's credits.
- `supplier` is taken from the sensor unless you set one in the card.
- Works for `heat_pump`, `household` and `feed_in`.

### Existing cost counters

Without a price history the card calculates energy × **today's** price. If you already have cost counters – for example those the Energy dashboard creates per grid source (`sensor.…_cost`, `sensor.…_compensation`) – you can enter them; the card then uses their statistics instead of calculating:

| Option | Replaces |
|---|---|
| `heat_pump.cost`, `household.cost` | energy × the tariff's energy price |
| `feed_in.compensation` | feed-in × compensation |
| `fees.entity` | the prorated standing charges of both tariffs |
| `amount` in a refund | refunded energy × rate |

### All options

| Option | Default | Meaning |
|---|---|---|
| `title` | – | Title |
| `period` | `month` | Period when opened: `day`, `month`, `year` |
| `z1.import`, `z1.export` | – | Registers at the grid connection |
| `z2.import`, `z2.export` | – | Registers at the household meter |
| `heat_pump.*`, `household.*` | | `name`, `supplier`, `icon`, `tariff`, `price` / `price_entity`, `base_fee` / `base_fee_entity`, `yearly_fee` / `yearly_fee_entity`, `cost` |
| `feed_in.*` | | `name`, `tariff`, `price` / `price_entity`, `compensation` |
| `pv.energy` | – | Meter reading of the PV production |
| `fees.name`, `fees.entity` | `Standing charges` | Name of the row; existing counter for all fixed costs |
| `heat_pump.prices`, `household.prices` | `[]` | Price history: list of `from`, `price`, `base_fee`, `yearly_fee` |
| `feed_in.prices` | `[]` | Price history of the compensation: list of `from`, `price` |
| `refunds` | `[]` | List of `name`, `energy`, `price` / `price_entity`, `amount`, `icon` |
| `credits` | `[]` | List of `name`, `date`, `amount`, `icon` |
| `show_pv` | `true` | Show the PV side |
| `show_chart` | `true` | Show the bars |
| `show_stats` | `true` | Show the key figures |
| `show_compare` | `true` | Compare months and years with last year |
| `show_forecast` | `false` | Forecast to the end of the current month or year |
| `max_power` | `60` | Largest plausible power in kW; above it a meter value counts as a jump |
| `currency` | as in Home Assistant | Currency, e.g. `EUR` |
| `colors` | | `heat_pump`, `household`, `fees`, `pv`, `export`, `refund` as hex values |

## How it is calculated

For the selected period the card fetches the **increase** of every register from the long-term statistics (the same source as the Energy dashboard, accurate to five minutes). From that:

**Grid power per tariff**

- Household = Z2 import.
- Heat pump = Z1 import − Z2 import. Everything that enters the house through Z2 has passed Z1 first; the rest of Z1 stayed with the heat pump.
- Costs = energy × the tariff's energy price (or the existing cost counter). With a price history each hour or day gets the price valid then.

**Standing charges**

- Monthly charge plus one twelfth of the yearly costs, for both tariffs together, day by day: each day gets its share of the month. On the 15th of a 30-day month half of it is shown, at the end of the month the full amount. A price change in the middle of a month is taken into account.

**Credits**

- A credit counts in the period that contains its date. It appears with a minus below the costs, lowers the real price and the bottom line, but not "paid".

**Refunds**

- Refund = increase of the given meter × rate per kWh (or the existing refund counter). The row appears with a minus below the costs. The large "paid" figure remains what the suppliers charge; refunds are only deducted in the bottom line.

**What PV contributed**

- Feed-in = Z1 export, times the compensation.
- Heat pump from own power = Z2 export − Z1 export. What the household pushes back through Z2 and does not arrive at the grid connection was used by the heat pump. Saving = this energy × the heat pump's energy price.
- Self-consumed in the household = PV production − Z2 export. Saving = this energy × the household's energy price.
- Benefit = both savings + feed-in revenue.

**Key figures**

- Real price = (everything paid − credits) ÷ Z1 import.
- Without PV = paid + savings. This is what the same consumption would have cost from the grid.
- Bottom line = paid − refunds − credits − feed-in revenue.

**Last year**

- Months and years are compared with the same period one year earlier; for the running period up to the same day and time ("last year to date"). Last year's costs are calculated the same way, with the prices valid then.
- The comparison only appears when the grid meters already counted for the whole of last year's period. The line on each bar shows last year's costs for that hour, day or month.

**Forecast** (`show_forecast: true`)

- Paid so far + what last year still came after today, at the prices that will apply + the remaining standing charges.
- Without last year's data the card extrapolates linearly from the elapsed share of the period and says so.

**Meter check**

- A value above `max_power` × the length of the interval (60 kW for an hour, 24 times that for a day; twice that in money for cost counters), or a drop of more than 1 kWh, counts as a jump. The interval is left out – of the bars and of the sums – and the card names meter, day and value. The real consumption of that interval cannot be separated from the jump, so it is missing as well.
- In the running period the card points out a meter that has delivered no values for more than three hours (day view) or two days (month and year).

A few honest remarks:

- The saving is a calculation, not a measurement: it assumes the self-consumed power would otherwise have come from the grid at the energy price valid then (without a price history: today's).
- With a battery, "self-consumed in the household" includes what is lost while charging and discharging – PV produced it, and it never left the household.
- If a meter only has statistics from the middle of the period – because it is new, for example – the card calculates **all** meters from that day on and says so. Otherwise a full year of PV production would be set against three months of meter readings. Refunds are exempt: a wallbox may be younger than the rest.
- If a meter only counts whole kilowatt hours, short periods (hours, single days) jump accordingly.
- The bars only show the energy prices; the standing charges would be the same base on every day.
- Day and month boundaries are those of the browser's clock. If it runs in a different time zone than Home Assistant, the bars shift.

## Notes

- The card loads when opened and then every five minutes; Home Assistant itself updates the statistics every five minutes.
- It has no dependencies and needs no build step: a single JavaScript file.

## License

MIT – see [LICENSE](LICENSE).
