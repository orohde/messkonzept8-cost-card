# Messkonzept-8-Kostenkarte

Eine Dashboard-Karte für Home Assistant, die die **Stromkosten einer Zählerkaskade mit zwei Tarifen** zeigt: Was haben Wärmepumpe und Haushalt gekostet, was hat die PV-Anlage erspart, was hat die Einspeisung gebracht – je Tag, Monat oder Jahr.

*English: [README.md](README.md)* · Schwesterkarte für den Leistungsfluss: [messkonzept8-card](https://github.com/orohde/messkonzept8-card) · Website: [worldgate.de](https://worldgate.de/home-assistant/)

![Stromkosten eines Monats nach Tarif, daneben der Beitrag der PV-Anlage](docs/card-de.png)

## Wozu?

Bei Messkonzept 8 hängen zwei Zähler hintereinander, und oft gehört zu jedem ein eigener Liefervertrag:

```
Netz ── Z1 ──┬── Wärmepumpe            → Tarif Wärmepumpe, Menge = Z1 − Z2
             └── Z2 ──┬── PV, Batterie
                      └── Haushalt     → Tarif Haushalt, Menge = Z2
```

Das Energie-Dashboard von Home Assistant kennt je Netzanschluss nur einen Preis. Diese Karte rechnet mit beiden – und braucht dafür nur die Zählerstände, die ohnehin vorhanden sind.

## Was sie zeigt

- **Stromkosten** des Zeitraums, aufgeteilt in Wärmepumpe, Haushalt und Grundpreise, jeweils mit Menge und Preis.
- **Erstattungen** als eigene Zeilen: Strom, den jemand anderes bezahlt, etwa der Arbeitgeber für die Ladebox des Dienstwagens.
- **Was die PV gebracht hat:** selbst genutzter Strom im Haushalt, eigener Strom in der Wärmepumpe und die Einspeisung, jeweils in Kilowattstunden und Geld.
- **Verlauf als Balken:** Kosten je Stunde, Tag oder Monat, gestapelt nach Tarif.
- **Kennzahlen:** echter Preis je Kilowattstunde (alles Bezahlte geteilt durch den Netzbezug), Kosten ohne PV, Ergebnis unterm Strich.
- **Preisverlauf:** Preise mit „gültig ab“, damit eine Preisänderung oder ein neuer Lieferant für jeden Tag richtig gerechnet wird – auch Monate und Jahre rückwirkend.
- **Vergleich mit dem Vorjahr** für Monate und Jahre: als Kennzahl („Vorjahr bis heute“) und als Strich an jedem Balken.
- **Gutschriften** wie ein Neukundenbonus als eigene Zeilen.
- **Zählerprüfung:** unplausible Sprünge (ein Zähler fällt kurz auf 0 und springt zurück) werden nicht mitgerechnet und genannt; ein Zähler, der keine Werte mehr liefert, wird gemeldet.
- Auf Wunsch eine **Hochrechnung** bis Monats- oder Jahresende – nach dem Verlauf des Vorjahres, wo es eines gibt.
- **Umschalter** Tag / Monat / Jahr und Pfeile zum Blättern in frühere Zeiträume.
- Ein Tipp auf eine Zeile öffnet den Verlauf des zugehörigen Zählers.
- Deutsch und Englisch, je nach Sprache in Home Assistant.
- Ein Einstellungsdialog – YAML ist nicht nötig.

## Voraussetzungen

Die Karte liest aus der **Langzeitstatistik** von Home Assistant. Jeder Zähler muss deshalb ein Sensor mit `state_class: total` oder `total_increasing` sein – dieselbe Bedingung wie im Energie-Dashboard. Gebraucht werden die Zählerstände, nicht die Momentanleistung:

| Zählerwerk | Wofür |
|---|---|
| Z1 Bezug | Netzbezug gesamt |
| Z1 Einspeisung | Einspeisung ins Netz |
| Z2 Bezug | Netzstrom des Haushalts |
| Z2 Rücklieferung | Überschuss, der den Haushalt über Z2 verlässt |
| PV-Erzeugung | selbst genutzter Strom |

Mit Z1 Bezug und Z2 Bezug allein funktioniert schon die Kostenseite; die anderen drei braucht nur die PV-Seite.

## Einbau

### Marketplace (Home Assistant ab 2026.11) oder HACS

[![Im Marketplace öffnen](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=orohde&repository=messkonzept8-cost-card&category=plugin)

1. **Einstellungen → Marketplace** öffnen (ältere Versionen: HACS).
2. Das Hinzufügen per Link wählen („Add from link“, in HACS: *Benutzerdefinierte Repositories*) und `orohde/messkonzept8-cost-card` eintragen, Typ *Dashboard*.
3. **Messkonzept 8 Cost Card** installieren und den Browser neu laden.

### Von Hand

1. `messkonzept8-cost-card.js` nach `/config/www/` legen.
2. Unter **Einstellungen → Dashboards → Ressourcen** `/local/messkonzept8-cost-card.js?v=1` als *JavaScript-Modul* eintragen.
3. Nach jeder Aktualisierung die Zahl hinter `?v=` erhöhen, sonst behält der Browser die alte Datei bis zu einem Monat.

Danach die Karte **Messkonzept 8 – Kosten** in ein Dashboard setzen. In einer Abschnitte-Ansicht wirkt sie am besten in einem Abschnitt mit doppelter Breite; ab etwa 620 px stehen Kosten und PV nebeneinander.

## Einstellungen

Alles lässt sich im Einstellungsdialog setzen. Als YAML:

```yaml
type: custom:messkonzept8-cost-card
period: month                              # day, month oder year beim Öffnen
z1:
  import: sensor.z1_bezug                  # Zählerstand in kWh
  export: sensor.z1_einspeisung
z2:
  import: sensor.z2_bezug
  export: sensor.z2_ruecklieferung
heat_pump:
  supplier: Lieferant A                    # freiwillig, steht neben dem Namen
  price_entity: input_number.preis_wp      # Arbeitspreis aus einem Helfer …
  base_fee: 9.50                           # Grundpreis je Monat
household:
  supplier: Lieferant B
  price: 0.329                             # … oder als feste Zahl je kWh
  base_fee: 13.90
  yearly_fee: 48                           # z. B. Messstellenbetrieb
feed_in:
  price: 0.0786                            # Vergütung je kWh
pv:
  energy: sensor.pv_erzeugung
refunds:                                   # freiwillig, beliebig viele
  - name: Ladebox Dienstwagen
    energy: sensor.ladebox_energie         # Zählerstand in kWh
    price: 0.31                            # Erstattung je kWh
    icon: mdi:ev-station
credits:                                   # freiwillig: einmalige Gutschriften
  - name: Neukundenbonus
    date: "2026-03-01"
    amount: 75
```

### Preise

Jeder Preis kann eine **feste Zahl** sein oder aus einem **Sensor oder Helfer** kommen (`…_entity`). Das zweite ist praktischer: Ändert sich der Preis, genügt es, den Helfer anzupassen.

- Feste Zahlen stehen in der Hauptwährung je kWh, also `0.329` für 32,9 ct.
- Bei Sensoren und Helfern zählt die Einheit: `ct/kWh` wird durch 100 geteilt, alles andere gilt als Hauptwährung je kWh.

### Preisverlauf

Ändert sich ein Preis – oder der Lieferant –, trägt man die Preise mit dem Tag ein, ab dem sie gelten. Dann nimmt die Karte für jede Stunde bzw. jeden Tag den richtigen Preis, auch für vergangene Zeiträume:

```yaml
household:
  supplier: Lieferant B
  prices:
    - from: "2025-09-13"
      price: 0.23
      base_fee: 16.29
    - from: "2026-12-01"                   # neuer Lieferant
      price: 0.3314
      base_fee: 14.02
```

- Ein Eintrag gilt ab seinem Tag bis zum nächsten; der jüngste gilt, bis ein neuer dazukommt. Künftige Preise kann man schon vorher eintragen.
- Jeder Eintrag darf `price`, `base_fee` und `yearly_fee` enthalten; was fehlt, kommt aus dem Eintrag davor.
- Vor dem ersten Eintrag gelten `price` / `price_entity` und die übrigen einfachen Schalter.
- Auch `feed_in` kennt einen Preisverlauf (nur `price`).
- Der Preis neben einer Zeile ist der Durchschnitt im Zeitraum, gewichtet nach Menge.

### Preise aus einem Tarif-Sensor

Statt die Preise in der Karte aufzulisten, kann ein Tarif auf einen Sensor zeigen, der den Preisverlauf als Attribut trägt – etwa aus einer kleinen Integration, in der die Preise an einer Stelle für alle Karten gepflegt werden:

```yaml
heat_pump:
  tariff: sensor.tarif_waermepumpe_arbeitspreis
```

- Der Zustand des Sensors ist der heute gültige Arbeitspreis (je kWh, wie bei `price_entity`).
- Sein Attribut `prices` ist eine Liste aus `from`, `price`, `base_fee`, `yearly_fee` und wahlweise `supplier`, wie im Preisverlauf oben; sie ersetzt die `prices` der Karte.
- Ein Attribut `credits` (Liste aus `date`, `name`, `amount`) kommt zu den Gutschriften der Karte dazu.
- `supplier` kommt aus dem Sensor, außer du trägst in der Karte einen ein.
- Geht für `heat_pump`, `household` und `feed_in`.

### Fertige Kostenzähler

Ohne Preisverlauf rechnet die Karte Menge × **heutigen** Preis. Wer schon Kostenzähler hat – etwa die, die das Energie-Dashboard je Netzquelle anlegt (`sensor.…_cost`, `sensor.…_compensation`) –, kann sie eintragen; dann nimmt die Karte deren Statistik und rechnet nicht selbst:

| Schalter | Ersetzt |
|---|---|
| `heat_pump.cost`, `household.cost` | Menge × Arbeitspreis des Tarifs |
| `feed_in.compensation` | Einspeisung × Vergütung |
| `fees.entity` | die zeitanteiligen Grundpreise beider Tarife |
| `amount` in einer Erstattung | erstattete Menge × Satz |

### Alle Schalter

| Schalter | Vorgabe | Bedeutung |
|---|---|---|
| `title` | – | Überschrift |
| `period` | `month` | Zeitraum beim Öffnen: `day`, `month`, `year` |
| `z1.import`, `z1.export` | – | Zählerwerke am Netzanschluss |
| `z2.import`, `z2.export` | – | Zählerwerke am Haushaltszähler |
| `heat_pump.*`, `household.*` | | `name`, `supplier`, `icon`, `tariff`, `price` / `price_entity`, `base_fee` / `base_fee_entity`, `yearly_fee` / `yearly_fee_entity`, `cost` |
| `feed_in.*` | | `name`, `tariff`, `price` / `price_entity`, `compensation` |
| `pv.energy` | – | Zählerstand der PV-Erzeugung |
| `fees.name`, `fees.entity` | `Grundpreise` | Bezeichnung der Zeile; fertiger Zähler für alle festen Kosten |
| `heat_pump.prices`, `household.prices` | `[]` | Preisverlauf: Liste aus `from`, `price`, `base_fee`, `yearly_fee` |
| `feed_in.prices` | `[]` | Preisverlauf der Vergütung: Liste aus `from`, `price` |
| `refunds` | `[]` | Liste aus `name`, `energy`, `price` / `price_entity`, `amount`, `icon` |
| `credits` | `[]` | Liste aus `name`, `date`, `amount`, `icon` |
| `show_pv` | `true` | PV-Seite zeigen |
| `show_chart` | `true` | Balken zeigen |
| `show_stats` | `true` | Kennzahlen zeigen |
| `show_compare` | `true` | Monate und Jahre mit dem Vorjahr vergleichen |
| `show_forecast` | `false` | Hochrechnung bis Ende des laufenden Monats bzw. Jahres |
| `max_power` | `60` | Größte plausible Leistung in kW; darüber gilt ein Zählerwert als Sprung |
| `currency` | wie in Home Assistant | Währung, z. B. `EUR` |
| `colors` | | `heat_pump`, `household`, `fees`, `pv`, `export`, `refund` als Hex-Werte |

## So wird gerechnet

Für den gewählten Zeitraum holt die Karte von jedem Zählerwerk die **Zunahme** aus der Langzeitstatistik (dieselbe Quelle wie das Energie-Dashboard, auf fünf Minuten genau). Daraus:

**Netzstrom je Tarif**

- Haushalt = Z2 Bezug.
- Wärmepumpe = Z1 Bezug − Z2 Bezug. Alles, was über Z2 ins Haus geht, ist vorher durch Z1 gelaufen; der Rest von Z1 blieb bei der Wärmepumpe.
- Kosten = Menge × Arbeitspreis des Tarifs (oder der fertige Kostenzähler). Mit Preisverlauf bekommt jede Stunde bzw. jeder Tag den Preis, der damals galt.

**Grundpreise**

- Grundpreis je Monat plus ein Zwölftel der Jahreskosten, für beide Tarife zusammen, Tag für Tag: Jeder Tag bekommt seinen Anteil am Monat. Am 15. eines 30-Tage-Monats steht also die Hälfte da, am Monatsende der volle Betrag. Ein Preiswechsel mitten im Monat wird berücksichtigt.

**Gutschriften**

- Eine Gutschrift zählt in dem Zeitraum, in dem ihr Datum liegt. Sie steht mit Minus unter den Kosten und senkt den echten Preis und das Ergebnis unterm Strich, nicht aber „bezahlt“.

**Erstattungen**

- Erstattung = Zunahme des angegebenen Zählers × Satz je kWh (oder der fertige Erstattungszähler). Die Zeile steht mit Minus unter den Kosten. Die große Zahl „bezahlt“ bleibt das, was die Lieferanten berechnen; abgezogen wird erst bei „Unterm Strich“.

**Was die PV gebracht hat**

- Einspeisung = Z1 Einspeisung, mal Vergütung.
- Wärmepumpe aus eigenem Strom = Z2 Rücklieferung − Z1 Einspeisung. Was der Haushalt über Z2 zurückschiebt und nicht am Netzanschluss ankommt, hat die Wärmepumpe verbraucht. Ersparnis = diese Menge × Arbeitspreis der Wärmepumpe.
- Im Haushalt selbst genutzt = PV-Erzeugung − Z2 Rücklieferung. Ersparnis = diese Menge × Arbeitspreis des Haushalts.
- Vorteil = beide Ersparnisse + Erlös der Einspeisung.

**Kennzahlen**

- Echter Preis = (alles Bezahlte − Gutschriften) ÷ Z1 Bezug.
- Ohne PV = Bezahltes + Ersparnis. So viel hätte derselbe Verbrauch aus dem Netz gekostet.
- Unterm Strich = Bezahltes − Erstattungen − Gutschriften − Erlös der Einspeisung.

**Vorjahr**

- Monate und Jahre werden mit demselben Zeitraum ein Jahr früher verglichen; der laufende Zeitraum bis zum selben Tag und zur selben Uhrzeit („Vorjahr bis heute“). Die Vorjahreskosten rechnet die Karte genauso, mit den Preisen von damals.
- Der Vergleich erscheint nur, wenn die Netzzähler im Vorjahr schon den ganzen Zeitraum gezählt haben. Der Strich an jedem Balken zeigt die Vorjahreskosten dieser Stunde, dieses Tages oder Monats.

**Hochrechnung** (`show_forecast: true`)

- Bisher bezahlt + was im Vorjahr nach dem heutigen Tag noch kam, zu den Preisen, die dann gelten + die restlichen Grundpreise.
- Ohne Vorjahresdaten rechnet die Karte linear aus dem vergangenen Anteil des Zeitraums hoch und schreibt das dazu.

**Zählerprüfung**

- Ein Wert über `max_power` × Länge des Abschnitts (60 kW für eine Stunde, für einen Tag das 24-Fache; bei Kostenzählern das Doppelte in Geld) oder ein Rückgang um mehr als 1 kWh gilt als Sprung. Der Abschnitt fällt heraus – aus den Balken und aus den Summen –, und die Karte nennt Zähler, Tag und Wert. Der echte Verbrauch dieses Abschnitts lässt sich vom Sprung nicht trennen und fehlt deshalb mit.
- Im laufenden Zeitraum meldet die Karte einen Zähler, der seit mehr als drei Stunden (Tagesansicht) bzw. zwei Tagen (Monat und Jahr) keine Werte liefert.

Ein paar ehrliche Anmerkungen:

- Die Ersparnis ist eine Rechnung, keine Messung: Sie unterstellt, dass der selbst genutzte Strom sonst zum damals gültigen Arbeitspreis aus dem Netz gekommen wäre (ohne Preisverlauf: zum heutigen).
- Mit Batterie zählt zu „im Haushalt selbst genutzt“ auch, was beim Laden und Entladen verloren geht – die PV hat es erzeugt, und es hat den Haushalt nie verlassen.
- Hat ein Zähler erst ab der Mitte des Zeitraums Statistik – etwa weil er neu ist –, rechnet die Karte für **alle** Zähler erst ab diesem Tag und schreibt das dazu. Sonst würde ein ganzes Jahr PV-Ertrag gegen drei Monate Zählerstand gerechnet. Erstattungen sind davon ausgenommen: Eine Ladebox darf jünger sein als der Rest.
- Zählt ein Zähler nur in ganzen Kilowattstunden, springen kleine Zeiträume (Stunden, einzelne Tage) entsprechend.
- Die Balken zeigen nur die Arbeitspreise; die Grundpreise wären an jedem Tag derselbe Sockel.
- Die Tages- und Monatsgrenzen sind die der Uhr im Browser. Läuft der in einer anderen Zeitzone als Home Assistant, verschieben sich die Balken.

## Hinweise

- Die Karte lädt beim Öffnen und danach alle fünf Minuten neu; die Statistik selbst wird von Home Assistant im Fünf-Minuten-Takt fortgeschrieben.
- Sie hat keine Abhängigkeiten und braucht keinen Build: eine einzige JavaScript-Datei.

## Lizenz

MIT – siehe [LICENSE](LICENSE).
