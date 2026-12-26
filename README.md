# ioBroker.vis-2-widgets-smartrooms

**SmartRooms 0.2.0** · Grundrisse mit Räumen, Terrasse und Garten für ioBroker vis-2. Du kannst einen vorhandenen Grundriss hinterlegen oder die Räume im VIS-Editor selbst zeichnen. Ein Tipp auf die Raumfläche öffnet die dort verfügbaren Funktionen.

![SmartRooms-Planer mit neun Räumen im Erdgeschoss, zwei Einfahrten und Garten](examples/Planer.jpg)

*Entwurfsansicht mit Beispieldaten für 1280 × 800 Pixel. Die Importvorlage enthält weder Geräte-IDs noch Kamerazugänge. Messwerte und Zustände erscheinen nach der Zuordnung der Datenpunkte.*

## Grundriss am Rechner planen

1. Die fertige Datei `SmartRooms-Planer-v0.2.0.html` lokal im Browser öffnen. Wer den Quellcode nutzt, findet die Anleitung zum Erstellen der Datei unten.
2. Das Beispiel bearbeiten oder über **Datei → Leerer Plan** von vorne anfangen. Unter **Datei → Eigenes Bild als Zeichenhilfe** lässt sich ein PNG, JPG oder WebP hinterlegen. Dieses Bild bleibt lokal und muss in VIS separat als Hintergrund eingebunden werden.
3. **Garten** wählen, ein Motiv antippen und die Stelle im Plan antippen. Mit der Maus lässt sich das Motiv auch direkt hineinziehen. Unter **Objekt** Größe, Drehung und Deckkraft anpassen. Bei überlappenden Elementen hilft **Ebenen**. Die Umschalttaste unterdrückt beim Verschieben vorübergehend das Einrasten.
4. Über **Vorschau** das Layout ausprobieren. Beispieldaten und Schaltvorgänge sind lokal simuliert. Der Planer hat keine Verbindung zu ioBroker.
5. Vor dem Schließen **VIS-Export → Layout als JSON speichern** wählen. Über **Datei → SmartRooms-Layout öffnen** kann der Entwurf weiterbearbeitet werden. Es gibt keine automatische Speicherung.
6. Zum Übertragen **VIS-Export → JSON kopieren** wählen und in einer leeren VIS-2-Ansicht mit 1280 × 800 Pixeln unter **Widgets importieren** einfügen. Vorher das Widget-Set installieren.

Das JSON enthält die Anordnung und die Darstellung der Widgets. Geräte-IDs, Schaltfreigaben und Kameraquellen erst in VIS zuordnen und das VIS-Projekt dort sichern. Der Planer öffnet seine eigenen Layoutdateien mit bis zu 400 Widgets. Ein bereits mit Geräten verbundenes VIS-Projekt kann er nicht zurücklesen.

## Installation zum Testen

Vorgesehen für eine aktuelle vis-2-Installation mit ES-Modul-Unterstützung, einen modernen Tablet-Browser und Node.js ab 20. Web-Widgets ohne eigenen Hintergrunddienst. Die Paket- und Oberflächentests liefen lokal. Der vollständige Test auf einer ioBroker-Installation und einem Wandtablet steht noch aus.

