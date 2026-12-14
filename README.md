# SORA — Sunset Pass

Start met index.html in een browser met WebGL. Of open Sora.html om het spel als één bestand te spelen. Het spel werkt offline. Kies bovenaan voor de korte rit (2,6 km) of de lange rit (7,8 km). De beste tijd wordt per afstand in je browser bewaard als lokale opslag beschikbaar is.

## Rijden

De auto geeft zelf gas. Stuur met A en D of de pijltjestoetsen. Druk bij het insturen kort op spatie om te driften en laat los zodra je de uitgang van de bocht ziet. Houd pijl omlaag of S vast om te stoppen. Op een aanraakscherm kun je sturen en driften met twee vingers.

P pauzeert, R herstart, M schakelt het geluid om en N bedient de optionele muziek.

## Project

drive.js berekent het rijgedrag. game.js bouwt de wereld en de auto. play.js regelt besturing, camera, geluid en spelverloop. Met Python 3 bouwt `python3 build.py` de offline HTML en de broncode-zip opnieuw. Three.js r160 valt onder de MIT-licentie. Zie THREE-LICENSE.txt.
