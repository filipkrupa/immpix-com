# IMMPIX, dizajnový systém

Jediný zdroj pravdy pre značku. Čo tu nie je, najprv doplňte sem, až potom do kódu.

## Idea

**V každom pixeli je svet.** / **There is a world in every pixel.**

Jeden štvorcový pixel sa zblízka ukáže ako blok tisícov porcelánových kolíkov, ktoré sa preskupujú do scén. Znak, písmo aj pohyb hovoria to isté: z mriežky sa jeden kolík zdvihne a rozsvieti.

## Logo

Súbory sú v `brand/`.

| Súbor | Použitie |
|---|---|
| `wordmark.svg` | hlavné logo; písmená dedia `currentColor`, pixel je žltý |
| `symbol.svg` | samostatný znak na porceláne |
| `symbol-mono.svg` | jednofarebne: pečiatka, gravírovanie, znak na ultramaríne |
| `favicon.svg`, `favicon.ico` | karta prehliadača; SVG sa prispôsobí tmavému režimu |
| `icon-180.png`, `icon-512.png` | ikona na ploche telefónu, PWA |
| `og-template.html` | náhľad pri zdieľaní, `?lang=sk` alebo `?lang=en` |

- **Znak:** mriežka 16 × 16, deväť kolíkov 4 × 4 s medzerou 1. Stredný horný je zdvihnutý o 2. Stredný stĺpec tak zároveň tvorí „i“.
- **Slovo:** Anybody, `wght 712`, `wdth 125`. Hrúbka je zvolená tak, aby driek I mal k výške písmen pomer 4 : 14, rovnako ako stĺpec v znaku. Druhé I nesie pixel. Žiadne iné písmeno sa neupravuje.
- **Ochranná zóna:** zo všetkých strán dve šírky žltého pixela.
- **Najmenšia veľkosť:** slovo 80 px na šírku, znak 16 px. Znak v násobkoch 16 px, aby hrany ostali ostré.
- **Farby písmen:** ultramarín alebo atrament na porceláne, porcelán na ultramaríne alebo atramente.
- Znak a slovo nedávajte tesne vedľa seba, opakovali by ten istý motív. Vyberte jedno.
- Logo sa nenakláňa, neobrysuje, netieňuje a nesádza živým textom. V texte píšte IMMPIX.

## Farby

| Názov | Hex | Úloha |
|---|---|---|
| Ultramarín | `#2436C9` | domov značky, hlavné pozadie, odkazy na porceláne |
| Porcelán | `#F4F3F8` | kolíky, svetlé pozadie, text na tmavom |
| Žltá | `#FFD24A` | živý pixel: jediné miesto, kde sa niečo deje |
| Atrament | `#12123A` | text na svetlom, nočné scény |

Kontrast podľa WCAG 2.x, vypočítaný z hex hodnôt (platí oboma smermi):

| Dvojica | Pomer | Text |
|---|---|---|
| porcelán + atrament | 16,21 : 1 | AAA |
| žltá + atrament | 12,42 : 1 | AAA |
| ultramarín + porcelán | 7,78 : 1 | AAA |
| ultramarín + žltá | 5,96 : 1 | AA; AAA len pri veľkom texte |
| ultramarín + atrament | 2,08 : 1 | nikdy pre text ani ovládacie prvky |
| porcelán + žltá | 1,31 : 1 | nikdy pre text; len ozdoba v logu |

- Žltá sa na obrazovke objaví mimo loga raz: hlavná akcia alebo živý pixel. Text na žltej je vždy atrament.
- Focus: obrys 3 px s odstupom 3 px. Na porceláne ultramarín, na ultramaríne a atramente žltá.
- Stlmený text nerobte priehľadnosťou. Hierarchiu tvorí veľkosť a hrúbka.

## Písmo

**Anybody Variable** na nadpisy, **Onest Variable** na všetko ostatné (vzhľad 3D). Vo vzhľade ASCII je jediným písmom **Martian Mono Variable**, pozri Dva vzhľady. Vždy načítajte `latin` aj `latin-ext`, inak sa rozpadne slovenská diakritika. Súbory sú v `brand/fonts/`.

| Rola | Písmo | Veľkosť | Riadok | Nastavenie |
|---|---|---|---|---|
| Claim | Anybody | `clamp(2.75rem, 9vw, 8.5rem)` | 1.02 | wght 760, wdth 50–150 |
| Nadpis 1 | Anybody | `clamp(2.25rem, 5.5vw, 4.5rem)` | 1.05 | wght 740, wdth 110 |
| Nadpis 2 | Anybody | `clamp(1.625rem, 3vw, 2.5rem)` | 1.12 | wght 700, wdth 105 |
| Úvodný text | Onest | `clamp(1.125rem, 1.6vw, 1.375rem)` | 1.5 | wght 400 |
| Text | Onest | `1.0625rem` | 1.6 | wght 400, najviac 65 znakov |
| Tlačidlo, navigácia | Onest | `1rem` | 1.2 | wght 600 |
| Poznámka | Onest | `0.875rem` | 1.45 | wght 500, najmenšia veľkosť |