1. In ioBroker Admin **Adapter → Aus eigener Quelle installieren → Aus Datei** öffnen und das Paket `iobroker.vis-2-widgets-smartrooms-0.2.0.tgz` auswählen. Die Option zum Erstellen einer Instanz aktiv lassen. Die Verfügbarkeit des Dateiimports hängt von der installierten Admin- und Controller-Version ab. [Hinweise von ioBroker zur Installation](https://www.iobroker.com/docs/admin/adapter.md?lang=de)
2. Sobald vis-2 wieder erreichbar ist, den Editor neu laden. In der Widget-Auswahl nach **SmartRooms** suchen.
3. Eine leere Testansicht mit absoluter Positionierung anlegen. Entweder ein einzelnes **Raum**-Widget einfügen oder die Beispielansicht importieren.

### Das Beispiel öffnen

Für das Beispiel die Ansicht auf **1280 × 800** einstellen. Unter **Widgets importieren** den gesamten Inhalt von [Erdgeschoss.json](examples/Erdgeschoss.json) als JSON einfügen. Die Vorlage enthält 69 Widgets einschließlich des Hintergrundbildes. Der Editor vergibt beim Einfügen neue IDs.

- Das erste Widget ist ein Basic-Bild mit [Grundstück, Böden und Möbeln](widgets/vis-2-widgets-smartrooms/grundlage.svg). Die Straße liegt links, der Garten rechts. Dieses Bild kannst du durch deinen eigenen Plan ersetzen.
- Neun Innenräume sowie Garage, Carport, Einfahrten, Terrasse, Garten und Vorgarten sind einzeln verschiebbar. Vier Kameras und eine Windrose liegen darüber.
- Die Kopfzeile enthält die Raumfilter. Die Schaltflächen für KG, EG und OG erscheinen in der Laufzeit, sobald du die entsprechenden VIS-Ansichten auswählst.

**Erster Funktionstest** — Den Raum „Wohnen“ markieren und unter **Klima → Isttemperatur** einen numerischen Datenpunkt wählen. Danach unter **Licht → Licht · Status und Schalter** einen booleschen Datenpunkt zuordnen. Das VIS-Projekt speichern und die Laufzeitansicht öffnen. Bei eingeschaltetem Licht wird der Boden gelb. Erst nach Prüfung der Ziel-IDs **Steuerung erlauben** aktivieren. Der Bearbeitungsmodus blockiert Schaltbefehle.

## Räume einrichten

| Einstellung | Verhalten |
| --- | --- |
| Raumform bearbeiten | Rechteck oder L-Form wählen, Ecken ziehen oder X und Y als Prozentwert eingeben. Ein Tipp auf die Wandnummer fügt einen Eckpunkt ein. Drei bis 32 Ecken sind möglich. |
| Boden und Wand | Farbe je Raum. Der Boden ist anfangs transparent. Bei einem fertigen Plan lässt sich **Wände zeichnen** abschalten. |
| Außenwände | Wände aneinanderliegender Raumflächen in derselben Ansicht werden automatisch als Innenwände erkannt, auch bei Teilüberdeckung entlang einer Kante. Außenkanten bleiben kräftiger. Die Stärke ist fest. Widgets ungedreht und bündig platzieren. |
| Fenster und Tür | Bis zu zwei Fenster und eine Tür je Raum. Im Formeditor **Fenster & Tür** öffnen, F1, F2 oder Tür wählen und auf eine Wand tippen. Vorhandene Öffnungen lassen sich auf eine andere Wand ziehen. Breite und Türanschlag sind einstellbar. Die Position läuft von 0 bis 100 % in Zeichenrichtung. Für ein Rechteck ist die Reihenfolge oben, rechts, unten, links. Wand 0 blendet die Zeichnung aus. Ein zugewiesener Kontakt bleibt aktiv. Beim Einfügen einer Ecke werden Öffnungen der nächstgelegenen Wand zugeordnet. Große Formänderungen im Entwurf prüfen. |
| Filtergruppe | Kopfzeile und Räume verwenden standardmäßig „Haus“. Gleiche Gruppen wechseln gemeinsam zwischen Übersicht, Licht, Heizung und Saugen. Die Auswahl gilt lokal im geöffneten Browser. |
| Speicherung | Form, Farben, Positionen, Geräte-IDs und Szenen liegen in den Widget-Eigenschaften des VIS-Projekts. Nach **Übernehmen** das Projekt speichern. Den Raum für weitere Bereiche kopieren und die kopierten IDs sowie die Freigabe prüfen. |

### Datenpunkte und Befehle

- **Licht** liest einen booleschen Zustand und schaltet über dieselbe ID oder einen separaten Schalter. Bis zu vier Szenen erhalten jeweils Name, Ziel-ID und Wert. Ohne Ziel-ID bleibt die Szene ausgeblendet. „Aus“ und „An“ benötigen einen Schalter.
- **Klima** zeigt die Raumtemperatur in °C. Unter 22 °C ist die Markierung blau, von 22 bis einschließlich 24 °C grün, darüber orange bis rostfarben. Luftfeuchte in Prozent steht im Detail. Heizen und Kühlen haben jeweils einen booleschen Schalter und optional einen numerischen Sollwert. Die Auswahl im Dialog wechselt die Bedienelemente. Erst die Aktion darunter sendet einen Befehl. Die Solltemperatur ändert sich in Schritten von 0,5 °C innerhalb der eingestellten Grenzen.
- **Kontakte** akzeptieren `false` oder `0` für geschlossen, `true` oder `1` für offen und `2` für gekippt. Auch `closed`, `open` und `tilted` sind möglich. Offene Kontakte erscheinen orange.
- **Saugen** nutzt einen Status, optional einen Fortschritt in Prozent und bis zu vier Befehle für Start, Pause, Weiter und Station. Für raumbezogene Reinigung den passenden Segmentbefehl oder eine ioBroker-Szene zuweisen.
- **Szenen und Roboterbefehle** senden bei leerem Wert `true`. `false`, `true` und Dezimalzahlen mit Punkt sind typisiert. Für die Ziffer 5 als Text `"5"` eintragen. Komplexe Zuordnungen über Aliase oder Skripte abbilden.

### Was die Klimasperren leisten

Ein geöffnetes, gekipptes oder unbekanntes **zugeordnetes** Fenster blockiert Einschalten und Sollwertänderungen im Widget. Ausschalten bleibt möglich. Die Kühlung setzt einen als aus gemeldeten Heizschalter, eine Raumtemperatur über der eingestellten Grenze (Standard 24 °C) und beim Einschalten einen niedrigeren Kühl-Sollwert voraus, sofern dieser zugeordnet ist. Ein aktiver oder unklarer Kühlstatus sperrt das Heizen.

**Die automatische Abschaltung bei geöffnetem Fenster und die gegenseitige Verriegelung der Geräte gehören in ioBroker oder die Geräte selbst.** Die Oberfläche prüft den zuletzt empfangenen Zustand bei Bedienung. Sie schaltet beim Öffnen eines Fensters keine Geräte selbsttätig ab. Für zuverlässige Sperren auch bei geschlossenem Tablet oder gleichzeitiger Bedienung über andere Clients eine zentrale Regel vorsehen. Die Freigabe im Widget ersetzt keine ioBroker-Berechtigungen.

## Außenbereich

In VIS ein **Außenobjekt** einfügen und über **Motiv wechseln** eine der 39 Zeichnungen wählen. Jedes Element lässt sich einzeln positionieren, drehen, spiegeln und in der Deckkraft verändern. Die Vorlage enthält 46 Außenobjekte. Die Grafikdateien liegen im [SVG-Verzeichnis](widgets/vis-2-widgets-smartrooms/garden/).

| Auswahl | Beispiele und Bedienung |
| --- | --- |
| Bäume und Pflanzen | Acht Baumarten von Linde bis Palme, Hecke, Lavendel, Ziergras, Hochbeet und Kübel. |
| Mauern und Wege | Naturstein, Klinker, Gabione, Putz, Zaun, Tor und Wege. Für lange Mauern das Motiv strecken oder mehrere Teile aneinanderlegen. |
| Terrasse | Glasdach mit zwei Rahmenvarianten, Lamellendach, Sonnensegel, Markisen, Gartenmöbel und Pool. |
| Markisen | Ausfahrgrad fest einstellen oder einen Positionswert von 0 bis 100 % anzeigen. Bei umgekehrter Laufrichtung die Skala umkehren. Die Anzeige liest ausschließlich die Position. |
| Außenlicht | Sechs Leuchten mit je einer Grafik für An und Aus. Booleschen Status auswählen, optional einen getrennten Schalter zuordnen. Erst nach Freigabe und bei bekanntem Status lässt sich das Licht im Dialog schalten. |

## Weitere Widgets

| Widget | Konfiguration |
| --- | --- |
| Kopfzeile | Bis zu drei Etagen und vier zusätzliche Ansichten im Menü. Die beiden Hauszähler benötigen aggregierte numerische Datenpunkte. Die laufende Waschmaschine erscheint über einen booleschen Status und optional die Restzeit in Minuten. Antippen öffnet die zugeordnete KG-Ansicht. |
| Windrose | Windrichtung aus 0–360 Grad, 0° steht für Nord. Geschwindigkeit und optionale Böen in km/h oder m/s. Die Anzeige rechnet in km/h und Beaufort um. |
| Kamera | Pro Standort ein Widget. Eine Bild-URL oder ein Datenpunkt mit URL liefert das Einzelbild. Der Datenpunkt hat Vorrang. Bei HTTPS muss auch die Quelle HTTPS verwenden. Am besten eine lokale, zugriffsgeschützte Snapshot-Route ohne eingebettete Zugangsdaten nutzen. Intervall 0 deaktiviert die Aktualisierung, sonst mindestens 5 Sekunden. Deckkraft gilt für die Übersicht. Antippen vergrößert das Bild. |

## Entwicklung

Nach dem Auschecken des Repositorys im Projektverzeichnis ausführen.

```sh
npm test
npm pack
```

Die ES-Module liegen direkt unter [widgets/vis-2-widgets-smartrooms](widgets/vis-2-widgets-smartrooms/). Die Datei `customWidgets.js` stellt die fünf Komponenten über die Module-Federation-Schnittstelle bereit und nutzt React aus dem VIS-Host. Es sind keine zusätzlichen Laufzeitpakete oder Build-Schritte erforderlich. Die Tests prüfen unter anderem Raumgeometrie, Schaltbedingungen, Beispieldaten und das Laden der Komponenten mit einer simulierten Host-Schnittstelle.

### Offline-Planer bauen

Im Stammverzeichnis lassen sich die mitgelieferten SVG-Dateien mit `npm run garden` neu erzeugen. Für den separaten Planer im Unterordner die festgelegten React-Versionen installieren und die HTML-Datei bauen.

```sh
cd planner
npm install
npm run build
```

Die erzeugte HTML-Datei im Ordner `planner` enthält den Editor, die Bibliotheken, die Grafiken und die Beispielansicht. Sie funktioniert nach dem Build ohne Server. Das Adapterpaket wird unabhängig davon im Stammverzeichnis mit `npm pack` gebaut.

## Lizenz

[MIT · Copyright (c) 2026 BlueBook4](LICENSE)
