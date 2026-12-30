# Optimering: checklista

Gäller alla plattformar: Android-mobil och platta, Android TV, Windows-programmet och webben/PWA. Utgångsläge: M80 (kod 103).

## Prestandasiffra
M80 är alltid 100. Högre är bättre. Mäts med `tools/bench-score.cjs`, där båda versionerna körs samtidigt. Siffran jämför versioner med varandra. Den säger inte hur många bilder per sekund en viss enhet når, för mätdatorn har ingen riktig grafikkrets.

| Version | Totalt | Arbete per bild | Bilddata till grafikkretsen | Minne i en låt | Minne efter en kväll |
|---|---|---|---|---|---|
| M80 | 100 | 100 | 100 | 100 | 100 |
| M81, gröna steg klara (G1–G14) | 105 | 101 | 100 | 110 | 110 |

Arbete och bilddata är i praktiken oförändrade: skillnaden är mindre än mätfelet. De gröna stegen gällde minnet.

Minne i webbläsarens alla processer, inklusive webbläsaren själv:

| Läge | M80 | Efter gröna |
|---|---|---|
| neon 2D | 630 MB | 568 MB |
| metal 2D | 647 MB | 584 MB |
| ibiza 2D | 640 MB | 579 MB |
| neon 3D | 828 MB | 764 MB |
| metal 3D | 942 MB | 885 MB |
| kids 2D | 600 MB | 545 MB |
| kids 3D | 599 MB | 539 MB |
| Efter en kväll: tre låtar, 2D och 3D, två scener | 1274 MB | 1160 MB |

### Vad som ligger kvar (mätt 2026-12-30, efter G1–G14)
| Steg | Minne |
|---|---|
| Neon 2D, första låten | 522 MB |
| Neon 2D, andra låten | 530 MB |
| Sedan Neon 3D | 784 MB |
| Sedan Metal 3D | 1159 MB |
| Metal 3D direkt efter start | 868 MB |

Låtar lämnar nästan inget efter sig. Scener och grafiklägen gör det: 291 MB i sista raden, varav cirka 106 MB bilder och 21 MB modeller. Därför görs Y3 först av de gula, och den ska även släppa det grafikläge som inte visas.

Orsaken är hittad (samma låt, 31 s, visningsprocess plus grafikprocess):

| Metal 3D | Minne |
|---|---|
| Direkt efter start | 654 MB |
| Efter Neon 2D och 3D, utan Y3 | 916 MB |
| Efter Neon 3D, med Y3 | 658 MB |

Fyra saker höll fast det gamla:
1. Alla byggda scener sparades, i menyn och på spelplanen, i 2D och 3D.
2. Listan över artister som kan byta kläder ströks aldrig. Den höll kvar cirka 55 MB med hela artisten och dess scen.
3. Ansiktsbildens laddning höll fast den första artisten av varje sort, cirka 50 MB.
4. Uträknade danser för publiken sparades för varje scen, 5 till 6 MB styck.

### Vad Shield-loggarna visar (en äldre version 28 december, M80 30 december)
| Metal 3D på samma Shield | Bilder/s | Värsta stopp | Vad som spelats innan |
|---|---|---|---|
| 28 december | 40,9 | 0,13 s | Metal 2D |
| 30 december | 9,5 | 3,2 s | Neon 2D och Neon 3D |

Tiden i processorn var 15 mot 32 ms per bild, med samma skärpa. Det passar med att gamla scener låg kvar i minnet (Y3), men det är inte bevisat förrän M82 är provad. Versionerna, låtarna och nivån i början var inte heller desamma.

Under låten ritades duken i 633×356 punkter och scenen till slut i cirka 316×178. Så få punkter kan knappast vara det som bromsar.

## Regler
1. En ändring i taget, med egen commit, så att varje steg kan tas tillbaka för sig.
2. Grönt först. Gult börjar när alla gröna är avbockade. Rött tas sist och ett i taget, efter att ägaren sagt ja.
3. Före och efter varje steg: minne och arbete per bild mäts med samma prov, de snabba testerna körs, och de webbläsartester som rör ändringen.
4. Reglerna, ljudet, tiderna, poängen och sparade låtar ska vara oförändrade. Bilden också, om det inte står något annat.
5. Laddtid får bli längre om spelet flyter bättre. Under en låt körs bara det låten behöver.
6. Ger ett steg ingen mätbar vinst tas det bort igen.

Status: `[ ]` inte börjat, `[~]` pågår, `[x]` klart och testat, `[-]` struket (med skäl).

## Grönt: säkert, enkelt, rör inte bild, ljud eller regler

