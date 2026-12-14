/*
 * Messkonzept 8 Cost Card for Home Assistant
 *
 * Electricity costs for a cascaded two-meter setup with two tariffs
 * (German "Messkonzept 8" / Kaskadenmessung):
 *   grid ── Z1 ──┬── heat pump            -> tariff A, energy = Z1 − Z2
 *                └── Z2 ──┬── PV, battery
 *                         └── household   -> tariff B, energy = Z2
 *
 * The card reads the meter registers from Home Assistant's long-term
 * statistics and shows, per day, month or year: what each tariff cost,
 * what the PV system saved and what the feed-in earned.
 *
 * License: MIT
 */

const VERSION = "2026.12.04";

const PERIODS = ["day", "month", "year"];
const REFRESH_MS = 5 * 60 * 1000;

const DEFAULTS = {
  title: "",
  period: "month",
  currency: "",
  show_pv: true,
  show_chart: true,
  show_stats: true,
  z1: {},
  z2: {},
  heat_pump: { icon: "mdi:heat-pump" },
  household: { icon: "mdi:home-lightning-bolt" },
  feed_in: { icon: "mdi:transmission-tower-export" },
  pv: { icon: "mdi:solar-power" },
  fees: { icon: "mdi:cash-clock" },
  refunds: [],
  colors: {
    heat_pump: "#a45fd6",
    household: "#5fb4e8",
    fees: "#8a8a8a",
    pv: "#ff9800",
    export: "#8353d1",
    refund: "#4db6ac",
  },
};

/* Texte: Deutsch, sonst Englisch */
const I18N = {
  de: {
    day: "Tag", month: "Monat", year: "Jahr", today: "Heute", yesterday: "Gestern",
    heat_pump: "Wärmepumpe", household: "Haushalt", fees: "Grundpreise", feed_in: "Einspeisung", refund: "Erstattung",
    costs: "Stromkosten", paid: "bezahlt", from_grid: "aus dem Netz",
    pv_title: "Was die PV gebracht hat", pv_benefit: "Vorteil",
    own_household: "Im Haushalt selbst genutzt", own_heat_pump: "{name} aus eigenem Strom",
    instead_of: "statt", per_kwh: "/kWh",
    stat_price: "Echter Preis", stat_without_pv: "Ohne PV", stat_net: "Unterm Strich", stat_grid: "Netzbezug",
    chart_day: "Kosten je Stunde", chart_month: "Kosten je Tag", chart_year: "Kosten je Monat",
    chart_note: "Arbeitspreise, ohne Grundpreise",
    loading: "Lade Statistik …",
    since: "Nicht alle Zähler haben für den ganzen Zeitraum Statistik – gerechnet ist ab {date}.",
    prev: "Zurück", next: "Weiter",
    config_missing: "Konfiguration fehlt",
    description: "Stromkosten einer Zählerkaskade mit zwei Tarifen (Messkonzept 8): Wärmepumpe, Haushalt, PV-Ersparnis und Einspeisung je Tag, Monat oder Jahr.",
    labels: {
      title: "Überschrift (optional)",
      period: "Zeitraum beim Öffnen",
      currency: "Währung (leer = wie in Home Assistant)",
      import: "Zählerstand Bezug (kWh)",
      export: "Zählerstand Einspeisung / Rücklieferung (kWh)",
      name: "Bezeichnung",
      supplier: "Lieferant (optional)",
      icon: "Symbol",
      price_entity: "Arbeitspreis: Sensor oder Helfer",
      price: "Arbeitspreis als feste Zahl (je kWh, z. B. 0,3314)",
      base_fee_entity: "Grundpreis je Monat: Sensor oder Helfer",
      base_fee: "Grundpreis je Monat als feste Zahl",
      yearly_fee_entity: "Weitere Kosten je Jahr: Sensor oder Helfer",
      yearly_fee: "Weitere Kosten je Jahr als feste Zahl (z. B. Messstelle)",
      cost: "Fertiger Kostenzähler (optional, hat Vorrang)",
      compensation: "Fertiger Erlöszähler (optional, hat Vorrang)",
      energy: "PV-Erzeugung, Zählerstand (kWh)",
      entity: "Fertiger Zähler für alle Grundpreise (optional, hat Vorrang)",
      show_pv: "PV-Ersparnis und Einspeisung zeigen",
      show_chart: "Verlauf als Balken zeigen",
      show_stats: "Kennzahlen zeigen",
    },
    sec_z1: "Zähler Z1 (Netzanschluss)",
    sec_z2: "Zähler Z2 (Haushalt, dahinter PV und Batterie)",
    sec_heat_pump: "Tarif Wärmepumpe (Z1 − Z2)",
    sec_household: "Tarif Haushalt (Z2)",
    sec_feed_in: "Einspeisung (Z1)",
    sec_pv: "PV-Anlage",
    sec_fees: "Grundpreise",
    sec_display: "Darstellung",
    refund_labels: {
      energy: "Erstattete Menge, Zählerstand (kWh)",
      amount: "Fertiger Erstattungszähler (optional, hat Vorrang)",
      price_entity: "Erstattung je kWh: Sensor oder Helfer",
      price: "Erstattung je kWh als feste Zahl",
    },
    refunds_head: "Erstattungen",
    refunds_hint: "Strom, den jemand anderes bezahlt – etwa der Arbeitgeber für die Ladebox des Dienstwagens. Wird unter den Kosten abgezogen.",
    refund_add: "Erstattung hinzufügen",
    refund_remove: "Entfernen",
  },
  en: {
    day: "Day", month: "Month", year: "Year", today: "Today", yesterday: "Yesterday",
    heat_pump: "Heat pump", household: "Household", fees: "Standing charges", feed_in: "Feed-in", refund: "Refund",
    costs: "Electricity costs", paid: "paid", from_grid: "from the grid",
    pv_title: "What PV contributed", pv_benefit: "Benefit",
    own_household: "Self-consumed in the household", own_heat_pump: "{name} from own power",
    instead_of: "instead of", per_kwh: "/kWh",
    stat_price: "Real price", stat_without_pv: "Without PV", stat_net: "Bottom line", stat_grid: "Grid import",
    chart_day: "Costs per hour", chart_month: "Costs per day", chart_year: "Costs per month",
    chart_note: "Energy prices, without standing charges",
    loading: "Loading statistics …",
    since: "Not all meters have statistics for the whole period – calculated from {date}.",
    prev: "Back", next: "Forward",
    config_missing: "Configuration missing",
    description: "Electricity costs for a two-meter cascade with two tariffs: heat pump, household, PV savings and feed-in per day, month or year.",
    labels: {
      title: "Title (optional)",
      period: "Period when opened",
      currency: "Currency (empty = as in Home Assistant)",
      import: "Meter reading import (kWh)",
      export: "Meter reading export (kWh)",
      name: "Name",
      supplier: "Supplier (optional)",
      icon: "Icon",
      price_entity: "Energy price: sensor or helper",
      price: "Energy price as a fixed number (per kWh, e.g. 0.3314)",
      base_fee_entity: "Standing charge per month: sensor or helper",
      base_fee: "Standing charge per month as a fixed number",
      yearly_fee_entity: "Further costs per year: sensor or helper",
      yearly_fee: "Further costs per year as a fixed number (e.g. metering)",
      cost: "Existing cost counter (optional, takes precedence)",
      compensation: "Existing revenue counter (optional, takes precedence)",
      energy: "PV production, meter reading (kWh)",
      entity: "Existing counter for all standing charges (optional, takes precedence)",
      show_pv: "Show PV savings and feed-in",
      show_chart: "Show history as bars",
      show_stats: "Show key figures",
    },
    sec_z1: "Meter Z1 (grid connection)",
    sec_z2: "Meter Z2 (household, with PV and battery behind it)",
    sec_heat_pump: "Heat pump tariff (Z1 − Z2)",
    sec_household: "Household tariff (Z2)",
    sec_feed_in: "Feed-in (Z1)",
    sec_pv: "PV system",
    sec_fees: "Standing charges",
    sec_display: "Appearance",
    refund_labels: {
      energy: "Refunded energy, meter reading (kWh)",
      amount: "Existing refund counter (optional, takes precedence)",
      price_entity: "Refund per kWh: sensor or helper",
      price: "Refund per kWh as a fixed number",
    },
    refunds_head: "Refunds",
    refunds_hint: "Power somebody else pays for – for example an employer for the company car's wallbox. Deducted below the costs.",
    refund_add: "Add refund",
    refund_remove: "Remove",
  },
};

