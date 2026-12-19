# SORA · Sunset Trails

## Uitgangspunt

Verse clone van mariniscool/racing5000, main 0d7233f (PR 34). Er waren geen lokale werkbranches of wijzigingen. Alleen origin/restore/classic-ui-audio had een niet-samengevoegde commit, een oudere interface- en audiowijziging. Die branch is ongemoeid gelaten. Geen Evolution-commit gevonden in de opgehaalde historie, beschikbare branches of PR-heads. De basis heeft 606 rijcontroles, ondanks de 456 in AGENTS.md en de 788 uit de opdracht. Geen externe referentiebeelden beschikbaar. De vergelijkingen gebruiken dezelfde routeposities op main.

## Inventarisatie vóór wijzigingen

| Status | Onderdeel en bewijs |
| --- | --- |
| Goed werkend | drive.js dempt zijwaartse beweging bij tegensturen en biedt stuurhulp. play.js heeft cameraveren, landingsreactie en sprongshots. Sneeuw, aurora, lichtstralen, niveaus LOW/MEDIUM/HIGH, sectortraining, klassement, archief, ideale rit en dagdoelen zijn aanwezig. |
| Verbeterbaar | De boost varieert al van 1,2 tot 2 s. De les belooft altijd 1,65 s (audit 15 december M7). De HUD toont geen voorspelling. De bestaande reflecties van neonlichten zijn op sommige plekken nauwelijks zichtbaar. De gevels bij 6.200 m zijn donker om de oversteek vrij te houden. |
| Gedeeltelijk | Snelheid, slip en tegenstuur beïnvloeden grip en de carrosserie reageert op versnelling. Geen belasting per wiel. De wielen delen de uitveerbeweging. Op MEDIUM en HIGH bewegen vallende bladeren en buigen sommige ronde bomen, dennen en cipressen mee met de wind (game.js, sway). De verre bossen in terrain.js en de lage struiken zijn statisch. De busstunt is er, zonder eigen trainingsknop. |
| Niet gevonden | Vrij rijden, aparte Sky Line, regen, spray, driftrangen, gondels, herkenbare berghutten, garage, fotomodus, cosmetische beloningen en actieve besttijdghost. De functie skyline bouwt stadsgebouwen. Beide routes volgen één centers-array. |
| Technisch probleem | MEDIUM kan bij trage frames terugvallen naar LOW tot de volgende reset. Per frame worden tegelcodes gesplitst. Instanced bomen gebruiken voor iedere tegel dezelfde grote bol. De zee kan veel pixels achter ondoorzichtige gebouwen inkleuren. |

## Keuze

Schaal laag, middel, hoog. Kosten betreffen extra werk per gerenderd beeld. Risico betreft fouten in bestaande systemen.

| Kandidaat | Beeld | Spel | Risico | Kosten | Originaliteit | Meerwaarde |
| --- | --- | --- | --- | --- | --- | --- |
| Zichtbaarheid en kwaliteitsherstel | hoog | middel | middel | laag | laag | hoog |
| Regen, wielnevel, licht bij oversteken | hoog | laag | laag | laag | middel | hoog |
| Driftvoorspelling en reeksen | middel | hoog | laag | laag | middel | hoog |
| Persoonlijke lijn met tijdverschil | middel | hoog | middel | laag | middel | hoog |
| Echte splitsing | hoog | hoog | hoog | hoog | hoog | onzeker |
| Cosmetische garage | middel | laag | middel | middel | laag | laag |

De eerste vier zijn uitgevoerd. Een splitsing zou aparte rijbanen, afstandsmeting, cameracoördinaten, verkeer en botsingen vereisen. Een rijlijn vertelt waar de vorige rit sneller was en bedekt minder verkeer dan een tweede auto. De lijn bemonstert om de 4 m op de eerstvolgende simulatiestap. Het verschil is een indicatie, vooral bij stilstand of straffen. De officiële klok gebruikt de bestaande stappen van 10 ms. Opslag is per route en regelversie gekoppeld aan record-ID en tijd. Een oude score zonder spoor blijft geldig. Alleen een nieuw record levert een lijn op.

Regen en opspattend water gebruiken één gedeelde buffer en één extra tekenopdracht in Light City. Bij stilstand en in de lucht stopt de spray. LOW en nul camerabeweging tonen geen deeltjes. De natte weg gebruikt de bestaande shader. De lichtlijsten boven het zebrapad laten het zicht op de voetgangers vrij. Na beoordeling van de eerste beelden is de spray breder en beter zichtbaar gemaakt.

De grafische regeling probeert na minstens vijf seconden met voldoende ruimte op de maximale resolutie het gekozen niveau opnieuw. Nieuwe pogingen wachten langer. De eerdere proef met uitdunnen van verre bomen is verworpen. De uiteindelijke versie houdt de aantallen per niveau, de zichtafstand, de schermlimieten en de shaderkwaliteit aan. De zee volgt de overige ondoorzichtige objecten en gaat nog steeds vóór de lucht. Bij het afbakenen van bossen tellen kroonbreedte en de vertekening aan de horizon mee.