| Klart | Nr | Ändring | Plattform | Vinst | Vad som kunde gå fel |
|---|---|---|---|---|---|
| [x] | G1 | Prestandaloggen visar minne: ljud, bilder, modeller, arbetstrådar och ledigt minne på Android. Percentilerna räcker till 5 s i stället för 250 ms (fynd 24) | Alla | Ingen i sig, men visar om resten hjälper | Bara loggen |
| [x] | G2 | Trumanalysens arbetstrådar (2 till 8 st) stängs när låten är analyserad | Alla | Stor | Nästa nya låt startar dem igen |
| [x] | G3 | Tråden som delar upp ljudet stängs när den är klar | Alla | Liten till medel | Samma som G2 |
| [x] | G4 | Förra låtens ljud släpps vid låtbyte (fynd 11) | Alla | Stor vid låtbyte, 50 till 100 MB | Tidslinje och sånganalys görs om eller läses från det sparade. Gäller även lånad låt över wifi (fynd 21). Provat i testkopia: cirka 73 MB släpptes |
| [x] | G5 | Biblioteket räknar notark i samma genomgång som listan (fynd 3) | Alla | Halva läsningen, märks med många låtar | Räknaren visar fel antal |
| [x] | G6 | Notbanans delar släpps vid omstart (fynd 9) | Alla | Liten, men växer med antalet omstarter | En delad del släpps av misstag. Provat i testkopia: 385 delar genom tolv omstarter |
| [x] | G7 | Bara den valda scenens menymusik ligger i minnet | Alla | Cirka 8 till 14 MB per scen | Kort väntan på musiken vid scenbyte |
| [x] | G8 | Studio släpper den uttänjda kopian vid låtbyte (fynd 14) | Dator, webb | Stor, bara i Studio | Kopian görs om |
| [x] | G9 | Egna trumljud avkodas ett i taget (fynd 15) | Alla | Liten | Något längre laddning |
| [x] | G10 | Spår i låtpaket läggs ihop ett i taget (fynd 5) | Alla | Stor, bara för flerspårslåtar | Ljudet måste bli exakt likadant. Provat i testkopia: identiskt i sex fall, samma fel i det sjunde |
| [x] | G11 | Studios dolda provspel slutar rita när det stoppas, och släpper låten (fynd 16) | Dator, webb | Medel, bara i Studio | Provspelet måste kunna startas igen. Provat i testkopia: 50 ritningar blev 0 |
| [x] | G12 | Menyns bildbuffertar i 3D släpps när låten börjar (fynd 20) | Alla i 3D | Medel, störst på dator | Samma städning görs redan vid byte av grafik. Går tillbaka av sig själv i menyn |
| [x] | G13 | En demolåt som redan är öppen läses inte in en gång till (fynd 23) | Alla | Kortare laddning och lägre topp, eftersom två kopior av samma ljud inte finns samtidigt. Ljud från andra låtar sparas inte | Fel analys eller egna noter för demolåten |
| [x] | G14 | MIDI-slag skriver inte längre en dold text under låten (fynd 25) | Alla med MIDI | Liten, men vid varje slag | Texten i inställningarna ska visa senaste slaget |

## Gult: troligen säkert, men syns, hörs eller hänger ihop med mer

