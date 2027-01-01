# Optimering: checklista

Gäller alla plattformar: Android-mobil och platta, Android TV, Windows-programmet och webben/PWA. Utgångsläge: M80 (kod 103).

## Prestandasiffra
M80 är alltid 100. Högre är bättre. Mäts med `tools/bench-score.cjs`, där båda versionerna körs samtidigt. Siffran jämför versioner med varandra. Den säger inte hur många bilder per sekund en viss enhet når, för mätdatorn har ingen riktig grafikkrets.

| Version | Totalt | Arbete per bild | Bilddata till grafikkretsen | Minne i en låt | Minne efter en kväll |
|---|---|---|---|---|---|
| M80 | 100 | 100 | 100 | 100 | 100 |
| M81, gröna steg klara (G1–G14) | 105 | 101 | 100 | 110 | 110 |
| M82, plus Y1, Y3, Y17 och Y18 | 135 | 121 | 183 | 111 | 137 |

M81 gällde minnet: arbete och bilddata är där i praktiken oförändrade. I M82 kommer vinsten i arbete och bilddata från 2D-DJ:n i vuxenlägets 2D (cirka 35 % mindre eget arbete per bild på mätdatorn). I 3D och Kids är arbetet per bild oförändrat.

Minne i webbläsarens alla processer, inklusive webbläsaren själv:

| Läge | M80 | M81 | M82 |
|---|---|---|---|
| neon 2D | 630 MB | 568 MB | 563 MB |
| metal 2D | 647 MB | 584 MB | 578 MB |
| ibiza 2D | 640 MB | 579 MB | 573 MB |
| neon 3D | 828 MB | 764 MB | 746 MB |
| metal 3D | 942 MB | 885 MB | 858 MB |
| kids 2D | 600 MB | 545 MB | 536 MB |
| kids 3D | 599 MB | 539 MB | 539 MB |
| Efter en kväll: tre låtar, 2D och 3D, två scener | 1274 MB | 1160 MB | 924 MB |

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

## Paus till efter fredag 1 januari 2027
Ägaren vill spara användning. Till dess görs bara det viktigaste: svar på Shield-loggen från M82 och allvarliga fel. Levererat: M82 (kod 105). Klart men inte levererat: Y19.

Shield med M82 (30 december, annan låt än i M80-loggen, utan Neon 3D emellan):

| | M80 | M82 |
|---|---|---|
| Metal 3D | 9,5 bilder/s, värsta stopp 3,2 s, duk 633×356 | 54,6 bilder/s, värsta stopp 0,07 s, duk 960×540 |
| Neon 2D | 40,7 bilder/s, duk 624×351 | 47,5 bilder/s, duk 1280×720 |

Kvar: menyerna i 3D hackar (23 till 26 bilder/s, stopp upp till 1 s). Ägaren hörde ljudet spraka ibland, i både 2D och 3D, så 3D-lasten är inte orsaken. Uteslut också överstyrning: det finns ingen begränsare på ljudet under spel. Ljuduppspelningen är inte ändrad sedan M80. Misstanke: ljudets buffert är den minsta möjliga (5,3 ms, `latencyHint:'interactive'`) och hinner inte fyllas. Prova en större på TV och mät att takten är exakt lika.

**M83 på Shield, Metal 3D, låt på 3:54:** sprakandet är borta. 50,9 bilder/s med 840 noter och 56 med 521 noter, mot 54,6 med 236 noter i M82. Processorn 11,5 och 11,1 ms mot 11,2. Ryckigt mellan 1:13 och 1:30 i den första låten (upp till 0,42 s), när boxens lediga minne sjönk till 491 MB och sedan hoppade upp till 754. Det liknar att Android städade bort något annat. Efteråt var det jämnt. Menyn stod still 5 s en gång, orsaken är inte utredd. Ljudet för låten tar 268 MB: originalet, bakgrunden och två trumspår, vilket gör R1 mer värt.