function langOf(hass) {
  const lang = (hass && hass.locale && hass.locale.language) || document.documentElement.lang || navigator.language || "en";
  return String(lang).toLowerCase().startsWith("de") ? "de" : "en";
}

function merge(config, lang) {
  const tx = I18N[lang] || I18N.en;
  const c = { ...DEFAULTS, ...config };
  for (const key of ["z1", "z2", "heat_pump", "household", "feed_in", "pv", "fees", "colors"]) {
    c[key] = { ...DEFAULTS[key], ...(config[key] || {}) };
  }
  c.colors = hexColors(c.colors, DEFAULTS.colors);
  for (const key of ["heat_pump", "household", "feed_in", "fees"]) {
    if (!c[key].name) c[key].name = tx[key];
  }
  c.refunds = (Array.isArray(config.refunds) ? config.refunds : []).filter((x) => x && typeof x === "object");
  if (!PERIODS.includes(c.period)) c.period = DEFAULTS.period;
  c.tx = tx;
  return c;
}

/* Farben landen in style-Attributen: nur Hex-Werte zulassen, sonst Standard */
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const isHex = (v) => typeof v === "string" && HEX.test(v);
function hexColors(colors, defaults) {
  const out = {};
  for (const [k, v] of Object.entries(colors || {})) {
    if (isHex(v)) out[k] = v;
    else if (defaults[k] !== undefined) out[k] = defaults[k];
  }
  return out;
}

function esc(text) {
  return String(text == null ? "" : text).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
}

/* Anfang und Ende eines Kalenderzeitraums; offset 0 = der laufende, −1 = der davor */
function rangeOf(period, offset, now = new Date()) {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  if (period === "day") return { start: new Date(y, m, d + offset), end: new Date(y, m, d + offset + 1), buckets: 24 };
  if (period === "year") return { start: new Date(y + offset, 0, 1), end: new Date(y + offset + 1, 0, 1), buckets: 12 };
  const start = new Date(y, m + offset, 1);
  const end = new Date(y, m + offset + 1, 1);
  return { start, end, buckets: Math.round((end - start) / 86400000) };
}

/* Wie viele Monate (auch Bruchteile) liegen zwischen zwei Zeitpunkten? */
function monthsBetween(start, end) {
  let months = 0;
  let cur = new Date(start.getFullYear(), start.getMonth(), 1);
  while (cur < end) {
    const next = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
    const from = Math.max(cur, start);
    const to = Math.min(next, end);
    if (to > from) months += (to - from) / (next - cur);
    cur = next;
  }
  return months;
}

