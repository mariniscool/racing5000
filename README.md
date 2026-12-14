# SORA — Sunset Pass

Start met index.html in een browser met WebGL. Of open Sora.html om het spel als één bestand te spelen. Het spel werkt offline. Kies bovenaan voor de korte rit (2,6 km) of de lange rit (7,8 km). De beste tijd wordt per afstand in je browser bewaard als lokale opslag beschikbaar is.

## Rijden

Houd W, ↑ of GAS ingedrukt om te versnellen. Laat los om uit te rollen. De klok start als je wegrijdt. De gewone stuurhulp blijft aan. Stuur met A en D of de pijltjestoetsen. Houd bij het insturen spatie vast tot het groen wordt en laat dan los voor een boost. Houd pijl omlaag of S vast om te stoppen. Op een aanraakscherm kun je sturen en driften met twee vingers.

P pauzeert, R herstart, M schakelt het geluid om en N bedient de optionele muziek.

## Oefenen en instellingen

Kies Oefenen en selecteer Zonnepas, Havenstad, Bergroute of Lichtstad. Alleen die sector wordt gereden. Oefenritten hebben wisselend verkeer en tellen niet mee voor het klassement. Bij een volledige rit is het verkeersschema per afstand vast. Na de finish zie je je sectortijden. De tijden van de vorige spelversie staan apart in het archief.

Op een aanraakscherm geef je met DRIFT tegelijk gas. Schuif terug naar GAS om de drift te lossen en door te versnellen. Via de instellingen kun je de camerabeweging aanpassen en de uitleg over driften bekijken.

## Project

drive.js berekent het rijgedrag. game.js bouwt de wereld en de auto. controls.js verwerkt toetsen en aanrakingen. play.js regelt de tijd, camera, geluid en spelverloop. Met Python 3 bouwt `python3 build.py` de offline HTML en de broncode-zip opnieuw. Three.js r160 valt onder de MIT-licentie. Zie THREE-LICENSE.txt.

## Verkeer

Beide ritten gaan van de bergen via de eerste stad terug de bergen in en eindigen in de tweede stad. Houd rechts bij tegenliggers. Let op de zebrapaden. Als de voetganger oversteekt, rem dan met de pijl omlaag of stuur ruim om haar heen. Je moet zelf remmen of uitwijken. Na een botsing met een tegenligger of voetganger moet je opnieuw starten. De rit telt dan niet voor het klassement.

## Driften en boost

Rijd minstens 69 km/u, stuur een bocht in en houd spatie of DRIFT vast tot het groen wordt. Zodra de meter vol is, worden de vonken en de meter groen en hoor je twee tonen. Laat dan los voor nitro. Ook zonder gas versnelt de auto dan. Hoe scherper de bocht en hoe hoger je snelheid, hoe sneller de meter vol is. Laat je los als de bocht opengaat, dan duurt de nitro tot 2 seconden; midden in de bocht 1,2 seconde. De binnenbocht is korter dan de buitenbocht. Elke tik tegen de vangrail kost 0,5 seconde. Bij minder beweging in je systeeminstellingen vervallen de extra camerabeweging en de randvervaging. Te vroeg loslaten, te lang vasthouden, de verkeerde kant op sturen, remmen of de vangrail raken kost je de boost. Tijdens nitro kun je geen nieuwe drift opbouwen. Met M zet je ook de effecten uit.

## Klassement

Open de beker rechtsboven om een naam te kiezen en de tien snelste tijden per afstand te bekijken. Na de finish kun je de naam van die rit aanpassen. Het klassement blijft in deze browser. Als lokale opslag niet beschikbaar is, blijven de tijden alleen tijdens deze sessie bewaard.

## Tests

Voer met Node.js op Linux of macOS de controles uit met `cat drive.js drift.test.js | node`. Daarna verschijnt het aantal geslaagde controles. Bij een mislukte controle verschijnt de naam van het scenario.

Bouw eerst met `python3 build.py`. Voer daarna `python3 integration.test.py` uit met Edge, Chrome of Chromium geïnstalleerd. De test gebruikt een tijdelijk browserprofiel en controleert beide afstanden, aanraakinvoer, botsingen, opnieuw starten, pauzeren, tijden en oefensectoren.