- **Šírka nesie význam:** úzky rez je pixel zdiaľky, široký je svet zblízka. V claime je „V každom pixeli“ úzke a „je svet.“ široké, oba riadky majú rovnakú veľkosť aj dĺžku. Inde šírky nemiešajte.
- Nadpisy sa píšu ako veta, nie verzálkami.
- V claime strážte dotyk dĺžňov, mäkčeňov a spodných ťahov medzi riadkami.

## Dva vzhľady

**ASCII** je predvolený, **3D** je druhý. Obsah, farby zastávok, kamera aj správanie sú spoločné, líši sa kresba scény a písmo.

- Zo znakov je iba scéna. Texty, tlačidlá a navigácia sú vždy skutočný text.
- Písmo ASCII: Martian Mono, `wdth 75`; nadpisy `wght 700`, text 400, tlačidlo 700. Veľkosti sú menšie než v 3D, lebo znaky sú širšie. Najmenší text 13 px. Licencia OFL, `brand/fonts/martian-mono-OFL.txt`.
- Na tmavej zastávke znaky svietia (hustota = svetlo), na svetlej sú atramentové (hustota = tieň).
- Znaky sa textu vyhnú, pod písmenami ostáva čisté pozadie. Kontrast textu aspoň 4,5 : 1.
- Živý pixel je v ASCII žltý kurzor.
- Prechod je vlna od prepínača, 1 300 ms. Kamera ostáva na mieste; výnimka je zastávka Kontakt, kde je v ASCII bližšie, aby sa slovo dalo prečítať.

**Prepínač vzhľadu** je malá porcelánová dlaždica s listrovou glazúrou. Pomenúva cieľ: v ASCII „3D“, v 3D „ASCII“. Je to jediný prvok, ktorý smie mať farebný prechod a nakláňať sa; odtiene glazúry sú z farieb zastávok. Text je atrament. Pri `prefers-reduced-motion` stojí.

## Tvar

- Základná jednotka 4 px, rozostupy 4, 8, 16, 24, 40, 64, 104.
- Hrany sú rovné, zaoblenie 0. V 3D smie mať kolík drobné skosenie, aby chytil svetlo.
- Hĺbku robí skutočné svetlo v 3D scéne, nie tiene pod kartami.

## Pohyb

1. **Hýbu sa kolíky, nie stránka.** Scéna sa mení výškou kolíkov. Text ostáva pokojný a čitateľný.
2. **Zmena má miesto pôvodu.** Vlna sa šíri od dotyku, kurzora alebo živého pixela, nikdy zo všetkých strán naraz.
3. **Porcelán má váhu.** Rýchly rozbeh, dlhé dosadnutie, bez pruženia: `cubic-bezier(.2, .8, .2, 1)`.
4. **Trvanie:** odozva 120 ms, prvok rozhrania 240 ms, zmena scény 900 – 1 400 ms.
5. **Medzi zastávkami sa svet preskladá.** Z bloku sa uvoľnia voxely, preletia a uložia sa do ďalšej scény. Riadi ich skrolovanie, fungujú oboma smermi a v pokoji nie je žiadny vidieť. Platí pre oba vzhľady.
6. **Pohyb nikdy nezdržuje.** Obsah a ovládanie fungujú hneď, scrollovanie sa neunáša.
7. **`prefers-reduced-motion`:** scény sa vymenia bez vlny, nič sa nehýbe samo.

V rozhraní animujte len `transform` a `opacity`. Šírku písma animujte najviac raz, v claime.

## Hlas

- Návštevníkovi vykáme, o sebe hovoríme „my“.
- Konkrétne: čo vznikne, z čoho a čo s tým človek urobí. Najprv výsledok, potom technológia.
- Krátke vety, slovesá namiesto podstatných mien. Bez emoji a výkričníkov.
- Tlačidlo pomenuje, čo sa stane.
- Oblasti práce spomíname, klientov a ich weby neukazujeme.

| Takto | Takto nie |
|---|---|
| Postavíme vám web, ktorý sa dá ohmatať. | Prinášame inovatívne digitálne riešenia. |
| Napíšte nám, čo chcete vytvoriť. | Posuňte svoj biznis na vyššiu úroveň! |
| Spájame umenie s elektronikou, webom a 3D tlačou. | Sme tím nadšencov s vášňou pre technológie. |

## Čomu sa vyhnúť

- farebné prechody (okrem oblohy zastávok a glazúry prepínača), neón, žiara okolo prvkov, sklenené karty
- drobné verzálkové nadpisy nad nadpismi, číslovanie sekcií na ozdobu
- žltá ako plocha alebo druhá žltá vec na tej istej obrazovke
- pixel art a retro hry: pixel je tu porcelánový predmet, nie nostalgia; ASCII je sadzba, nie starý terminál (žiadna zelená na čiernej, riadky obrazovky ani blikanie)
- fotobanka, ikony v krúžkoch, rad troch rovnakých kariet
- sľuby, čísla a referencie, ktoré nevieme doložiť