const STYLE = `
  :host { display: block; }
  .wrap { padding: 12px 14px 12px; container-type: inline-size; color: var(--primary-text-color, #e1e1e1); }
  .head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 0 2px 10px; }
  .title { font-size: 1.1rem; font-weight: 500; margin-right: auto; }
  .seg { display: inline-flex; border-radius: 999px; padding: 2px; background: var(--secondary-background-color, rgba(255,255,255,0.06)); }
  .seg button, .nav button { font: inherit; border: 0; background: transparent; color: var(--secondary-text-color, #9b9b9b); cursor: pointer; }
  .seg button { padding: 4px 12px; border-radius: 999px; font-size: 0.82rem; }
  .seg button.on { background: var(--card-background-color, #1c1c1c); color: var(--primary-text-color, #e1e1e1); font-weight: 600;
                   box-shadow: 0 0 0 1px var(--divider-color, rgba(255,255,255,0.14)); }
  .nav { display: inline-flex; align-items: center; gap: 2px; font-size: 0.9rem; }
  .nav button { width: 28px; height: 28px; border-radius: 50%; font-size: 1.1rem; line-height: 1; }
  .nav button:hover:not(:disabled) { background: var(--secondary-background-color, rgba(255,255,255,0.06)); }
  .nav button:disabled { opacity: 0.25; cursor: default; }
  .nav .when { min-width: 7.5em; text-align: center; font-weight: 500; font-variant-numeric: tabular-nums; }

  .cols { display: grid; grid-template-columns: 1fr; gap: 12px; }
  @container (min-width: 620px) { .cols.two { grid-template-columns: 1fr 1fr; } }
  .panel { border-radius: 16px; padding: 12px 14px 8px; border: 1px dashed; min-width: 0; }
  .kicker { font-size: 0.68rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; opacity: 0.9; }
  .hero { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px; margin: 4px 0 8px; }
  .hero .big { font-size: 2rem; font-weight: 600; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .hero .sub { color: var(--secondary-text-color, #9b9b9b); font-size: 0.85rem; }

  .split { display: flex; height: 8px; border-radius: 999px; overflow: hidden; gap: 2px; margin: 0 0 6px;
           background: var(--divider-color, rgba(255,255,255,0.14)); }
  .split i { display: block; min-width: 0; transition: flex-grow 0.6s; }

  .row { display: flex; align-items: center; gap: 10px; padding: 7px 0; cursor: pointer; min-width: 0; }
  .row + .row { border-top: 1px solid var(--divider-color, rgba(255,255,255,0.14)); }
  .row.plain { cursor: default; }
  .ic { flex: none; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
        color: var(--c); background: color-mix(in srgb, var(--c) 14%, transparent); box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--c) 70%, transparent); }
  .ic ha-icon { --mdc-icon-size: 19px; display: flex; }
  .tx { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.25; }
  .tx .n { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tx .n em { font-style: normal; font-weight: 400; color: var(--secondary-text-color, #9b9b9b); }
  .tx .s { font-size: 0.8rem; color: var(--secondary-text-color, #9b9b9b); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .amt { flex: none; font-weight: 600; font-size: 1.02rem; font-variant-numeric: tabular-nums; white-space: nowrap; }

  .chart { margin-top: 12px; padding: 0 2px; }
  .chart .cap { display: flex; justify-content: space-between; gap: 8px; font-size: 0.75rem; color: var(--secondary-text-color, #9b9b9b); margin-bottom: 4px; }
  .bars { display: flex; align-items: flex-end; gap: 2px; height: 84px; border-bottom: 1px solid var(--divider-color, rgba(255,255,255,0.14)); }
  .bar { flex: 1; min-width: 0; display: flex; flex-direction: column-reverse; height: 100%; }
  .bar i { display: block; transition: height 0.6s; }
  .bar i:last-child { border-radius: 3px 3px 0 0; }
  .bar.future { opacity: 0.25; }
  .ticks { display: flex; gap: 2px; font-size: 0.68rem; color: var(--secondary-text-color, #9b9b9b); padding-top: 2px; }
  .ticks span { flex: 1; min-width: 0; text-align: center; white-space: nowrap; overflow: visible; }

  .stats { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 2px 0; }
  .chip { display: flex; align-items: baseline; gap: 6px; padding: 4px 10px; border-radius: 999px; font-size: 0.8rem;
          background: var(--secondary-background-color, rgba(255,255,255,0.06)); color: var(--secondary-text-color, #9b9b9b); }
  .chip b { color: var(--primary-text-color, #e1e1e1); font-weight: 600; font-variant-numeric: tabular-nums; }
  .note { padding: 8px 4px 0; color: var(--secondary-text-color, #9b9b9b); font-size: 0.8rem; }
  .msg { padding: 18px 4px; color: var(--secondary-text-color, #9b9b9b); font-size: 0.9rem; }
  .busy { opacity: 0.55; transition: opacity 0.2s; }
`;

