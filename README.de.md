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
```

### Preise

Jeder Preis kann eine **feste Zahl** sein oder aus einem **Sensor oder Helfer** kommen (`…_entity`). Das zweite ist praktischer: Ändert sich der Preis, genügt es, den Helfer anzupassen.

- Feste Zahlen stehen in der Hauptwährung je kWh, also `0.329` für 32,9 ct.
- Bei Sensoren und Helfern zählt die Einheit: `ct/kWh` wird durch 100 geteilt, alles andere gilt als Hauptwährung je kWh.

### Fertige Kostenzähler

Die Karte rechnet Menge × **heutigen** Preis. Über einen Preiswechsel hinweg stimmt das nicht mehr ganz. Wer schon Kostenzähler hat – etwa die, die das Energie-Dashboard je Netzquelle anlegt (`sensor.…_cost`, `sensor.…_compensation`) –, kann sie eintragen; dann nimmt die Karte deren Statistik und rechnet nicht selbst:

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
| `heat_pump.*`, `household.*` | | `name`, `supplier`, `icon`, `price` / `price_entity`, `base_fee` / `base_fee_entity`, `yearly_fee` / `yearly_fee_entity`, `cost` |
| `feed_in.*` | | `name`, `price` / `price_entity`, `compensation` |
| `pv.energy` | – | Zählerstand der PV-Erzeugung |
| `fees.name`, `fees.entity` | `Grundpreise` | Bezeichnung der Zeile; fertiger Zähler für alle festen Kosten |
| `refunds` | `[]` | Liste aus `name`, `energy`, `price` / `price_entity`, `amount`, `icon` |
| `show_pv` | `true` | PV-Seite zeigen |
| `show_chart` | `true` | Balken zeigen |
| `show_stats` | `true` | Kennzahlen zeigen |
| `currency` | wie in Home Assistant | Währung, z. B. `EUR` |
| `colors` | | `heat_pump`, `household`, `fees`, `pv`, `export`, `refund` als Hex-Werte |

## So wird gerechnet

Für den gewählten Zeitraum holt die Karte von jedem Zählerwerk die **Zunahme** aus der Langzeitstatistik (dieselbe Quelle wie das Energie-Dashboard, auf fünf Minuten genau). Daraus:

**Netzstrom je Tarif**

- Haushalt = Z2 Bezug.
- Wärmepumpe = Z1 Bezug − Z2 Bezug. Alles, was über Z2 ins Haus geht, ist vorher durch Z1 gelaufen; der Rest von Z1 blieb bei der Wärmepumpe.
- Kosten = Menge × Arbeitspreis des Tarifs (oder der fertige Kostenzähler).

**Grundpreise**

- Grundpreis je Monat plus ein Zwölftel der Jahreskosten, für beide Tarife zusammen, mal die vergangene Zeit in Monaten. Am 15. eines 30-Tage-Monats steht also die Hälfte da, am Monatsende der volle Betrag.

**Erstattungen**

- Erstattung = Zunahme des angegebenen Zählers × Satz je kWh (oder der fertige Erstattungszähler). Die Zeile steht mit Minus unter den Kosten. Die große Zahl „bezahlt“ bleibt das, was die Lieferanten berechnen; abgezogen wird erst bei „Unterm Strich“.

**Was die PV gebracht hat**

- Einspeisung = Z1 Einspeisung, mal Vergütung.
- Wärmepumpe aus eigenem Strom = Z2 Rücklieferung − Z1 Einspeisung. Was der Haushalt über Z2 zurückschiebt und nicht am Netzanschluss ankommt, hat die Wärmepumpe verbraucht. Ersparnis = diese Menge × Arbeitspreis der Wärmepumpe.
- Im Haushalt selbst genutzt = PV-Erzeugung − Z2 Rücklieferung. Ersparnis = diese Menge × Arbeitspreis des Haushalts.
- Vorteil = beide Ersparnisse + Erlös der Einspeisung.

**Kennzahlen**

- Echter Preis = alles Bezahlte (Arbeitspreise + Grundpreise) ÷ Z1 Bezug.
- Ohne PV = Bezahltes + Ersparnis. So viel hätte derselbe Verbrauch aus dem Netz gekostet.
- Unterm Strich = Bezahltes − Erstattungen − Erlös der Einspeisung.

Ein paar ehrliche Anmerkungen:

- Die Ersparnis ist eine Rechnung, keine Messung: Sie unterstellt, dass der selbst genutzte Strom sonst zum heutigen Arbeitspreis aus dem Netz gekommen wäre.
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