**M85 på Shield, 3D:** Metal 58,2 och 58,6 bilder/s, Neon 58,6, alla på **högsta grafiknivån (0)**, som ingen tidigare logg nått. 95 % av bilderna inom 17 ms (33,5 i M82 och M83). Ljud för låten på 3:54: 102 MB mot 268. Sidans eget minne 93 MB mot 202. Ljudets fördröjning var också kortare (80 ms mot 368), så boxen kan ha startats om eller bytt ljudutgång: allt behöver inte bero på M85. Kvar: i Neon kommer stoppen (0,08 till 0,17 s) precis när grafiknivån höjs, vid 8,8, 25,3 och 32,9 s. Menyerna ligger på 24 till 26 bilder/s med ett stopp på 1,2 till 1,9 s strax före varje låt.

**Ägarens M85 Prov 1 (patch, 31 december), granskad mot koden:** löser Y2, Y6, Y7, Y9, Y11, Y14, Y15 och Y16 samt nivåstoppen i Neon. Uppmätt i Neon från nivå 5 till 0: 5 grafikprogram byggs mitt i låten i M85, 0 med patchen (en till två bilder laddas fortfarande upp). Intagen i M86, utan provnamn, paketändelse, signering och provpaketering. I M86 följer cachenamnet versionen, och förberedelsen gäller alla vuxna stilar och alla enheter.

