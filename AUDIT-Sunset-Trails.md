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
| Kabelbaan, hutten en bodemaansluiting | hoog | laag | laag | laag | hoog | hoog |
| Echte splitsing | hoog | hoog | hoog | hoog | hoog | onzeker |
| Cosmetische garage | middel | laag | middel | middel | laag | laag |

De eerste vijf zijn uitgevoerd. Het wielcontact is als technisch defect in de bestaande voertuigweergave gecorrigeerd. Een splitsing zou aparte rijbanen, afstandsmeting, cameracoördinaten, verkeer en botsingen vereisen. Een rijlijn vertelt waar de vorige rit sneller was en bedekt minder verkeer dan een tweede auto. De lijn bemonstert de rit om de 4 m. Het verschil is een indicatie, vooral bij stilstand of straffen. De officiële klok gebruikt de bestaande stappen van 10 ms. Opslag is per route en regelversie gekoppeld aan record-ID en tijd. Een oude score zonder spoor blijft geldig. Alleen een nieuw record levert een lijn op.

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

## Verfijning na het eerste speelbare resultaat

### Wielcontact en landingen

De auto op main heeft al een gedempte carrosserie met rol, duik, terugslag en een aparte landingsveer. De visuele stand van elk wiel was echter afgeleid van dezelfde pitch en uitveerafstand. De neus bleef na touchdown nog naar beneden wijzen. In een simulatie op de gewone schans en het busplatform met beginsnelheden van 25, 45, 55 en 70 m/s lag de maximale afwijking direct na de landing tussen 24,2 en 31,8 cm. In de zijcamera is op 2.315,60 m het voorwiel gedeeltelijk onder de weg zichtbaar.

De renderer bepaalt nu voor elk wiel het lokale contactpunt en vangt de overgang bij het einde van een schans op met de helling van het platform. De auto komt in de laatste 80 cm van de daling geleidelijk vlak. De ophanging blijft in vrije vlucht uitveren. In dezelfde acht rechte proefritten bedroeg de resterende afwijking van de berekende wielhoogte bij landing afgerond 0,000 m. Deze berekening gebruikt het lokale wegvlak, exclusief de algemene visuele hoogtecorrectie van de auto. De tweede opname op 2.315,60 m toont vier wielcentra op 0,36 m, tegenover 0,116 en 0,488 m. Dit is visuele vering. Er is geen nieuwe bandensimulatie of fysiek model voor belasting per wiel.

### Snow Peak

De foto’s lieten een lange, herhaalde reeks dennen en wegafscheidingen zien. De nieuwe verbinding bij 9.264 m heeft een boven- en dalstation met twee bewegende gondels. De eerste massieve toren ontnam het zicht op de vallei en is vervangen door open vakwerk. De gondels volgen de doorhang van de kabel en bevriezen wanneer camerabeweging uitstaat. De stations en zes hutten worden met de wegsecties geladen en weer vrijgegeven. De twee gondels hebben elk een eigen mesh. De hutten hebben drie varianten met verschillende hoogte, dakmaat en verlichting. Ze vormen decor en hebben geen botsingsvolume op de weg.

Een verticale doorsnede van de geladen MEDIUM-terreintegels bij 3.670 en 10.020 m vond 15 zwevende boomvoeten op 10.218 onderzochte posities. De grootste afstand tot de bodem was 1,08 m. De boomposities volgen nu de driehoek waarop ze staan. Dezelfde controle vond daarna op beide plekken geen zwevende boomvoeten, met evenveel exemplaren. De stammen naast de steile berm zijn verlengd. De test meet de statische geometrie vóór de vervorming aan de horizon.

### Persoonlijke recordlijn en rijstrategie

De lijn berekent de passage van elk punt tussen twee simulatiestappen en slaat de tijd op tot op de milliseconde. Het getoonde verschil is in honderdsten. Een gouden pijl markeert het vak van vier meter waarin tijdens de recordrit een geladen drift werd losgelaten. Het spoor wordt één keer opgebouwd bij het eerste gebruik per rit. De weergave gebruikt daarna een bewegend venster van maximaal 80 m. Dit vermijdt nieuwe vertexbuffers tijdens de rit. Er is geen extra voertuig dat een voetganger kan bedekken.

De aanvullende controles onderscheiden sturen van remmen. Zonder sturen maar mét tijdig remmen voor voetgangers was de tijd 52,10 en 219,60 s, beide brons. Continu rechts sturen met dezelfde remstrategie kostte 80,87 en 301,46 s. De bestuurder die actief uitwijkt, raakte op de lange route geen langzamere auto's, tegenover negen contacten zonder sturen.

Op de korte route kwam de strategie met getimede exits na twee sectoren 0,22 s later door dan de vaste driftstrategie. Op de finish was ze 0,89 s sneller. Op de lange route begon ze met 1,89 s achterstand aan de laatste sector en won daar 0,68 s terug. Een PERFECT is de langste boost voor die bocht, geen garantie op de snelste rit. De vaste strategie eindigde bij herhaling op beide routes op dezelfde honderdste en met dezelfde tussentijden.

### Proef met routevertakking

De bestaande viaducten op de Aurora Freeway worden door freeway() als decor gebouwd. De bewegende lichtlijnen zijn geen botsbare auto's. De huidige tijd, verkeerslogica, camera, crashanimatie en recordlijn gebruiken allemaal dezelfde lengtecoördinaat en de functie at(). De beschikbare code bevat geen berijdbare Sky Line.

Een losse geometrieproef op 8.310–8.640 m gebruikte voor de hoogte en de laterale afwijking een vloeiende sinus tot de vierde macht. Twee varianten komen 10 m hoger en 32 m opzij. Ze lopen over 131 m volledig vrij van de oorspronkelijke rijbaan. Met de bestaande bochten en hoogten leverde dit de volgende uitkomsten op.