| Klart | Nr | Ändring | Plattform | Vinst | Vad som kunde gå fel |
|---|---|---|---|---|---|
| [x] | Y1 | 2D-DJ:ns bild ritas i den storlek som syns, och bara när den ändras | Alla i Förenklad | Troligen stor på svaga enheter | Suddig eller ryckig DJ |
| [ ] | Y2 | Bara valda miljön byggs i förväg (fynd 4) | Mobil, dator, webb (redan så på TV) | Medel | Längre väntan första gången en annan miljö väljs. Slumpad bana och konsert måste testas |
| [x] | Y3 | Scener av annan stil släpps vid scenbyte (fynd 18: sex menyscener kvar efter ett varv, sedan växer det inte mer) | Alla | Stor för den som byter scen | Fel eller tom scen när man byter tillbaka |
|  |  | Så görs Y3: varje scen äger en lista över sina egna modeller, material och bilder. Bara det som ingen kvarvarande scen använder släpps, och scenen tas bort ur båda förråden. Bilder släpps för sig, eftersom ett material inte tar med sig sina bilder. Provet räknar buffertar, bilder, grafikprogram och minne per process: Neon 3D, Metal 3D och tillbaka, minst tre varv med samma låt |  |  |  |
| [ ] | Y4 | Publikens stora bild (26 MB per stil, i Neon två gånger. Mätt i 3D på 1200×675: cirka 19 gånger skarpare än den visas) anpassas efter skärmen | TV, mobil | Medel | Suddig publik i 2D |
| [-] | Y5 | Flyttad till G10 | | | |
| [ ] | Y6 | Analysens kopior av ljudet lämnas över i stället för att kopieras igen (fynd 10) | Alla | Medel, bara under analys | Noterna måste bli exakt likadana. AI-delen är provad i testkopia med lika resultat på 30 s ljud |
| [ ] | Y7 | 3D hämtar bara den valda stilens filer, och den gamla publiken bara om den behövs (fynd 8) | Alla i 3D | Liten till medel, 1 till 3 MB filer | Reservläget om nya publiken saknas måste fungera |
| [ ] | Y8 | Import läser låtens längd ur filen när det är säkert (fynd 7) | Alla | Snabbare import av många låtar | Fel längd ger missade dubbletter |
| [ ] | Y9 | 3D fungerar offline redan efter första starten (fynd 17) | Webb | Rättar ett fel, ingen fart | Blandade versioner i det sparade. Appen och Windows-programmet berörs inte. Provat i testkopia: alla sex filer hämtades en gång var och 3D startade utan nät |
| [ ] | Y10 | Lätt säkerhetskopia läser inte ljudet (fynd 19) | Alla | Medel, bara vid säkerhetskopiering | Kopian måste gå att läsa in precis som förut |
| [ ] | Y11 | Den klassiska delen av trumanalysen flyttas till en bakgrundstråd (fynd 22) | Alla | Laddskärmen hackar inte. Ingen skillnad under själva låten | Noterna måste bli exakt likadana, och tråden måste stängas efteråt. Provat i testkopia: lika för 1 262 anslag, 15 till 16 stopp blev 0 till 1 |
| [ ] | Y12 | De uppdelade trumspåren släpps när spelaren går till menyn (fynd 29) | Alla | Stor i menyn: två tredjedelar av låtens ljud, 147 MB för Glory Days | Ny uppdelning om samma låt väljs igen. Paus, repris och konsert ska behålla dem |
| [ ] | Y13 | Lampor utanför bilden ritas inte i Förenklad (fynd 26) | Alla i Förenklad | 11 % färre trianglar men bara 2 av cirka 280 ritanrop färre. Hjälper grafikkretsen, knappt processorn | Bilden ska vara exakt lika i alla kameror och skärmformat |
| [ ] | Y14 | Listan läser inte med analys, sång och noter den inte visar (fynd 12, steg 1) | Alla | Medel med stort bibliotek | Någon vy saknar en uppgift den använder |
| [ ] | Y15 | Första installationen på webben hämtar inte samma filer två gånger (fynd 6) | Webb | Cirka 3 MB mindre första gången | Blandade versioner efter en uppdatering |
| [ ] | Y16 | Studio läser inte hela historiken när inget ändrats (fynd 28) | Dator, webb | Liten: cirka 9 ms var tjugonde sekund | Osparat arbete får aldrig missas |
| [ ] | Y19 | Det sista som blir kvar efter ett varv mellan scenerna: cirka 25 modeller, 5 bilder och 10 till 25 MB per varv | Alla | Liten, men växer | Något delat släpps av misstag |
| [x] | Y17 | 3D-menyn ritar scenen i den storlek nivån säger. Den ritades alltid i full storlek, på lägsta nivån fyra gånger för många punkter | Alla i 3D | Medel, i menyn | Suddigare bakgrund i menyn på svaga enheter |
| [x] | Y18 | Skärpan ges bara upp där det hjälper. När allt är nere i botten provas full skärpa några sekunder, och den behålls om det går lika fort | Alla | Ingen fart, men mycket bättre bild där processorn bromsar | Fel gissning ger samma bild som förut. Provat mot påhittade enheter, inte på en riktig Shield |

## Rött: komplicerat, stor vinst men stor risk

| Klart | Nr | Ändring | Plattform | Vinst | Vad som kunde gå fel |
|---|---|---|---|---|---|
| [ ] | R1 | Originalljudet släpps under spel och läses in igen efteråt (fynd 13) | Alla | Cirka en tredjedel av låtens ljud | Omstart, övning av en del, resultat, Versus och konsert |
| [ ] | R2 | Menyscenen släpps medan en låt spelas | Alla | Medel till stor | Hack eller tom bild tillbaka i menyn |
| [ ] | R3 | 3D bygger inte den gamla scenen under den nya | Alla i 3D | Stor, både minne och processor | Nya scenen lånar delar av den gamla. Reservläget använder den |
| [ ] | R4 | Färre ritanrop: miljö, lampramar och DJ-bås i 2D (78 % av anropen), pads och notbana i 3D (42 %, fynd 27) | Alla | Medel till stor på svaga enheter | Bilden ändras |
| [ ] | R5 | Låtlista, analys och ljud sparas var för sig (fynd 12) | Alla | Stor med stort bibliotek | Rör spelarnas sparade låtar. Kräver säker flytt och återställning |
| [ ] | R6 | Kod för Studio, Versus och hjälp laddas först när den används (fynd 1) | Alla | Snabbare start | Delar som väntar på varandra |
| [ ] | R7 | Mindre offlinepaket på webben (fynd 2 och 6) | Webb | 25 MB mindre första gången | Demolåtarna finns inte offline direkt. Ägaren måste välja |