Ordning efteråt: 1. menyns stopp i 3D, 2. Y4 publikens stora bild, 3. Y20 mät om något skapas mitt i en låt, 4. fråga ägaren om R4 färre ritanrop i 2D, 5. Y12, Y2, Y7, Y11 och resten. Före nästa ZIP: hela testomgången, ny `bump-cache.py`, ändringslogg och kod 106 om 105 är uppladdad på Google Play.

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
| [x] | Y2 | **M86.** Bara valda miljön byggs i förväg (fynd 4) | Mobil, dator, webb (redan så på TV) | Medel | Längre väntan första gången en annan miljö väljs. Slumpad bana och konsert måste testas |
| [x] | Y3 | Scener av annan stil släpps vid scenbyte (fynd 18: sex menyscener kvar efter ett varv, sedan växer det inte mer) | Alla | Stor för den som byter scen | Fel eller tom scen när man byter tillbaka |
|  |  | Så görs Y3: varje scen äger en lista över sina egna modeller, material och bilder. Bara det som ingen kvarvarande scen använder släpps, och scenen tas bort ur båda förråden. Bilder släpps för sig, eftersom ett material inte tar med sig sina bilder. Provet räknar buffertar, bilder, grafikprogram och minne per process: Neon 3D, Metal 3D och tillbaka, minst tre varv med samma låt |  |  |  |
| [x] | Y4 | **Löst på ett bättre sätt 2027-01-01:** i 3D visas bilden aldrig, så den varken ritas eller laddas upp förrän den syns (`latePicture`). Oförändrad i 2D, där den används. Tidigare text: Publikens stora bild (26 MB per stil, i Neon två gånger. Mätt i 3D på 1200×675: cirka 19 gånger skarpare än den visas) anpassas efter skärmen | TV, mobil | Medel | Suddig publik i 2D |
| [-] | Y5 | Flyttad till G10 | | | |
| [x] | Y6 | **M86.** Analysens kopior av ljudet lämnas över i stället för att kopieras igen (fynd 10) | Alla | Medel, bara under analys | Noterna måste bli exakt likadana. AI-delen är provad i testkopia med lika resultat på 30 s ljud |
| [x] | Y7 | **M86.** 3D hämtar bara den valda stilens filer, och den gamla publiken bara om den behövs (fynd 8) | Alla i 3D | Liten till medel, 1 till 3 MB filer | Reservläget om nya publiken saknas måste fungera |
| [ ] | Y8 | Import läser låtens längd ur filen när det är säkert (fynd 7) | Alla | Snabbare import av många låtar | Fel längd ger missade dubbletter |
| [x] | Y9 | **M86.** 3D fungerar offline redan efter första starten (fynd 17) | Webb | Rättar ett fel, ingen fart | Blandade versioner i det sparade. Appen och Windows-programmet berörs inte. Provat i testkopia: alla sex filer hämtades en gång var och 3D startade utan nät |
| [ ] | Y10 | Lätt säkerhetskopia läser inte ljudet (fynd 19) | Alla | Medel, bara vid säkerhetskopiering | Kopian måste gå att läsa in precis som förut |
| [x] | Y11 | **M86.** Den klassiska delen av trumanalysen flyttas till en bakgrundstråd (fynd 22) | Alla | Laddskärmen hackar inte. Ingen skillnad under själva låten | Noterna måste bli exakt likadana, och tråden måste stängas efteråt. Provat i testkopia: lika för 1 262 anslag, 15 till 16 stopp blev 0 till 1 |
| [x] | Y12 | **Löst av R1c i M85:** spåren är cirka 6 MB i stället för 147. De uppdelade trumspåren släpps när spelaren går till menyn (fynd 29) | Alla | Stor i menyn: två tredjedelar av låtens ljud, 147 MB för Glory Days | Ny uppdelning om samma låt väljs igen. Paus, repris och konsert ska behålla dem |
| [-] | Y13 | **Struket:** 2 av 280 ritanrop är för lite för risken. Lampor utanför bilden ritas inte i Förenklad (fynd 26) | Alla i Förenklad | 11 % färre trianglar men bara 2 av cirka 280 ritanrop färre. Hjälper grafikkretsen, knappt processorn | Bilden ska vara exakt lika i alla kameror och skärmformat |
| [x] | Y14 | **M86.** Listan läser inte med analys, sång och noter den inte visar (fynd 12, steg 1) | Alla | Medel med stort bibliotek | Någon vy saknar en uppgift den använder |
| [x] | Y15 | **M86.** Första installationen på webben hämtar inte samma filer två gånger (fynd 6) | Webb | Cirka 3 MB mindre första gången | Blandade versioner efter en uppdatering |
| [x] | Y16 | **M86.** Studio läser inte hela historiken när inget ändrats (fynd 28) | Dator, webb | Liten: cirka 9 ms var tjugonde sekund | Osparat arbete får aldrig missas |
| [x] | Y19 | Det sista som blir kvar efter ett varv mellan scenerna: cirka 25 modeller, 5 bilder och 10 till 25 MB per varv | Alla | Liten, men växer | Något delat släpps av misstag |
| [x] | Y20 | **Mätt 2027-01-01 med `tools/measure-mid-song.cjs`:** Neon, Ibiza, Metal och The Park i 3D och Neon i 2D bygger inga program mitt i en låt. Kids i 3D byggde 3, nu 1 litet (partiklarna när nivån höjs). Uppgiften var: Mät om bilder, modeller eller grafikprogram skapas mitt i en låt, i alla scener, och flytta det till laddskärmen | Alla | Färre korta stopp, om något hittas | Längre laddning |
| [x] | Y17 | 3D-menyn ritar scenen i den storlek nivån säger. Den ritades alltid i full storlek, på lägsta nivån fyra gånger för många punkter | Alla i 3D | Medel, i menyn | Suddigare bakgrund i menyn på svaga enheter |
| [x] | Y18 | Skärpan ges bara upp där det hjälper. När allt är nere i botten provas full skärpa några sekunder, och den behålls om det går lika fort | Alla | Ingen fart, men mycket bättre bild där processorn bromsar | Fel gissning ger samma bild som förut. Provat mot påhittade enheter, inte på en riktig Shield |

