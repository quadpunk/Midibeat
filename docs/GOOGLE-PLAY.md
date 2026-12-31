# MIDI-Beat på Google Play

Allt som behövs för att lägga upp spelet, i ordning. Bara du publicerar.

## 1. Bygg filen
**Actions → Build Android APK → Run workflow** på main. Hämta **MIDI-Beat-Google-Play** (AAB) under körningens Artifacts. Apk-filen byggs som förut.

Varje ny uppladdning till Play behöver ett högre `code` i `version.json` än den förra. 103 är uppladdad, så nästa är 111 (104 till 110 var leveranserna M81 till M87).

## 2. Kontot
- Nytt Google-konto bara för spelet, med tvåstegsverifiering. Personligt konto i Play Console.
- Använd den nya adressen som kontaktmail, utvecklarmail och supportmail.
- Svara nej på om du tänker tjäna pengar på appar.
- Ditt juridiska namn och land visas ändå på Google Play.

## 3. Signeringsnyckeln – gör detta före första släppet
Play signerar appen åt dig. Välj att **använda din egen nyckel** (exportera från Java-nyckellager), inte en ny från Google. Annars kan de som har den nya apk-filen från GitHub inte uppdatera via Play, och de måste avinstallera och förlorar sina låtar och rekord.

Play Console visar kommandot. Nyckeln är `%USERPROFILE%\.beatblobs-signing\beatblobs-release.p12`, alias `beatblobs`. Kör det på din egen dator, och lämna aldrig nyckeln eller lösenordet till någon annan. Valet går inte att ångra enkelt när appen väl är släppt.

Appens id är `se.midibeat.app`. Det kan aldrig ändras när appen väl ligger på Play. Det syns bara i webbadressen till appen.

Före Play hette det `se.beatblobs.app.community`. Den som har en äldre apk får därför en ny app bredvid den gamla: gör **Komplett backup** i den gamla appen, installera den nya, välj **Öppna backupfil** där och ta sedan bort den gamla.

## 4. Butikssidan
| Fält | Engelska | Svenska |
|---|---|---|
| Namn (högst 30 tecken) | MIDI-Beat: Finger Drumming | MIDI-Beat: trumma på pads |
| Kort beskrivning (högst 80) | Finger drum along to your own songs. Pads, keys or touch. Free, no ads. | Trumma till dina egna låtar. Pads, tangenter eller touch. Gratis utan reklam. |

**Lång beskrivning, engelska**

> Turn the songs you already have into a rhythm game. Pick an mp3, flac or wav, and MIDI-Beat listens through it on your device and makes the notes for you. Then hit the pads as the notes come down the lane.
>
> Play with a MIDI pad controller, a keyboard, an electronic drum kit, a gamepad or straight on the screen. On supported controllers the pads light up along with the game, and you can run the menus from the controller too.
>
> • Five levels, from very easy to expert, with 4 or 8 pads
> • Neon, Ibiza and Metal stages with artists, crowd and light show, and playful worlds for kids
> • 2-player Versus on one screen, or on two devices on the same Wi-Fi
> • Practice a difficult part, slow it down, play a whole setlist or turn off failing
> • Works on phones, tablets and Android TV
>
> The game started as a way to get my own kids interested in music, without ads, purchases and other junk. That is how it stays: free, open source, no account. Your songs never leave your device unless you choose to play with a friend on the same Wi-Fi.

**Lång beskrivning, svenska**

> Gör ett rytmspel av låtarna du redan har. Välj en mp3, flac eller wav, så lyssnar MIDI-Beat igenom den på din enhet och gör noterna åt dig. Slå sedan på padsen när noterna kommer ner längs banan.
>
> Spela med en MIDI-trumpad, ett keyboard, ett elektroniskt trumset, en handkontroll eller direkt på skärmen. På enheter som stöds lyser padsen i takt med spelet, och du kan styra menyerna från enheten också.
>
> • Fem nivåer, från mycket lätt till expert, med 4 eller 8 pads
> • Scenerna Neon, Ibiza och Metal med artister, publik och ljusshow, och lekfulla världar för barn
> • Versus för 2 spelare på samma skärm, eller på två enheter på samma wifi
> • Öva på en svår del, sänk farten, spela en hel spellista eller stäng av att man kan förlora
> • Fungerar på mobil, surfplatta och Android TV
>
> Spelet började som ett sätt att få mina egna barn intresserade av musik, utan reklam, köp och annat skräp. Så förblir det: gratis, öppen källkod och inget konto. Dina låtar lämnar aldrig enheten om du inte väljer att spela med en vän på samma wifi.

**Bilder** ligger i `docs/play/`: `icon-512.png`, `feature-1024x500.png` och skärmbilder i 1920 × 1080. Använd inte bilder eller filmer med andras musik eller låtnamn.

**Kategori:** Spel → Musik.

## 5. Formulären, i Googles ordning
Svaren är förslag utifrån hur spelet fungerar. Läs frågorna själv, för det är du som intygar dem.

1. **Integritetspolicy:** https://quadpunk.github.io/Midibeat/privacy.html
2. **Inloggningsuppgifter:** allt går att använda utan inloggning eller särskild åtkomst.
3. **Annonser:** nej, appen har inga annonser.
4. **Innehållsklassificering:** din nya mejladress, kategorin Spel. Nej på våld, skräck, sex, droger, svordomar i spelets eget innehåll, spel om pengar, kontantbelöningar, köp och delning av plats. Ja om det frågas om användare kan kommunicera eller dela innehåll: två spelare på samma wifi ser varandras spelnamn och kan skicka en låt. Ingen chatt.
5. **Målgrupp:** spelet har ett eget barnläge, så räkna in 6–8, 9–12, 13–15, 16–17 och 18+. Då gäller Googles familjeregler. Spelet har ingen reklam, spårning, chatt eller köp. Låttexter är av från början i barnläget och slås på för sig där.
6. **Datasäkerhet:**
   - Samlar in eller delar uppgifter: ja. Låtens artist och titel skickas till lrclib.net när låttext är på.
   - Krypterat vid överföring: ja. Det gäller uppgifterna till lrclib.net. Spel på samma wifi är inte krypterat, men startas av spelaren och går direkt till den andra spelarens enhet.
   - Konton: användarna kan inte skapa konto. Sätt att begära radering: nej, du har inga uppgifter att radera.
   - Datatyp: **Filer och dokument**, för artist och titel läses ur filen eller filnamnet. Inget annat.
   - Insamlad och delad. Inte tillfällig (vad lrclib.net sparar vet vi inte). Användaren kan välja bort det. Syfte: appens funktion.
7. **Myndighetsappar:** nej.
8. **Finansiella funktioner:** appen har inga finansiella funktioner.
9. **Hälsa:** appen har inga hälsofunktioner.

## 6. Test och släpp
1. Lägg upp filen som **stängt test**. Nya personliga konton behöver minst 12 testare som är med 14 dagar i sträck.
2. Prova på en riktig telefon: spela en låt, bakåtknappen, välj fil, MIDI-enhet, spel på två enheter, vridning av skärmen.
3. Ansök om att släppa appen för alla.
4. Android TV är ett eget val i Play Console med egna krav och bilder. Vänta med det till efter första släppet.