class Messkonzept8CostCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement("messkonzept8-cost-card-editor");
  }

  static getStubConfig() {
    return {
      z1: { import: "", export: "" },
      z2: { import: "", export: "" },
      heat_pump: { price: 0.25, base_fee: 0 },
      household: { price: 0.33, base_fee: 0 },
      feed_in: { price: 0.08 },
      pv: { energy: "" },
    };
  }

  setConfig(config) {
    this._lang = langOf(this._hass);
    if (!config || typeof config !== "object") throw new Error(I18N[this._lang].config_missing);
    this._raw = config;
    this._config = merge(config, this._lang);
    this._period = this._config.period;
    this._offset = 0;
    this._data = null;
    this._loadedKey = "";
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    this._render();
    if (this._hass) this._load();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (!this._config) return;
    const lang = langOf(hass);
    if (lang !== this._lang) {
      this._lang = lang;
      this._config = merge(this._raw, lang);
      this._last = null;
    }
    if (first || !this._data) this._load();
    /* Preise kommen aus dem Zustand, nicht aus der Statistik: bei Änderung neu rechnen */
    const key = this._priceEntities().map((id) => hass.states[id]);
    if (this._last && key.length === this._last.length && key.every((s, i) => s === this._last[i])) return;
    this._last = key;
    this._render();
  }

  connectedCallback() {
    if (this._timer) return;
    this._timer = setInterval(() => {
      if (this._offset === 0) this._load(true);
    }, REFRESH_MS);
    if (this._hass && this._config) this._load(true);
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    this._timer = null;
  }

  getCardSize() {
    return 6;
  }

  getGridOptions() {
    return { columns: "full", min_columns: 6, rows: "auto" };
  }

  _priceEntities() {
    const c = this._config;
    const ids = [];
    for (const key of ["heat_pump", "household", "feed_in"]) {
      ids.push(c[key].price_entity, c[key].base_fee_entity, c[key].yearly_fee_entity);
    }
    c.refunds.forEach((x) => ids.push(x.price_entity));
    return ids.filter(Boolean);
  }

  /* ---------- Statistik holen ---------- */

  async _load(force) {
    const c = this._config;
    const hass = this._hass;
    if (!hass || typeof hass.callWS !== "function") return;
    const key = this._period + ":" + this._offset;
    if (!force && key === this._loadedKey) return;
    this._loadedKey = key;
    const token = (this._token = (this._token || 0) + 1);
    const period = this._period;
    const offset = this._offset;
    const range = rangeOf(period, offset);

    const ids = {
      z1i: c.z1.import, z1e: c.z1.export, z2i: c.z2.import, z2e: c.z2.export, pv: c.pv.energy,
      wpCost: c.heat_pump.cost, hhCost: c.household.cost, comp: c.feed_in.compensation, fees: c.fees.entity,
    };
    c.refunds.forEach((x, i) => {
      ids["refundKwh" + i] = x.energy;
      ids["refundSum" + i] = x.amount;
    });
    /* Beim stillen Nachladen alle fünf Minuten nicht abblenden */
    this._busy = !force || !this._data;
    if (this._busy) this._render();

    /* Erst der Verlauf: Er zeigt auch, ab wann jeder Zähler überhaupt Statistik hat */
    const coreIds = [...new Set(["z1i", "z1e", "z2i", "z2e", "pv", "wpCost", "hhCost", "comp", "fees"].map((k) => ids[k]).filter(Boolean))];
    const rows = coreIds.length
      ? await hass
          .callWS({
            type: "recorder/statistics_during_period",
            start_time: range.start.toISOString(),
            end_time: range.end.toISOString(),
            statistic_ids: coreIds,
            period: period === "day" ? "hour" : "day",
            types: ["change"],
            units: { energy: "kWh" },
          })
          .catch(() => ({}))
      : {};
    if (token !== this._token) return;

    /* Beginnt ein Zähler erst mitten im Zeitraum, zählen alle erst ab dort – sonst würden Äpfel mit Birnen verrechnet */
    let since = range.start.getTime();
    for (const id of coreIds) {
      const first = ((rows || {})[id] || [])[0];
      const ms = first ? (typeof first.start === "number" ? first.start : Date.parse(first.start)) : NaN;
      if (Number.isFinite(ms) && ms > since) since = ms;
    }
    const partial = since > range.start.getTime();
    const span = partial
      ? { fixed_period: { start_time: new Date(since).toISOString(), ...(offset < 0 ? { end_time: range.end.toISOString() } : {}) } }
      : { calendar: { period, offset } };
    const one = (id) =>
      id
        ? hass
            .callWS({ type: "recorder/statistic_during_period", statistic_id: id, ...span, types: ["change"], units: { energy: "kWh" } })
            .then((r) => (r && Number.isFinite(r.change) ? r.change : 0))
            .catch(() => null)
        : Promise.resolve(null);
    const keys = Object.keys(ids);
    const values = await Promise.all(keys.map((k) => one(ids[k])));
    if (token !== this._token) return;
    const totals = {};
    keys.forEach((k, i) => (totals[k] = values[i]));
    this._data = { period, offset, range, since: partial ? new Date(since) : null, totals, ids, series: rows || {} };
    this._busy = false;
    this._render();
  }

  /* ---------- Zahlen ---------- */

  /* Feste Zahl oder Wert eines Sensors/Helfers; Preise in Cent werden in die Hauptwährung umgerechnet */
  _value(cfg, name, isPrice) {
    const entity = cfg[name + "_entity"];
    if (entity && this._hass) {
      const st = this._hass.states[entity];
      const n = st ? parseFloat(st.state) : NaN;
      if (Number.isFinite(n)) {
        const unit = String((st.attributes && st.attributes.unit_of_measurement) || "").trim().toLowerCase();
        return isPrice && /^(ct|cent|c\/|¢|p\/|pence)/.test(unit) ? n / 100 : n;
      }
    }
    const n = cfg[name] === "" || cfg[name] == null ? NaN : Number(cfg[name]);
    return Number.isFinite(n) ? n : null;
  }

  _currency() {
    return this._config.currency || (this._hass && this._hass.config && this._hass.config.currency) || "EUR";
  }

  _locale() {
    return (this._hass && this._hass.locale && this._hass.locale.language) || this._lang || "en";
  }

  _money(x) {
    if (x == null || !Number.isFinite(x)) return "–";
    const v = Math.abs(x) < 0.005 ? 0 : x;
    return new Intl.NumberFormat(this._locale(), { style: "currency", currency: this._currency() }).format(v);
  }

  _kwh(x) {
    if (x == null || !Number.isFinite(x)) return "–";
    const digits = Math.abs(x) >= 1000 ? 0 : 1;
    return new Intl.NumberFormat(this._locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(x) + " kWh";
  }

  /* Preis je kWh: in Euro-Ländern als Cent, sonst in der Währung mit vier Stellen */
  _price(p) {
    if (p == null || !Number.isFinite(p)) return "";
    const per = this._config.tx.per_kwh;
    if (this._currency() === "EUR") {
      return new Intl.NumberFormat(this._locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(p * 100) + " ct" + per;
    }
    return new Intl.NumberFormat(this._locale(), { style: "currency", currency: this._currency(), minimumFractionDigits: 4, maximumFractionDigits: 4 }).format(p) + per;
  }

  _when() {
    const tx = this._config.tx;
    const r = rangeOf(this._period, this._offset);
    const loc = this._locale();
    if (this._period === "day") {
      if (this._offset === 0) return tx.today;
      if (this._offset === -1) return tx.yesterday;
      return new Intl.DateTimeFormat(loc, { weekday: "short", day: "2-digit", month: "2-digit" }).format(r.start);
    }
    if (this._period === "year") return String(r.start.getFullYear());
    return new Intl.DateTimeFormat(loc, { month: "long", year: "numeric" }).format(r.start);
  }

  /* Der ganze Rechenweg an einer Stelle (siehe README, „So wird gerechnet“) */
  _compute() {
    const c = this._config;
    const d = this._data;
    if (!d) return null;
    const t = d.totals;
    const pos = (x) => Math.max(0, x || 0);
    const pWp = this._value(c.heat_pump, "price", true);
    const pHh = this._value(c.household, "price", true);
    const pFeed = this._value(c.feed_in, "price", true);

    /* Netzstrom je Tarif */
    const hhKwh = t.z2i == null ? null : pos(t.z2i);
    const wpKwh = t.z1i == null || t.z2i == null ? null : pos(t.z1i - t.z2i);
    const wpCost = t.wpCost != null ? t.wpCost : wpKwh != null && pWp != null ? wpKwh * pWp : null;
    const hhCost = t.hhCost != null ? t.hhCost : hhKwh != null && pHh != null ? hhKwh * pHh : null;

    /* Grundpreise: fertiger Zähler oder zeitanteilig aus den Monats- und Jahresbeträgen */
    let fees = t.fees;
    if (fees == null) {
      const start = d.since || d.range.start;
      const end = new Date(Math.min(d.range.end.getTime(), Math.max(start.getTime(), Date.now())));
      const months = monthsBetween(start, end);
      let perMonth = 0;
      let any = false;
      for (const key of ["heat_pump", "household"]) {
        const base = this._value(c[key], "base_fee", false);
        const yearly = this._value(c[key], "yearly_fee", false);
        if (base != null || yearly != null) any = true;
        perMonth += (base || 0) + (yearly || 0) / 12;
      }
      fees = any ? perMonth * months : null;
    }
    const paid = (wpCost || 0) + (hhCost || 0) + (fees || 0);

    /* Erstattungen: Strom, den jemand anderes bezahlt */
    const refunds = c.refunds.map((cfg, i) => {
      const kwh = t["refundKwh" + i] == null ? null : pos(t["refundKwh" + i]);
      const price = this._value(cfg, "price", true);
      const sum = t["refundSum" + i];
      return { cfg, kwh, price, amount: sum != null ? sum : kwh != null && price != null ? kwh * price : null };
    });
    const refunded = refunds.reduce((a, x) => a + (x.amount || 0), 0);

    /* Einspeisung an Z1 */
    const feedKwh = t.z1e == null ? null : pos(t.z1e);
    const revenue = t.comp != null ? t.comp : feedKwh != null && pFeed != null ? feedKwh * pFeed : null;

    /* Eigener Strom: was die PV an Netzstrom ersetzt hat */
    const wpOwnKwh = t.z2e == null || t.z1e == null ? null : pos(t.z2e - t.z1e);
    const hhOwnKwh = t.pv == null ? null : pos(t.pv - (t.z2e || 0));
    const wpSaved = wpOwnKwh != null && pWp != null ? wpOwnKwh * pWp : null;
    const hhSaved = hhOwnKwh != null && pHh != null ? hhOwnKwh * pHh : null;
    const saved = (wpSaved || 0) + (hhSaved || 0);
    const hasPv = hhOwnKwh != null || wpOwnKwh != null || feedKwh != null;

    return {
      pWp, pHh, pFeed, wpKwh, hhKwh, wpCost, hhCost, fees, paid, refunds, refunded,
      gridKwh: t.z1i == null ? null : pos(t.z1i),
      feedKwh, revenue, wpOwnKwh, hhOwnKwh, wpSaved, hhSaved, saved, hasPv,
      benefit: saved + (revenue || 0),
      withoutPv: paid + saved,
      net: paid - refunded - (revenue || 0),
    };
  }

  /* Balken: Kosten je Stunde, Tag oder Monat aus den Arbeitspreisen */
  _bars(r) {
    const c = this._config;
    const d = this._data;
    const n = d.range.buckets;
    const wp = new Array(n).fill(0);
    const hh = new Array(n).fill(0);
    const index = (ms) => {
      const dt = new Date(ms);
      return d.period === "day" ? dt.getHours() : d.period === "month" ? dt.getDate() - 1 : dt.getMonth();
    };
    const fill = (id, target, factor) => {
      for (const row of d.series[id] || []) {
        const i = index(typeof row.start === "number" ? row.start : Date.parse(row.start));
        if (i >= 0 && i < n && Number.isFinite(row.change)) target[i] += row.change * factor;
      }
    };
    if (d.ids.hhCost && d.series[d.ids.hhCost]) fill(d.ids.hhCost, hh, 1);
    else if (d.ids.z2i && r.pHh != null) fill(d.ids.z2i, hh, r.pHh);
    if (d.ids.wpCost && d.series[d.ids.wpCost]) fill(d.ids.wpCost, wp, 1);
    else if (d.ids.z1i && d.ids.z2i && r.pWp != null) {
      const z1 = new Array(n).fill(0);
      const z2 = new Array(n).fill(0);
      fill(d.ids.z1i, z1, 1);
      fill(d.ids.z2i, z2, 1);
      for (let i = 0; i < n; i++) wp[i] = Math.max(0, z1[i] - z2[i]) * r.pWp;
    }
    for (let i = 0; i < n; i++) {
      wp[i] = Math.max(0, wp[i]);
      hh[i] = Math.max(0, hh[i]);
    }
    const max = Math.max(0.0001, ...wp.map((v, i) => v + hh[i]));
    const now = new Date();
    const current = d.offset === 0 ? index(now.getTime()) : n;
    const loc = this._locale();
    const label = (i) => {
      if (d.period === "day") return String(i).padStart(2, "0") + ":00";
      if (d.period === "month") return new Intl.DateTimeFormat(loc, { day: "2-digit", month: "2-digit" }).format(new Date(d.range.start.getFullYear(), d.range.start.getMonth(), i + 1));
      return new Intl.DateTimeFormat(loc, { month: "long" }).format(new Date(d.range.start.getFullYear(), i, 1));
    };
    const tick = (i) => {
      if (d.period === "day") return i % 6 === 0 ? String(i) : "";
      if (d.period === "month") return i === 0 || (i + 1) % 5 === 0 ? String(i + 1) : "";
      return new Intl.DateTimeFormat(loc, { month: "narrow" }).format(new Date(2024, i, 1));
    };
    const bars = wp
      .map((v, i) => {
        const tip = `${label(i)}: ${this._money(v + hh[i])} (${c.heat_pump.name} ${this._money(v)}, ${c.household.name} ${this._money(hh[i])})`;
        return `<div class="bar${i > current ? " future" : ""}" title="${esc(tip)}">
          <i style="height:${((v / max) * 100).toFixed(2)}%;background:${c.colors.heat_pump}"></i>
          <i style="height:${((hh[i] / max) * 100).toFixed(2)}%;background:${c.colors.household}"></i></div>`;
      })
      .join("");
    const ticks = wp.map((_, i) => `<span>${tick(i)}</span>`).join("");
    return `<div class="chart">
      <div class="cap"><span>${esc(c.tx["chart_" + d.period])}</span><span>${esc(c.tx.chart_note)} · max. ${esc(this._money(max))}</span></div>
      <div class="bars">${bars}</div><div class="ticks">${ticks}</div></div>`;
  }

  /* ---------- Anzeige ---------- */

  _render() {
    const c = this._config;
    if (!c || !this.shadowRoot) return;
    const tx = c.tx;
    const col = c.colors;
    const r = this._compute();

    const row = (color, icon, name, extra, sub, amount, entity) => `
      <div class="row${entity ? "" : " plain"}" data-entity="${esc(entity || "")}">
        <span class="ic" style="--c:${color}"><ha-icon icon="${esc(icon)}"></ha-icon></span>
        <span class="tx"><span class="n">${esc(name)}${extra ? ` <em>· ${esc(extra)}</em>` : ""}</span><span class="s">${sub}</span></span>
        <b class="amt">${esc(amount)}</b>
      </div>`;
    const join = (parts) => parts.filter(Boolean).map(esc).join(" · ");

    let body;
    if (!r) {
      body = `<div class="msg">${esc(tx.loading)}</div>`;
    } else {
      const showPv = c.show_pv && r.hasPv;
      const share = [
        [r.wpCost, col.heat_pump],
        [r.hhCost, col.household],
        [r.fees, col.fees],
      ].filter(([v]) => v > 0);
      const costs = `
        <div class="panel" style="border-color: color-mix(in srgb, ${col.household} 38%, transparent); background: color-mix(in srgb, ${col.household} 6%, transparent)">
          <div class="kicker" style="color:${col.household}">${esc(tx.costs)}</div>
          <div class="hero"><span class="big">${esc(this._money(r.paid))}</span>
            <span class="sub">${esc(tx.paid)}${r.gridKwh != null ? " · " + esc(this._kwh(r.gridKwh)) + " " + esc(tx.from_grid) : ""}</span></div>
          <div class="split">${share.map(([v, color]) => `<i style="flex:${v.toFixed(4)} 0 0;background:${color}"></i>`).join("")}</div>
          ${row(col.heat_pump, c.heat_pump.icon, c.heat_pump.name, c.heat_pump.supplier, join([this._kwh(r.wpKwh), this._price(r.pWp)]), this._money(r.wpCost), c.heat_pump.cost || c.z1.import)}
          ${row(col.household, c.household.icon, c.household.name, c.household.supplier, join([this._kwh(r.hhKwh), this._price(r.pHh)]), this._money(r.hhCost), c.household.cost || c.z2.import)}
          ${r.fees != null ? row(col.fees, c.fees.icon, c.fees.name, "", "", this._money(r.fees), c.fees.entity) : ""}
          ${r.refunds
            .map((x) =>
              row(col.refund, x.cfg.icon || "mdi:cash-refund", x.cfg.name || tx.refund, "", join([x.kwh != null ? this._kwh(x.kwh) : "", this._price(x.price)]),
                x.amount == null ? "–" : this._money(-x.amount), x.cfg.amount || x.cfg.energy))
            .join("")}
        </div>`;
      const pv = showPv
        ? `
        <div class="panel" style="border-color: color-mix(in srgb, ${col.pv} 40%, transparent); background: color-mix(in srgb, ${col.pv} 6%, transparent)">
          <div class="kicker" style="color:${col.pv}">${esc(tx.pv_title)}</div>
          <div class="hero"><span class="big">${esc(this._money(r.benefit))}</span><span class="sub">${esc(tx.pv_benefit)}</span></div>
          <div class="split">${[[r.hhSaved, col.pv], [r.wpSaved, col.heat_pump], [r.revenue, col.export]]
            .filter(([v]) => v > 0)
            .map(([v, color]) => `<i style="flex:${v.toFixed(4)} 0 0;background:${color}"></i>`)
            .join("")}</div>
          ${r.hhOwnKwh != null ? row(col.pv, c.pv.icon, tx.own_household, "", join([this._kwh(r.hhOwnKwh), r.pHh != null ? tx.instead_of + " " + this._price(r.pHh) : ""]), this._money(r.hhSaved), c.pv.energy) : ""}
          ${r.wpOwnKwh != null ? row(col.heat_pump, c.heat_pump.icon, tx.own_heat_pump.replace("{name}", c.heat_pump.name), "", join([this._kwh(r.wpOwnKwh), r.pWp != null ? tx.instead_of + " " + this._price(r.pWp) : ""]), this._money(r.wpSaved), c.z2.export) : ""}
          ${r.feedKwh != null ? row(col.export, c.feed_in.icon, c.feed_in.name, c.feed_in.supplier, join([this._kwh(r.feedKwh), this._price(r.pFeed)]), this._money(r.revenue), c.feed_in.compensation || c.z1.export) : ""}
        </div>`
        : "";
      const chips = [];
      if (r.gridKwh > 0.5) chips.push([tx.stat_price, this._price(r.paid / r.gridKwh)]);
      if (showPv) chips.push([tx.stat_without_pv, this._money(r.withoutPv)]);
      if ((showPv && r.revenue != null) || r.refunds.length) chips.push([tx.stat_net, this._money(r.net)]);
      body = `
        <div class="cols${pv ? " two" : ""}${this._busy ? " busy" : ""}">${costs}${pv}</div>
        ${this._data.since ? `<div class="note">${esc(tx.since.replace("{date}", new Intl.DateTimeFormat(this._locale(), { dateStyle: "medium" }).format(this._data.since)))}</div>` : ""}
        ${c.show_chart ? this._bars(r) : ""}
        ${c.show_stats && chips.length ? `<div class="stats">${chips.map(([k, v]) => `<span class="chip">${esc(k)} <b>${esc(v)}</b></span>`).join("")}</div>` : ""}`;
    }

    this.shadowRoot.innerHTML = `
      <style>${STYLE}</style>
      <ha-card>
        <div class="wrap">
          <div class="head">
            ${c.title ? `<div class="title">${esc(c.title)}</div>` : `<div class="title"></div>`}
            <div class="seg">${PERIODS.map((p) => `<button data-period="${p}" class="${p === this._period ? "on" : ""}">${esc(tx[p])}</button>`).join("")}</div>
            <div class="nav">
              <button data-step="-1" aria-label="${esc(tx.prev)}">‹</button>
              <span class="when">${esc(this._when())}</span>
              <button data-step="1" aria-label="${esc(tx.next)}"${this._offset >= 0 ? " disabled" : ""}>›</button>
            </div>
          </div>
          ${body}
        </div>
      </ha-card>`;

    const root = this.shadowRoot;
    root.querySelectorAll("[data-period]").forEach((el) =>
      el.addEventListener("click", () => {
        if (el.dataset.period === this._period) return;
        this._period = el.dataset.period;
        this._offset = 0;
        this._load();
      })
    );
    root.querySelectorAll("[data-step]").forEach((el) =>
      el.addEventListener("click", () => {
        const next = this._offset + Number(el.dataset.step);
        if (next > 0) return;
        this._offset = next;
        this._load();
      })
    );
    root.querySelectorAll("[data-entity]").forEach((el) =>
      el.addEventListener("click", () => {
        const entityId = el.dataset.entity;
        if (!entityId) return;
        this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
      })
    );
  }
}

/* ---------- Einstellungsdialog ---------- */

const METER = { selector: { entity: { domain: "sensor" } } };
const VALUE = { selector: { entity: { domain: ["sensor", "input_number", "number"] } } };
const NUMBER = { selector: { number: { min: 0, step: "any", mode: "box" } } };
const TEXT = { selector: { text: {} } };
const BOOL = { selector: { boolean: {} } };

const tariffSchema = (withYearly) => [
  { name: "name", ...TEXT },
  { name: "supplier", ...TEXT },
  { name: "price_entity", ...VALUE },
  { name: "price", ...NUMBER },
  { name: "base_fee_entity", ...VALUE },
  { name: "base_fee", ...NUMBER },
  ...(withYearly ? [{ name: "yearly_fee_entity", ...VALUE }, { name: "yearly_fee", ...NUMBER }] : []),
  { name: "cost", ...METER },
  { name: "icon", selector: { icon: {} } },
];

const mainSchema = (tx) => [
  { name: "title", ...TEXT },
  {
    name: "period",
    selector: { select: { mode: "dropdown", options: PERIODS.map((p) => ({ value: p, label: tx[p] })) } },
  },
  { type: "expandable", name: "z1", title: tx.sec_z1, icon: "mdi:meter-electric", schema: [{ name: "import", ...METER }, { name: "export", ...METER }] },
  { type: "expandable", name: "z2", title: tx.sec_z2, icon: "mdi:meter-electric-outline", schema: [{ name: "import", ...METER }, { name: "export", ...METER }] },
  { type: "expandable", name: "heat_pump", title: tx.sec_heat_pump, icon: "mdi:heat-pump", schema: tariffSchema(true) },
  { type: "expandable", name: "household", title: tx.sec_household, icon: "mdi:home-lightning-bolt", schema: tariffSchema(true) },
  {
    type: "expandable", name: "feed_in", title: tx.sec_feed_in, icon: "mdi:transmission-tower-export",
    schema: [{ name: "name", ...TEXT }, { name: "price_entity", ...VALUE }, { name: "price", ...NUMBER }, { name: "compensation", ...METER }],
  },
  { type: "expandable", name: "pv", title: tx.sec_pv, icon: "mdi:solar-power", schema: [{ name: "energy", ...METER }] },
  { type: "expandable", name: "fees", title: tx.sec_fees, icon: "mdi:cash-clock", schema: [{ name: "name", ...TEXT }, { name: "entity", ...METER }] },
  {
    type: "expandable", name: "", flatten: true, title: tx.sec_display, icon: "mdi:tune",
    schema: [{ name: "show_pv", ...BOOL }, { name: "show_chart", ...BOOL }, { name: "show_stats", ...BOOL }, { name: "currency", ...TEXT }],
  },
];

const REFUND_SCHEMA = [
  { name: "name", ...TEXT },
  { name: "energy", ...METER },
  { name: "price_entity", ...VALUE },
  { name: "price", ...NUMBER },
  { name: "amount", ...METER },
  { name: "icon", selector: { icon: {} } },
];

class Messkonzept8CostCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._render();
    else if (this.shadowRoot) this.shadowRoot.querySelectorAll("ha-form").forEach((f) => (f.hass = hass));
  }

  _emit(config) {
    this._config = config;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }

  _form(schema, data, labels, onChange) {
    const form = document.createElement("ha-form");
    form.hass = this._hass;
    form.schema = schema;
    form.data = data;
    form.computeLabel = (s) => labels[s.name] || s.title || s.name;
    form.addEventListener("value-changed", (ev) => {
      ev.stopPropagation();
      onChange(ev.detail.value);
    });
    return form;
  }

  _render() {
    if (!this._config || !this._hass) return;
    const tx = I18N[langOf(this._hass)];
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `
        <style>
          .head { margin: 20px 0 8px; font-weight: 500; }
          .hint { color: var(--secondary-text-color); font-size: 0.9em; margin-bottom: 8px; }
          .refund { border: 1px solid var(--divider-color); border-radius: 12px; padding: 12px; margin-bottom: 12px; }
          .row { display: flex; justify-content: flex-end; margin-top: 8px; }
          button { font: inherit; cursor: pointer; border-radius: 8px; padding: 8px 14px; border: 1px solid var(--divider-color);
                   background: transparent; color: var(--primary-color); }
          button.del { color: var(--error-color); }
        </style>
        <div class="main"></div>
        <div class="head">${tx.refunds_head}</div>
        <div class="hint">${tx.refunds_hint}</div>
        <div class="list"></div>
        <button class="add">${tx.refund_add}</button>`;
      this.shadowRoot.querySelector(".add").addEventListener("click", () => {
        const refunds = [...(this._config.refunds || []), { name: "", energy: "" }];
        this._emit({ ...this._config, refunds });
        this._render();
      });
    }

    const data = { show_pv: true, show_chart: true, show_stats: true, period: "month", ...this._config };
    if (!this._mainForm) {
      this._mainForm = this._form(mainSchema(tx), data, tx.labels, (value) => {
        this._emit({ ...value, type: this._config.type, refunds: this._config.refunds || [] });
      });
      this.shadowRoot.querySelector(".main").appendChild(this._mainForm);
    } else {
      this._mainForm.data = data;
    }

    const list = this.shadowRoot.querySelector(".list");
    const refunds = this._config.refunds || [];
    const labels = { ...tx.labels, ...tx.refund_labels };
    if (list.children.length !== refunds.length) {
      list.innerHTML = "";
      refunds.forEach((_, index) => {
        const box = document.createElement("div");
        box.className = "refund";
        const form = this._form(REFUND_SCHEMA, refunds[index], labels, (value) => {
          const next = [...(this._config.refunds || [])];
          next[index] = value;
          this._emit({ ...this._config, refunds: next });
        });
        const row = document.createElement("div");
        row.className = "row";
        const del = document.createElement("button");
        del.className = "del";
        del.textContent = tx.refund_remove;
        del.addEventListener("click", () => {
          const next = [...(this._config.refunds || [])];
          next.splice(index, 1);
          this._emit({ ...this._config, refunds: next });
          this._render();
        });
        row.appendChild(del);
        box.append(form, row);
        list.appendChild(box);
      });
    } else {
      [...list.querySelectorAll("ha-form")].forEach((form, index) => (form.data = refunds[index]));
    }
  }
}

if (!customElements.get("messkonzept8-cost-card")) customElements.define("messkonzept8-cost-card", Messkonzept8CostCard);
if (!customElements.get("messkonzept8-cost-card-editor")) customElements.define("messkonzept8-cost-card-editor", Messkonzept8CostCardEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === "messkonzept8-cost-card")) {
  window.customCards.push({
    type: "messkonzept8-cost-card",
    name: "Messkonzept 8 – " + (langOf(null) === "de" ? "Kosten" : "Costs"),
    description: I18N[langOf(null)].description,
    preview: false,
  });
}

console.info(`%c MESSKONZEPT-8-COST-CARD %c ${VERSION} `, "background:#5fb4e8;color:#fff;border-radius:4px 0 0 4px", "background:#333;color:#fff;border-radius:0 4px 4px 0");
