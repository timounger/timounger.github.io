# 3D-Personen für das Festzelt - Anleitung

Wie man fertige Personenmodelle besorgt, aufbereitet und im Projekt ablegt,
damit sie im Festzelt der BonPrinter-Box-3D-Ansicht die selbst gebauten Figuren
ersetzen können.

## Inhalt

- [Kurz gesagt](#kurz-gesagt)
- [Wichtig vorab: Lizenz](#wichtig-vorab-lizenz)
- [Quelle 1: Quaternius (empfohlen)](#quelle-1-quaternius-empfohlen)
- [Quelle 2: Kenney](#quelle-2-kenney)
- [Quelle 3: Mixamo (nur Bewegungen)](#quelle-3-mixamo-nur-bewegungen)
- [Umwandeln und verkleinern mit Blender](#umwandeln-und-verkleinern-mit-blender)
- [Wo die Dateien hinkommen](#wo-die-dateien-hinkommen)
- [Prüfen vor dem Ablegen](#prüfen-vor-dem-ablegen)
- [Was danach im Code passiert](#was-danach-im-code-passiert)

## Kurz gesagt

1. Ein Paket mit Menschenmodellen im Format **glTF/GLB** herunterladen, am
   besten von **Quaternius** (frei nutzbar, CC0).
2. Je eine Frau und einen Mann aussuchen, die **Bewegungen** enthalten (gehen,
   stehen, sitzen).
3. Die Dateien als `woman.glb` und `man.glb` nach
   `website/public/pos-demo/people/` legen.
4. Eine `LIZENZ.txt` mit Quelle und Lizenz danebenlegen.
5. Bescheid geben, dann baue ich sie ein.

## Wichtig vorab: Lizenz

Die Webseite und das Repository sind **öffentlich**. Alles, was unter
`website/public/` liegt, kann jeder herunterladen. Deshalb nur Modelle nehmen,
deren Lizenz das **Weitergeben** erlaubt:

| Lizenz                                                 | Geeignet?       | Bemerkung                                                             |
| ------------------------------------------------------ | --------------- | --------------------------------------------------------------------- |
| CC0 (gemeinfrei)                                       | ja              | keine Bedingungen, keine Namensnennung nötig                          |
| CC BY                                                  | ja              | Urheber muss genannt werden (z. B. im Impressum oder in `LIZENZ.txt`) |
| CC BY-NC                                               | nein            | nicht kommerziell; die Seite wirbt für ein Produkt                    |
| "Nur zur Nutzung, nicht zur Weitergabe" (z. B. Mixamo) | nur eingebettet | siehe [Mixamo](#quelle-3-mixamo-nur-bewegungen)                       |
| ohne Angabe                                            | nein            | dann ist nichts erlaubt                                               |

Die Lizenz steht meist auf der Download-Seite oder als Textdatei im
heruntergeladenen Paket. Diese Textdatei aufheben.

## Quelle 1: Quaternius (empfohlen)

- Webseite: <https://quaternius.com>
- Lizenz: CC0, also frei nutzbar, auch kommerziell und öffentlich
- Stil: einfach, freundlich, wenige Polygone, passt zur übrigen Szene
- Kosten: kostenlos (freiwillige Spende möglich)

So vorgehen:

1. Auf der Seite nach Paketen mit Menschen suchen, z. B. **"Ultimate Animated
   Character Pack"**, **"Universal Base Characters"** oder **"Universal
   Animation Library"** (die Namen können sich ändern; gesucht sind animierte
   Menschen, keine Monster).
2. Download wählen (meist über itch.io oder Google Drive). Im Paket gibt es
   Ordner nach Format: **glTF** bzw. **GLB** nehmen, nicht FBX oder OBJ.
3. Das Paket in einen eigenen, leeren Ordner außerhalb des Projekts entpacken,
   z. B. `C:\Downloads\quaternius\`.
4. Eine Frau und einen Mann aussuchen, die möglichst neutral gekleidet sind.
   Die Farben der Kleidung stelle ich im Code um (Personal schwarz, Musiker grau
   mit roter Weste, Gäste bunt), dafür muss die Kleidung ein eigenes Material
   haben. Das ist bei Quaternius in der Regel so.
5. Ansehen kann man die Datei vorher ohne Installation, siehe
   [Prüfen vor dem Ablegen](#prüfen-vor-dem-ablegen).

## Quelle 2: Kenney

- Webseite: <https://kenney.nl/assets> (Suche nach "Animated Characters")
- Lizenz: CC0
- Stil: deutlich mehr Spielzeug-Optik als Quaternius

Ablauf wie bei Quaternius. Nur nehmen, wenn Quaternius optisch nicht passt.

## Quelle 3: Mixamo (nur Bewegungen)

- Webseite: <https://www.mixamo.com> (kostenloses Adobe-Konto nötig)
- Stärke: sehr viele Bewegungen, z. B. "Walking", "Sitting Idle", "Carrying",
  "Playing Trumpet", "Conducting"
- Lizenz: Nutzung in eigenen Projekten erlaubt, aber die **Rohdateien dürfen
  nicht einzeln weitergegeben** werden.

Weil unser Repository öffentlich ist, gilt:

- Mixamo-Figuren selbst **nicht** verwenden.
- Mixamo nur nutzen, um einer **Quaternius-Figur** zusätzliche Bewegungen zu
  geben: In Mixamo die eigene Figur hochladen ("Upload Character"), Bewegung
  auswählen, herunterladen (Format FBX, "Without Skin" bei Bewegungen), dann in
  Blender zur Figur hinzufügen und alles zusammen als **eine** GLB exportieren.
  So liegt nur die fertige, eingebettete Figur im Projekt.
- Im Zweifel erst nur Quaternius nehmen; dessen Bewegungen reichen für den
  ersten Versuch (gehen, stehen, sitzen).

## Umwandeln und verkleinern mit Blender

Nur nötig, wenn die Datei kein GLB ist, Bewegungen zusammengeführt werden sollen
oder die Datei größer als etwa **3 MB** ist.

1. Blender installieren (kostenlos): <https://www.blender.org/download/>
2. `Datei > Importieren` mit dem passenden Format (glTF, FBX).
3. Überflüssiges löschen (Kamera, Licht, Boden, Waffen o. Ä.).
4. `Datei > Exportieren > glTF 2.0 (.glb/.gltf)` mit diesen Einstellungen:
   - Format: **glTF Binary (.glb)**
   - Einschließen: nur "Ausgewählte Objekte", falls mehr in der Szene ist
   - Animation: **an**, "Alle Aktionen" bzw. "NLA-Spuren", damit alle
     Bewegungen mitkommen
   - Daten > Komprimierung: **Draco an** (macht die Datei oft 5- bis 10-mal
     kleiner)
   - Texturen: wenn möglich auf 1024 x 1024 Pixel oder kleiner verkleinern
5. Die Bewegungen eindeutig benennen, damit ich sie im Code finde: `walk`,
   `idle`, `sit` (weitere nach Bedarf, z. B. `carry`). Der Name steht in Blender
   im "Action Editor" bzw. in der Dope Sheet-Ansicht.

## Wo die Dateien hinkommen

```text
website/public/pos-demo/people/
  alica.glb      Bedienung Alica (je Person eine Datei mit Bewegungen)
  jenny.glb      Bedienung Jenny
  roland.glb     Bedienung Roland
  ute.glb        Bedienung Ute
  guest-woman-1.glb … guest-woman-4.glb   Vorlagen für Gäste (Frauen)
  guest-man-1.glb … guest-man-4.glb       Vorlagen für Gäste (Männer)
  timo-register.glb                       ich an der Kasse (ohne Uniform)
  LIZENZ.txt     Quelle, Paketname, Lizenz, Download-Datum, Bearbeitungen
```

- Ordner `people` unter `website/public/pos-demo/` neu anlegen.
- Dateinamen klein und ohne Leerzeichen. Neue Dateien bitte zuerst außerhalb
  des Projekts ablegen (z. B. `C:\Downloads\quaternius\`); ich baue daraus
  die fertige Person und lege nur diese hier ab.
- Nicht das ganze entpackte Paket hineinkopieren, nur die ausgewählten Dateien.
  Alles unter `public` wird mit der Seite veröffentlicht und vergrößert das
  Repository dauerhaft.
- Beispiel für `LIZENZ.txt`:

  ```text
  woman.glb, man.glb
  Quelle: Quaternius, "Ultimate Animated Character Pack"
  https://quaternius.com
  Lizenz: CC0 1.0 (gemeinfrei)
  Heruntergeladen am: 03.12.2026
  Bearbeitet: in Blender zusammengeführt und mit Draco komprimiert
  ```

## Prüfen vor dem Ablegen

Ohne Installation im Browser:

1. <https://gltf-viewer.donmccurdy.com> öffnen (läuft lokal im Browser, die
   Datei wird nicht hochgeladen).
2. Die `.glb` ins Fenster ziehen.
3. Prüfen:
   - Die Figur steht aufrecht und schaut nach vorn.
   - Unter "Animation" sind die Bewegungen aufgelistet und spielen ab.
   - Rechts unten bzw. im Info-Bereich: Anzahl Dreiecke unter etwa **10.000**
     je Figur, sonst wird das Festzelt mit rund 200 Personen zu langsam.
   - Dateigröße unter etwa **3 MB**.

## Dateien klein halten (Packen)

Alle Modelle unter `website/public/pos-demo/people/` und
`website/public/pos-demo/instruments/` sind gepackt. Nach dem Ablegen oder
Ändern einer `.glb`-Datei im Ordner `website` ausführen:

```text
npm run models:compress
```

Das Skript `scripts/compress-models.mjs`

- nimmt die Bewegungen (walk, idle, sit) heraus, wenn sie mit denen der Männer
  oder der Frauen übereinstimmen. Diese liegen nur einmal in `clips-men.glb`
  und `clips-women.glb`; die Datei der Person nennt nur noch ihren Satz
  (`asset.extras.clips`);
- entfernt Reste des Konverters an den Knochen (`extras`);
- rundet die Zahlen der Körper weiter, als man sehen kann:
  - Eckpunkte auf ein Raster von 1/8192 Einheit (bei einer Person höchstens
    0,02 mm daneben),
  - Normalen auf 8 Bit (höchstens 0,4 Grad gedreht),
  - Gewichte der Knochen auf 8 Bit (die Summe je Punkt bleibt genau 1);
- ordnet Punkte und Dreiecke so, dass sie sich gut packen lassen (das Bild
  bleibt dasselbe);
- speichert die Eckpunkte als ganze Rasterschritte ab der untersten Ecke des
  Modells (`asset.extras.places`: Raster und Ursprung). Der Lader der Seite
  rechnet daraus exakt dieselben Positionen zurück. **Achtung:** Andere
  Betrachter (z. B. der glTF-Viewer oben) zeigen eine gepackte Datei deshalb
  verzerrt; zum Ansehen die ungepackte Quelldatei nehmen;
- schreibt die Ruhewerte des Skeletts nur so lang, wie sie genau sind;
- packt alles mit Meshopt (`EXT_meshopt_compression`). Skelett und Bewegungen
  werden nicht gerundet;
- markiert eine fertige Datei (`asset.extras.packed`), damit sie nicht noch
  einmal gerundet wird, und liest jedes Ergebnis vor dem Schreiben zurück.
  Ein zweiter Lauf ändert nichts.

Stand 12.12.2026: 62 Modelle und 2 Dateien mit Bewegungen, ursprünglich
35,6 MB, jetzt 6,0 MB (übertragen mit gzip rund 4,1 MB). Die Tests in
`lib/person-model.test.ts` prüfen, dass jede Datei gepackt ist und die
Personen zusammen unter 6,5 MB bleiben.

### Laden in der Seite

- `components/model-loader.ts` entpackt die Dateien (Meshopt-Decoder von
  three.js), rechnet die Rasterschritte in Positionen zurück und hängt die
  gemeinsamen Bewegungen an.
- Die Dateien laden über eine Warteschlange (`lib/load-queue.ts`), sechs
  gleichzeitig: zuerst die Bewegungen und die Bedienungen (danach
  verschwindet der Ladebildschirm), dann Gäste und Helfer. Das Orchester
  lädt erst, wenn die Kamera in seine Nähe kommt.
- Der gesamte Zelt-Code steckt hinter `components/festival-kit.ts` und wird
  erst geladen, wenn das Festzelt zum ersten Mal eingeblendet wird.

## Was danach im Code passiert

Das übernehme ich, sobald die Dateien liegen:

- Die Modelle werden erst geladen, wenn man in der 3D-Ansicht das Festzelt
  öffnet. Die normale Kassenansicht bleibt so schnell wie jetzt.
- Zuerst wird **eine Bedienung** ersetzt (mit Gehbewegung), damit Optik und
  Ladezeit beurteilt werden können.
- Danach, wenn es gefällt:
  - Bedienungen und Köche bewegen sich voll.
  - Gäste und Musiker werden in einer festen Pose dargestellt und vielfach
    wiederholt, weil das deutlich weniger Rechenleistung kostet.
- Plätze, Laufwege und Abstände kommen weiter aus der bestehenden Planung; die
  Tests dafür bleiben unverändert.

## Gäste, Personal und ich: feste Vorlagen

Die Gäste werden nicht einzeln gebaut, sondern aus **8 Vorlagen** (4 Frauen,
4 Männer) zusammengesetzt:

- Die Vorlagen unterscheiden sich in Frisur, Bart, Brille, Kopfform (breiter,
  schmaler, länger) und Körperbau.
- Jede Vorlage gibt es in **zwei Aussehen**: andere Haarfarbe, Kleidungsfarben
  und teils Hautfarbe. So entstehen 16 verschiedene Gäste.
- Die Aussehen wechseln von Platz zu Platz. Am selben Tisch sitzen nie zwei
  gleiche.
- Jedes Aussehen wird einmal sitzend gestellt, "eingefroren" und dann an allen
  seinen Plätzen wiederholt. Das hält das Festzelt mit rund 170 Gästen flüssig.
- Die zwei Kunden an der Kasse sind ebenfalls Gäste-Vorlagen.

Die Bedienungen (Alica, Jenny, Roland, Ute) tragen ein **schwarzes T-Shirt
und eine schwarze Hose**, dazu Schürze und Namensschild.

Das übrige Personal und ich tragen ein **weißes Oberteil und eine schwarze
Hose**:

- die Helfer an Theke und Bar (Gäste-Vorlagen in Personalkleidung): je zwei
  Frauen an der Essens- und an der Getränkeausgabe, Männer an den zwei
  Zapfhähnen, an der Bierausgabe und an der Hähnchenausgabe;
- die zwei Köche an Grill und Fritteuse, beide Männer (laufen und arbeiten;
  die Grillzange bleibt in der Hand);
- die Person an der Kasse: Ute von den Klarinetten (Datei
  `ute-clarinet.glb`, rechte Hand am Bildschirm, linke auf dem Tisch);
- der Helfer vor dem Hähnchengrill: Matthias G. von den Trompeten (Datei
  `matthias-g.glb`);
- der Helfer am Geschirrmobil: Steffen vom Saxophon (Datei
  `steffen-sax.glb`).

Die drei Musiker tragen dabei nicht die Uniform, sondern wie das übrige
Personal Weiß und eine schwarze Hose.

Bis die Dateien geladen sind, sind weiter die einfachen Figuren zu sehen.

Wo das im Code steht:

- Vorlagen und Aussehen: `GUEST_FIGURES`, `HELPER_FIGURES`, `COOK_FIGURES` und
  `FESTIVAL_FIGURE_REPEATS` in `lib/festival-people.ts`;
- ich an der Kasse: `FESTIVAL_CASHIER`;
- das Einfrieren: `bakeFigure` in `components/person-figure.ts`.
