# SORA — gameplay en graphics

Review van versie 9c16c33. Uitgangspunt is een ontspannen rit op één overzichtelijke route, met ruimte om beter te leren driften.

## Wat behouden blijft

De zonsondergang, het turquoise silhouet van de auto en de warme bochtpijlen maken de route goed leesbaar. De tunnel, kustweg en brug geven de korte rit een duidelijk verloop. Automatisch gas en zachte begrenzing passen bij het gewenste tempo. Behoud de mogelijkheid om zonder tijdsdruk te finishen.

## Rijtests

De stuur- en snelheidsberekening uit game.js is afzonderlijk doorgerekend met stappen van 10 ms over 2.600 meter. De bochttests sturen volledig zodra de absolute waarde van turn(s) boven 0,10 komt. Daarbuiten laten ze het stuur los. Bij de drifttest geldt dezelfde regel voor spatie. Dit zijn reproduceerbare simulaties. Ze meten geen menselijke rondetijden, invoervertraging of beeldfrequentie.

| Invoer | Rittijd | Grootste afwijking van het midden |
|---|---:|---:|
| Meesturen in de bocht | 51,69 s | 4,74 m |
| Meesturen en spatie in de bocht | 53,62 s | 5,03 m |
| Geen invoer na de start | 54,42 s | 1,65 m |
| Tegen de bocht in sturen | 64,27 s | 5,58 m |
| Continu rechts | 79,58 s | 5,58 m |
| Continu remmen | 200,86 s | 1,22 m |

## Prioriteit 1 — Geef de speler controle over de drift

- Zonder invoer staat de driftmeter 22,34 seconden boven de drempel. De weg bepaalt een groot deel van de draaihoek. Spatie vergroot die hoek en verlaagt de doelsnelheid. De zijdelingse beweging reageert alleen indirect via de snelheid. Zie game.js regels 360–374 en 407–408.
- Laat loslaten stabiliseren. Laat spatie de achterbanden minder grip geven, zodat de gekozen lijn merkbaar verandert. Laat soepel terugsturen grip herstellen. Beperk de stuurhulp vooral tot de buitenste strook en behoud de zachte vangrail.
- Test op de linkerbocht rond 730 meter. Vergelijk bij gelijke beginsnelheid insturen, kort driften en spatie vasthouden. Een korte goed getimede drift moet een bruikbare uitrijlijn geven. Lang vasthouden mag snelheid kosten. Een beginner moet nog steeds veilig door de bocht komen.
- De rem stuurt naar 13 m/s, ongeveer 47 km/u. Kies expliciet voor vertragen of geef de speler de mogelijkheid om bij lang indrukken stil te staan. Op mobiel ontbreken aparte rem- en driftknoppen. Test gelijktijdig sturen en driften met twee vingers.

## Prioriteit 2 — Maak snelheid en grip zichtbaar

- In het referentiefragment zoomt de camera bij het wegrijden duidelijk uit (3:30–3:34). In SORA bereikt de camera bij 162 km/u de maximale afstand en beeldhoek. Test wat extra ruimte tussen 160 en 200 km/u en een kleine, gedempte zijdelingse beweging tijdens de drift. Houd de horizon rustig.
- Rond 4:05 zijn de sporen en rook in de video goed zichtbaar. In SORA blijven in de kustbocht losse rookvlekken en rechte segmenten zichtbaar. Verbind de bandcontactpunten tot twee doorlopende stroken die de helling volgen. Laat rook meegaan met de snelheid en vervagen als de grip terugkomt.
- Laat de driftbalk aangeven wanneer je de auto soepel kunt rechttrekken. Nu toont hij alleen de grootte van de hoek. Gebruik ook vorm of tekst, zodat de speler niet alleen op kleur hoeft te letten.

## Prioriteit 3 — Laat de omgeving op de auto reageren

- In de tunnel rond 3:42 van de referentie glijdt warm licht over de carrosserie. Laat de helderheid van dak, lak en achterruit variëren bij elke plafondlamp. Bouw de overgang bij de tunnelmond geleidelijk op. Controleer de beelden bij 288, 323 en 400 meter.
- De bomen langs de kust hebben vaak dezelfde ronde kroon en de gevels herhalen zich. Wissel compacte en hoge silhouetten af en laat enkele openingen voor het uitzicht op het water. Behoud de zichtlijn naar de pijlen.
- Controleer de schaduw onder de banden en de aansluiting van de sporen op hellingen bij maximale drift. Geef dit voorrang boven extra glanseffecten.

## Verificatie voor een volgende versie

Herhaal de zes rijtests en leg de in- en uitrijsnelheid bij 730 meter vast. Laat een nieuwe speler de rit zonder uitleg proberen. Controleer tweevingerbediening op een echte telefoon. Meet de frametijden op de startstraat, in de tunnel en bij de bomen. De huidige resolutieregeling in game.js regels 410–422 verlaagt de resolutie bij langdurig lage beeldfrequentie en herstelt die pas bij een resize. Voeg geleidelijk herstel toe als metingen aantonen dat de belasting weer daalt.

De grafische beoordeling gebruikt eerdere browserbeelden van SORA en de eerder bekeken beelden uit de aangeleverde video van 3:30 tot 4:30. De prestaties op een fysieke telefoon en de geluidskwaliteit zijn niet beoordeeld.