## Ritten

Chromium, volledige simulaties met 10 ms stappen. Dezelfde resultaten voor en na. De drie actieve strategieën remmen voor voetgangers en ontwijken langzamer verkeer. De laatste strategie probeert maximaal te laden waar de bocht dat toelaat en mijdt drifts tijdens het ontwijken. Het is geen optimale routezoeker.

| Invoer | Kort | Lang |
| --- | --- | --- |
| Uitsluitend gas | crash 898 m | crash 1.568 m |
| Actief sturen | 51,10 s | 205,60 s |
| 0,75 s driften | 48,62 s, 7 boosts | 197,47 s, 28 boosts |
| Getimede exits | 47,73 s, 2 PERFECT | 198,68 s, 4 PERFECT |

De actieve bestuurder haalt zilver. De eenvoudige bot haalt op beide routes SORA (grenzen 48,82 en 197,97 s). De getimede bot haalt SORA en goud. Een maximale boost weegt niet altijd op tegen langer glijden of een gemiste volgende bocht. Daarom belonen reeksen de techniek zonder snelheidsbonus. De hoogste medaille blijft relatief toegankelijk. Geen wijziging aan tijden, medailles, versie 8 of archief. De opmerking over alleen gas in leaderboard.js is geen beschrijving van een rit zonder remmen.

## Rendering en beperkingen

Chromium met SwiftShader op 960 × 540, MEDIUM. Op tien vaste posities op de lange route is telkens een opwarmbeeld en een meetbeeld getekend. De meting omvat de nabewerking. Voor de locatiebeelden is de auto na een gesimuleerde start verplaatst. De aparte driftbeelden komen uit een tweede rit op de korte route. De schermen zijn zonder framesampling vastgelegd.

| Maatstaf | Main | Sunset Trails |
| --- | ---: | ---: |
| Tekenopdrachten, som van tien beelden | 1.763 | 1.726 |
| Driehoeken, som van tien beelden | 1.255.198 | 1.216.702 |
| Driehoeken bij 10.420 m | 300.744 | 282.264 |
| Geometrieën, hoogste gemeten aantal | 325 | 319 |
| Texturen, hoogste gemeten aantal | 37 | 37 |
| Mediane tijd in draw() | 5,85 ms | 5,50 ms |
| Mediaan met synchronisatie via readPixels | 1.391 ms | 1.438 ms |

De renderer verwerkt minder geometrie, terwijl de mediane tijd inclusief synchronisatie iets hoger uitviel. In Light City kost regen één extra tekenopdracht. De tijd in draw() omvat ook mogelijk wachten op de renderer. Losse beelden, softwarematige rendering en gedeelde processortijd zijn onvoldoende voor een uitspraak over stabiele fps. Een hardware-GPU, geïsoleerde GPU-tijden, geheugengebruik in bytes, de precieze oorzaak van de eerdere MEDIUM-regressie en het doel van 60 fps zijn niet geverifieerd.

## Controle

- Node draaide alle 642 rijcontroles, waaronder 36 nieuwe controles voor voorspelling en beloning op 30 tot 240 Hz.
- build.py bundelde 16 scripts. Alle 36 bestanden in de bron-zip zijn vergeleken met de originelen.
- De integratietest slaagde op beide routes en de twee oefenscenario’s met LOW, MEDIUM en HIGH. De aantallen waren 1.412, 2.654, 1.425 en 2.607. De integratierun ging vooraf aan de laatste CSS-aanpassing voor kleine schermen.
- De cloudbrowser blokkeerde file://. De tijdelijke testadapter serveerde de zelfstandige HTML op localhost en nam de testopslag mee tussen scenario’s. Main bevatte geen SORA_SAMPLE. Een aparte adapter gaf voor de regressietests alleen WebGL-frames 2, 352 enzovoort door. De simulatiestappen en alle asserties bleven actief. Een volledige renderregressie is niet afgerond.
- De lay-outtest vond op 760 × 480 een overlap van Practice met de les en het finishbericht. Na het aanpassen van de breedte en knopmarges slaagden 760 × 480, 1024 × 768 en 1280 × 720 met dezelfde framesampling.
- Een aparte Node-meting van terrain.frame op reeds geladen tegels bij 110, 3.670, 6.200 en 10.420 m gaf per locatie 0,28–0,59 ms vóór en 0,07–0,16 ms na de wijziging. Dit zijn medianen van acht afwisselende reeksen van 500 aanroepen op een gedeelde CPU. Deze meting is exclusief het maken van nieuwe tegels, WebGL en alle andere spelcode.