### Tips från ägaren, jämförda med spelet (2026-12-30)
| Tips | Läge |
|---|---|
| Förkompilera shaders på laddskärmen | Görs redan (`prewarm`). I provet byggdes 0 program mitt i en låt i Metal 3D. `compileAsync` finns inte i vår version av three.js (r128). Kvar att kolla: samma sak i alla scener och på en riktig Shield |
| Komprimerade bilder (KTX2) | Nytt, se R8. Draco gör bara filerna mindre att hämta och hjälper varken minne eller bildhastighet under spel |
| Släppa geometri, material och bilder | Det är Y3, Y19 och G6 |
| WebGPU | Nytt, se R9 |
| Färre ritanrop med InstancedMesh | Används redan för publiken. Resten är R4 |
| Begränsad pixeltäthet | Görs redan, lägre än förslaget på 2 |
| Lättare material långt bort | Nytt att mäta: 45 ställen i koden använder MeshStandardMaterial. Hör till R4 |
| Ladda upp bilder på laddskärmen (`initTexture`) | Görs för publiken och bokstäverna, och allt i bild ritas en gång dolt innan låten. Kvar att mäta: om något ändå laddas upp eller skapas mitt i en låt (Y20) |
| Återanvända objekt i stället för att skapa nya | Görs redan för noter, partiklar och ringar |
| Högst 100 till 200 ritanrop | 3D ligger på cirka 130. 2D låg på 320 i Neon (41 bilder/s på Shield) och på 838 i Metal innan sammanslagningen i M73 (27 bilder/s). Talar för att R4 är viktigast för 2D |
| Bakat ljus i stället för skuggor i realtid | Realtidsskuggor används inte alls |

## Rött: komplicerat, stor vinst men stor risk