## Mätt utgångsläge
TV-läge, 960 x 540, på en utvecklingsdator utan riktig grafikkrets. Visar vad som ligger i minnet, inte bilder per sekund.

- Neon 2D, sedan Neon 3D, sedan Metal 3D: 182 MB scenbilder laddade och 12 använda, 37 MB modeller laddade och 6,5 använda.
- Arbetstrådar kvar efter en egen låt: 4 för analysen och 1 för ljuduppdelningen.
- Omstarter: 19 delar till per omstart i 2D, 26 i 3D.
- Inga grafikprogram byggs mitt under en låt (Metal 3D, 60 s).

## Struket
- Fynd 30: frekvensvikterna i ljuduppdelningen räknas om för varje slag. Det stämmer, men skillnaden var 2 % av en väntetid på en sekund och cirka 5 MB tillfälligt. Det rör inte spelet under en låt.
- Fynd 21, första delen: att wifi-mottagaren reserverar plats för hela låten. Platsen behövs ändå när låten är framme, så det finns nästan inget att vinna.

## Inte bevisat
- Proven i testkopia kommer från en annan genomgång. De görs om här innan steget bockas av.
- Att minnesbrist är orsaken till stoppen på upp till 3,2 s i 3D på SHIELD TV Pro den 30 december. Loggen från G1 ska visa det.
- Hur mycket Y1 ger på en riktig enhet.
- Mobil, Windows och Kids är inte mätta på samma sätt än. Det görs före första steget.

## Avbockat
| Datum | Nr | Före | Efter | Tester |
|---|---|---|---|---|
| 2026-12-30 | G1 | Inget minne i loggen, percentiler högst 250 ms | Minne per låt och menybesök, högst 5 s | perf-log, perf-log-browser, Android-koden kompilerar |
| 2026-12-30 | G2 | 4 trådar kvar för gott | 0 trådar två sekunder efter analysen, samma noter vid ny analys | memory low och high |
| 2026-12-30 | G3 | 1 tråd kvar för gott | 0 | memory low och high |
| 2026-12-30 | G4 | Förra låtens ljud kvar efter byte från 3D till 2D | Släppt, även låttext från en lånad låt. Provet faller utan rättningen | memory high och data |
| 2026-12-30 | G5 | 2 genomgångar av biblioteket | 1, samma antal notark och samma träff | memory data |
| 2026-12-30 | G6 | +19 delar per omstart i 2D | 0 i både 2D och 3D | memory low och high |
| 2026-12-30 | G7 | Båda melodierna kvar | Bara den som hörs, byte fram och tillbaka fungerar | memory data |
| 2026-12-30 | G8 | Uttänjd kopia kvar efter låtbyte | Släppt i samma steg som bytet | studio-browser |
| 2026-12-30 | G9 | Upp till 8 samtidigt | 1 åt gången, trasigt ljud behåller sitt felmeddelande | memory data |
| 2026-12-30 | G10 | Alla spår i minnet samtidigt | Mixen och ett spår, bit för bit lika i sju fall | memory data |
| 2026-12-30 | G11 | 50 dolda ritningar på 3,7 s | 0, inget ljud kvar, provspel startar igen | studio-browser |
| 2026-12-30 | G12 | Två uppsättningar bildbuffertar | En åt gången, växer inte mellan meny och låt | memory rooms |
| 2026-12-30 | G13 | Demolåten lästes och avkodades varje gång | En gång så länge den är öppen | memory rooms |
| 2026-12-30 | G14 | Text skrevs vid varje slag | Skrivs när inställningarna öppnas | startup |
| 2026-12-30 | Y3 | Metal 3D efter Neon: 916 MB | 658 MB, direkt start är 654 MB. Ingen gammal scen kvar i minnet efter byte av stil, grafik eller Kids. Bytet tar några sekunder längre första gången tillbaka | scenes styles och graphics, bild jämförd |
| 2026-12-30 | Y1 | 640×512 punkter, 2,9 till 3,3 ms per överföring på provdatorn | 320×256 till 384×307 i Neon och Metal, 0,8 till 1,4 ms. Följer hur stor DJ:n visas, så stora skärmar får full skärpa | bild före och efter i Neon och Ibiza |