| Tracé | Lengte | Kleinste bochtstraal | Grootste helling | Tijd bij constante 55 m/s |
| --- | ---: | ---: | ---: | ---: |
| Bestaand | 330,02 m | 240 m | 1,7% | 6,00 s |
| Rechts | 328,86 m | 93 m | 13,4% | 5,98 s |
| Links | 351,93 m | 80 m | 11,8% | 6,40 s |

De rechterboog verandert de stuurbelasting sterk terwijl de afstand vrijwel gelijk blijft. De linkerboog is beduidend langer. Deze waarden beschrijven uitsluitend geometrie. Een uitvoerbare versie vereist onder andere een eigen afstandstabel, controle op verkeer bij het samenvoegen, de juiste vangrail aan weerszijden van de splitsing en een route-ID bij elke recordmeting. De proef is buiten het spel gehouden. Er zijn geen finish- of botsingstests van een nieuwe vertakking uitgevoerd.

## Rendering en beperkingen

Chromium met SwiftShader op 960 × 540, MEDIUM. Op tien vaste posities op de lange route is telkens een opwarmbeeld en een meetbeeld getekend. De meting omvat de nabewerking. Voor de locatiebeelden is de auto na een gesimuleerde start verplaatst. De aparte driftbeelden komen uit een tweede rit op de korte route. De schermen zijn zonder framesampling vastgelegd.

| Maatstaf | Main | Sunset Trails |
| --- | ---: | ---: |
| Tekenopdrachten, som van tien beelden | 1.763 | 1.726 |
| Driehoeken, som van tien beelden | 1.255.198 | 1.219.250 |
| Driehoeken bij 10.420 m | 300.744 | 284.196 |
| Geometrieën, hoogste gemeten aantal | 325 | 319 |
| Texturen, hoogste gemeten aantal | 37 | 37 |
| Mediane tijd in draw() | 5,85 ms | 7,25 ms |
| Mediaan met synchronisatie via readPixels | 1.391 ms | 2.061 ms |

Over de tien posities verwerkte de renderer 2,9% minder driehoeken. De mediane tijd inclusief synchronisatie lag 48% hoger in de afzonderlijke meetsessies. Die sessies vonden op verschillende momenten plaats. In Light City kost regen één extra tekenopdracht. De tijd in draw() omvat ook mogelijk wachten op de renderer. Losse beelden, softwarematige rendering en gedeelde processortijd zijn onvoldoende voor een uitspraak over stabiele fps. Een hardware-GPU, geïsoleerde GPU-tijden, geheugengebruik in bytes, de precieze oorzaak van de eerdere MEDIUM-regressie en het doel van 60 fps zijn niet geverifieerd.

## Controle in één browsersessie

Beide offlinebestanden draaiden om en om onder Chromium en SwiftShader op MEDIUM, 960 × 540. Na opwarming van beide versies was de volgorde per locatie main, nieuwe versie, nieuwe versie, main. De tabel toont per locatie het gemiddelde van twee beelden inclusief synchronisatie via readPixels. De laatste kolommen tellen tekenopdrachten en driehoeken per beeld.

| Locatie | Main in ms | Snow Peak in ms | Tekenopdrachten oud → nieuw | Driehoeken oud → nieuw |
| --- | ---: | ---: | ---: | ---: |
| 110 m | 2584 | 2609 | 181 → 177 | 94213 → 92845 |
| 6200 m | 2676 | 2542 | 180 → 181 | 102804 → 103476 |
| 9220 m | 2906 | 3081 | 162 → 161 | 123202 → 122166 |
| 10420 m | 3724 | 3615 | 224 → 215 | 300744 → 284196 |

De medianen over acht meetbeelden per versie waren 2733 ms op main en 2875 ms in de nieuwe versie. Alle zestien beelden gaven WebGL-foutcode 0. Deze kleine steekproef laat de plaatselijke kosten van het extra decor zien. De absolute tijden op de gedeelde CPU variëren sterk tussen sessies. Een vergelijking op fysieke grafische hardware blijft nodig.

## Controle

- Node draaide alle 642 rijcontroles, waaronder 36 nieuwe controles voor voorspelling en beloning op 30 tot 240 Hz.
- build.py bundelde 17 scripts. Alle 37 bestanden in de bron-zip zijn vergeleken met de originelen.
- De integratietest slaagde op beide routes en de twee oefenscenario’s met LOW, MEDIUM en HIGH. De aantallen waren 1.423 (kort), 3.249 (lang), 1.432 (kort, sector 2) en 3.195 (lang, sector 5). Deze aantallen bevatten ook individuele controles van boomdichtheid en gondelpositie.
- De cloudbrowser blokkeerde file://. De tijdelijke testadapter serveerde de zelfstandige HTML op localhost en nam de testopslag mee tussen scenario’s. Main bevatte geen SORA_SAMPLE. Een aparte adapter gaf voor de regressietests alleen WebGL-frames 2, 352 enzovoort door. De simulatiestappen en alle asserties bleven actief. Een volledige renderregressie is niet afgerond.
- De lay-outtest vond op 760 × 480 een overlap van Practice met de les en het finishbericht. Na het aanpassen van de breedte en knopmarges slaagden 760 × 480, 1024 × 768 en 1280 × 720 met dezelfde framesampling.
- Een aparte Node-meting van terrain.frame op reeds geladen tegels bij 110, 3.670, 6.200 en 10.420 m gaf per locatie 0,28–0,59 ms vóór en 0,07–0,16 ms na de wijziging. Dit zijn medianen van acht afwisselende reeksen van 500 aanroepen op een gedeelde CPU. Deze meting is exclusief het maken van nieuwe tegels, WebGL en alle andere spelcode.