| Klart | Nr | Ändring | Plattform | Vinst | Vad som kunde gå fel |
|---|---|---|---|---|---|
| [x] | R1 | Originalljudet släpps under spel och packas upp igen ur låtens egen fil först när något behöver det (`wholeSound`, fynd 13). Gäller låtar i Mina låtar som spelas med låtens trummor, när ingen analys fortfarande lyssnar. Inte demolåtar eller låtar som spelas en gång | Alla | Cirka en tredjedel av låtens ljud | Omstart, övning av en del, resultat, Versus och konsert |
| [x] | R1b | **Behövs inte längre**, R1c gav mer utan att ändra ljudet. Ägarens fråga: varför två kopior av samma låt? Alternativ till R1: släpp "musiken utan trummor" och spela originalet minus trumspåren (`low` och `high` med negativ volym när trummorna ska dämpas) | Alla | Cirka en tredjedel av låtens ljud, 90 MB för 3:54. Inget behöver läsas in igen, och utan missar hörs originalet orört | Trumspåren är i mono, så trummor långt ut åt sidorna dämpas inte helt. Spåren måste ligga exakt lika, på provet när, även i 50 till 85 % tempo. Prova med lyssning mot dagens ljud, särskilt i lägena Samples och Egna samples |
| [x] | R1c | Ljudet i småbitar: packa upp låten en gång vid laddning, spara den på enhetens lagring och ha bara de närmaste cirka 10 sekunderna i minnet. Klart i M85 för de delade spåren, en sekund i taget. Originalet ligger kvar helt i minnet, se R1 | Alla | Uppskattat från 180 till 10 till 20 MB under spel. Toppen under laddningen är kvar | Hackar ljudet om lagringen är långsam. Skarvarna måste ligga exakt, även i 50 till 85 % tempo, paus och loop. Tar tillfälligt cirka 100 MB lagring. Fler låtanalyser läser originalet i dag och måste få vänta eller läsa från lagringen |
| [ ] | R2 | Menyscenen släpps medan en låt spelas | Alla | Medel till stor | Hack eller tom bild tillbaka i menyn |
| [-] | R3 | **Mätt 2027-01-01, görs inte:** 1 600 till 1 700 av cirka 2 000 objekt hör till den gamla scenen, men nästan alla hoppas redan över. Att dölja resten gav 0 till 0,07 ms av 0,8 till 1,0 ms per ritning, inom felmarginalen. Det enda riktiga slöseriet, 2D-DJ:n som målades osynligt (2 % av arbetet per bild i Neon), är borttaget. Kvar är några MB minne och längre laddning, mot stor risk. Förslaget var: 3D bygger inte den gamla scenen under den nya | Alla i 3D | Stor, både minne och processor | Nya scenen lånar delar av den gamla. Reservläget använder den |
| [ ] | R4 | **Delvis klar efter M87: stillastående ljus i 2D ritas ihop (Neon 265 till 186, Metal 270 till 218, Ibiza 352 till 312), samma bild. 2027-01-01: även täckande delar med olika färg ritas ihop, i samma ordning som var för sig.** Kvar: DJ-fläktens strålar (14 anrop), fläktar och högtalare. Färre ritanrop: miljö, lampramar och DJ-bås i 2D (78 % av anropen), pads och notbana i 3D (42 %, fynd 27) | Alla | Medel till stor på svaga enheter | Bilden ändras |
| [ ] | R5 | Låtlista, analys och ljud sparas var för sig (fynd 12) | Alla | Stor med stort bibliotek | Rör spelarnas sparade låtar. Kräver säker flytt och återställning |
| [ ] | R6 | Kod för Studio, Versus och hjälp laddas först när den används (fynd 1) | Alla | Snabbare start | Delar som väntar på varandra |
| [ ] | R7 | Mindre offlinepaket på webben (fynd 2 och 6) | Webb | 25 MB mindre första gången | Demolåtarna finns inte offline direkt. Ägaren måste välja |
| [ ] | R8 | Komprimerade bilder på grafikkretsen (KTX2, ASTC/ETC2) för publiken, väggar och artister. Provas efter Y4, som gör bilderna mindre först | Alla | Medel till stor i grafikminne, ungefär 4 till 8 gånger mindre per bild. Osäkert för bildhastigheten | Fula kanter där bilden är genomskinlig, extra avkodare i paketet, filer för flera sorters grafikkretsar |
| [ ] | R9 | WebGPU i stället för WebGL. Undersöks sist | Nya datorer och mobiler | Osäker | Kräver en mycket nyare three.js och att alla egna shaders skrivs om. Äldre Android och TV saknar det ofta, så WebGL måste ändå finnas kvar |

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
| 2026-12-30 | Y19 | Varv 1 till 3: 690, 715 och 737 modeller, 62, 67 och 72 bilder | 667, 664 och 667 modeller, 57 bilder i alla tre varven | scenes, graphics-integrated, startup |
| 2026-12-30 | R1c | Låt på 3:54: 268 MB ljud under spel | Cirka 100 MB (räknat): originalet 90 MB och 5 till 8 MB av de delade spåren. Uppmätt 5,3 MB i demolåten. Skillnad mot ljudet i ett stycke: −91 dB i full fart och 50 % tempo, −60 dB i 70 % | song-pieces, song-pieces-game |
| 2027-01-01 | R1 | Testlåt på 40 s: 26 MB ljud under spel | 13 MB. En låt på 3:54: cirka 90 MB mindre (räknat). Samma ljud prov för prov efter uppackning | whole-sound |
| 2027-01-01 | Y4 | 3D höll en målad publikbild på 26 MB i Neon (6,5 MB i Metal och Ibiza) som aldrig visas, och laddade upp den | Målas inte alls i 3D. 2D oförändrat | crowd-visible-3d, atlas-mätning |
| 2027-01-01 | Y20 | Kids 3D: 3 program mitt i låten | 1 litet. Övriga scener 0 | measure-mid-song, ultra-kids |
| 2027-01-01 | R3 | 2D-DJ:n målades 30 gånger per sekund också i 3D | 0 i Neon, Ibiza och Metal i 3D, 30 per sekund i 2D som förut | räknade målningar |
| 2027-01-01 | R4 | Ritanrop per bild i 2D: Ibiza 314, Neon 190, Metal 224. Tid för ritning utan grafikkrets: 1,18, 0,76 och 1,04 ms | 135, 133 och 131. Ibiza 0,63 och Metal 0,64 ms, Neon 0,66 före den sista förbättringen | scene-batch med 24 bitars djup som i spelarens bild: 0,01 % skillnad |
