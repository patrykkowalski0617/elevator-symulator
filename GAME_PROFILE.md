# Profil gry: o co chodzi w Elevator Manager (szkic, 23.12.2026)

Dokument dla użytkownika i wszystkich instancji. Najpierw stan obecny (co gra robi dziś), potem diagnoza, potem propozycja profilu.
Decyzje są w sekcji 5. **Stan: wdrożone w 1.10.0** (week.ts, throughput.ts REF_BUILDING, ekran nocy, powtórka dnia); wyjątek: zapowiedź szczytu w HUD (3.4) jeszcze nie.

---

## 1. Stan obecny (z kodu, wersja 1.9.0)

**Ramy biegu.** Jeden bieg "The Tower": start w poniedziałek 05:00, doba = 240 s (10 s = godzina), tydzień ≈ 28 min.
Kamień milowy w 30:00 (`RUN_S`), potem gra toczy się dalej bez końca. Budynek rośnie sam z 5 do 11 pięter
(`GROWTH_AT`: 4:00, 8:12, 12:36, 17:12, 22:00, 27:00), przy każdym piętrze wybór 1 z 3 perków i nowa półka w sklepie.

**Przegrana (dwie drogi).** Pasek satysfakcji spada do 0 (`checkEnd`) albo hol piętra jest przepełniony za długo (`overrun.ts`).

**"Wygrana".** Nie ma jej naprawdę. W 30:00 gracz dostaje gwiazdki: `1 + (pasek ≥ 50) + (cały sklep kupiony)`.
Osobno okno "wieża ukończona" (wszystkie piętra + cały sklep + pusta noc). Do tego punkty (`score`) i monety.

**Co steruje paskiem.**
- Dowóz: +2,5 / +1,5 / +0,5 / −0,5 zależnie od czekania (<15 / <35 / <60 / dłużej), monety 4 (+3 gdy <20 s).
- Rezygnacja: −6 (zły: −9) × kara trudności × odległość schodami; skarga wózka −7; VIP spóźniony −4.
- Narzędzia z `tools.ts`: wgniecenia (pies, spóźnialski, gaz, kłótnia, katar, inspektor, VIP), podniesienia (staruszek, żart,
  pogawędka, słuchawki), luz (alarm). **Grupę wybiera pasek**: zielony → więcej wgnieceń (×2,2 przy ≥80), niski → więcej podniesień (×2,5 przy <55).

**Liczba ludzi.** Rządzi `throughput.ts`: wpuszcza kolejną osobę tylko gdy `L < μ × 30 s / 60`, gdzie **μ to przepustowość
windy gracza** (jego wagony, napędy, drzwi, parking). Do tego limity piętra (3) i holu (6). W nocy ta sama arytmetyka opróżnia budynek
przed ciszą 2:00–4:30 (do ok. 1:30 ludzie jeszcze wracają: budynek w dużym mieście).

**Czynności gracza.**
| czasownik | narzędzie | |
|---|---|---|
| dyspozycja | wysłanie wagonu (umiejętność z odnowieniem), przytrzymanie drzwi, przystanki ekspresu | refleks |
| opieka | kliknięcie ludzika (pocieszenie), podniesienie/przeniesienie, konsjerż | uwaga |
| utrzymanie | awaria → inżynier, kontrakt serwisowy, monitoring | reakcja |
| inwestycje | sklep (15 pozycji, 1–4 poziomy), perk 1 z 3 przy każdym piętrze | plan |
| odkrywanie | scenki, ciekawostki, katalog (szare "???" do pierwszego spotkania) | ciekawość |

---

## 2. Diagnoza: dlaczego gra "nie wie, o co w niej chodzi"

**D1. Kieratowa przepustowość: zakup nie daje ulgi.** Governor liczy limit ludzi z przepustowości **budynku gracza**. Kupujesz wagon →
μ rośnie → gra wpuszcza proporcjonalnie więcej ludzi → średnie czekanie wraca do ~30 s (prawo Little'a). Zakup daje więcej monet,
ale nie mniej presji. Skutek: czekanie jest stałe z konstrukcji, a o wyniku decyduje cierpliwość ludzi (liczba trudności) kontra te 30 s,
a nie decyzje gracza. **To główna przyczyna braku poczucia wpływu.**

**D2. Gumka na pasku karze dobrą grę.** Wysoki pasek przywołuje psa, spóźnialskich ×2,2, inspektora; niski przywołuje staruszka i żarty.
Pasek jest ściągany do środka niezależnie od gracza. Narzędzia są widoczne (to dobrze, zgodnie z zasadą "bez ukrytych dźwigni"), ale
ich **częstość zależna od paska** to wciąż dźwignia: gracz, który gra świetnie, dostaje więcej kłód pod nogi.

**D3. Trzy cele, które się nie łączą.** Przetrwać (pasek > 0), zebrać gwiazdki w 30:00 (w tym "cały sklep" = cel księgowy, zależny od
monet, czyli od liczby ludzi, czyli od governora), ukończyć wieżę. Gracz nie wie, który jest ważny, a 30:00 nie ma odpowiednika w świecie gry
(tydzień kończy się w 28:00, w niedzielę w nocy).

**D4. Scenki walczą z tłumem i same są ukrytym zaworem.** `sceneroom.ts` szuka najpustszego holu i w tym czasie **ścina przyjazdy**
do 30 %, a po 15 s do 5 % (`THIN_SEEKING*`). To zawór arytmetyczny, którego reguła z CLAUDE.md zabrania; i mimo to scenki są rzadkie
(otwarty wątek: "za rzadko").

**D5. Rytm doby nie jest strukturą gry.** Doba ma wyraźne fazy (poranny szczyt 6–9, południe, wieczorny szczyt 15–18, pusta noc), ale
wzrost budynku (`GROWTH_AT`) dryfuje względem doby (4:00 = wtorek 05:00, 8:12 = środa 06:12, ...): nowe piętro trafia w środek szczytu.
Noc jest pusta, ale nic się w niej nie dzieje dla gracza.

---

## 3. Profil gry (propozycja)

### 3.1 Jednym zdaniem
**Jesteś zarządcą wind w rosnącym bloku mieszkalnym. Przeprowadzasz lokatorów przez jeden tydzień: każdy dzień to runda
(dwa szczyty i cisza między nimi), każda noc to przerwa na zakupy, rozbudowę i scenki. Wygrywasz, gdy w niedzielę w nocy
lokatorzy wciąż chcą tu mieszkać.**

### 3.2 Rola gracza
Dyrygent, nie maszynista. Gracz ma trzy warstwy decyzji, każda w innym tempie:
1. **Sekundy** (taktyka): kogo wysłać, kogo pocieszyć, komu przytrzymać drzwi, inżynier do awarii.
2. **Doba** (plan): przygotować się na szczyt, który gra **zapowiada** (patrz 3.4); ustawić przystanki ekspresu pod kierunek ruchu
   (rano w dół, wieczorem w górę).
3. **Tydzień** (strategia): w co inwestować (przepustowość czy spokój ludzi czy automaty), które perki brać.

### 3.3 Rola gry
Gra jest **budynkiem z kalendarzem**, nie przeciwnikiem z gumką:
- ustala popyt z planu (piętra, dzień tygodnia, godzina, trudność), **nie** z paska;
- gwarantuje, że popyt jest **wykonalny** dla dobrze zarządzanego budynku (governor), ale nie dopasowuje się do budynku gracza;
- dawkuje uwagę (pacer, `attention.ts`): coś zawsze się dzieje, nigdy za dużo naraz;
- nagradza ciekawość scenkami w zarezerwowanych miejscach i w nocy.

### 3.4 Przepustowość: obietnica budynku zamiast kieratu (naprawa D1)
Dwie liczby zamiast jednej:
- **μ_ref, budynek wzorcowy**: przepustowość budynku, jaki *rozsądny* gracz ma w tym momencie (piętra wg planu + zakupy, które
  były na półce i na które było go stać, np. wg mediany botów). Z niej liczony jest **popyt**: `L ≤ μ_ref × 30 s / 60`.
  `BUILT_FOR_WAIT_S = 30` zostaje zamrożone; zmienia się tylko to, *czyje* μ w nie wchodzi.
- **μ_gracza, budynek gracza**: jego realna przepustowość. Służy tylko jako **bezpiecznik** (nigdy więcej niż np. 2× to, co jego wagony
  przewiozą w 30 s), żeby nie było lawiny nie do odrobienia, i do pustej nocy.

Skutek: gracz, który inwestuje lepiej niż wzorzec, **czuje ulgę** (czekanie < 30 s, zielony pasek, więcej czasu na scenki);
gracz, który zaniedbuje, **czuje presję** (czekanie > 30 s) i widzi dlaczego. Między μ_gracza a μ_ref leży cały jego wpływ.

**Widoczne dla gracza** (UI): przed każdym szczytem mała zapowiedź w HUD, np. *"Jutro rano: ok. 40 os./min · twoje windy: 32"*,
a w nocnym podsumowaniu wykres dnia (popyt vs przepustowość). To zamienia governor z ukrytej arytmetyki w **informację, na którą gracz
odpowiada zakupem**: to jest serce strategii.

### 3.5 Pasek bez gumki (naprawa D2)
- Narzędzia (`tools.ts`) zostają, ze swoimi przerwami i postaciami. **Ich częstość wynika z planu dnia i trudności**, nie z paska.
- Pasek może wpływać tylko na **wybór**, nie na liczbę (np. przy niskim pasku z tej samej puli częściej wypada podniesienie zamiast
  wgniecenia), i to tylko na Easy. Na Normal/Hard: brak reakcji na pasek.
- Podniesienia, które gracz **sam wywołuje**, są lepsze niż te, które gra daje z litości: konsjerż, kawa, muzyka, pocieszanie.
  Wtedy ratunek jest zasługą gracza.

### 3.6 Struktura tygodnia: doba jako runda (naprawa D3 i D5)
| faza | godziny | czas realny | co robi gracz | co robi gra |
|---|---|---|---|---|
| poranek | 5–9 | ~40 s | szczyt w dół (z pięter do holu) | test przepustowości |
| dzień | 9–15 | ~60 s | spokój: scenki, sklep, VIP-y, wózki | dawkuje ciekawostki i zadania |
| wieczór | 15–18 | ~30 s | szczyt w górę (z holu na piętra) | test przepustowości |
| zmierzch | 18–24 | ~60 s | dogaszanie, awarie, goście | governor zaczyna opróżniać budynek |
| **noc** | 0–4 | ~40 s | **podsumowanie dnia, sklep, perk** | budowa piętra, scenki na pustych piętrach |

- **Nowe piętro buduje się w nocy** (ekipa w pustym budynku; rano piętro już jest). 7 nocy w tygodniu → 6 rozbudów 5 → 11 pięter: pasuje
  dokładnie do obecnego wzrostu. Perk 1 z 3 wybierany w nocy, w ciszy, bez szczytu na karku.
- **Noc nie zatrzymuje gry**, ale jest wolna od presji: to naturalny "ekran między rundami" bez wychodzenia z gry.
- Weekend (sob.–niedz.) już jest łagodniejszy: zostaje jako oddech przed finałem; piątkowy wieczór najcięższy = szczyt tygodnia.

### 3.7 Cel, wynik, wygrana
- **Przegrana:** pasek = 0 albo przepełniony hol (bez zmian).
- **Wygrana:** przetrwanie do niedzieli w nocy (koniec tygodnia ≈ 28:00) zamiast sztucznego 30:00.
- **Ocena dnia** (w nocnym podsumowaniu): 0–3 gwiazdki za dzień, z rzeczy, na które gracz ma wpływ:
  ★ nikt nie zrezygnował w szczycie powyżej X, ★ średnie czekanie poniżej obietnicy (30 s), ★ VIP-y/wózki obsłużone.
  Wynik tygodnia = suma gwiazdek dni (max 21). Gwiazdki żyją w HUD od pierwszej nocy (otwarty wątek "gwiazdki w HUD").
- **"Cały sklep" przestaje być gwiazdką.** Zostaje jako osiągnięcie (wieża ukończona), bo to cel księgowy, nie zręcznościowy.
- Po niedzieli: "następny tydzień" (gra bez końca, jak dziś) albo nowa gra.

### 3.8 Scenki: zarezerwowana scena zamiast zaworu (naprawa D4)
- **Każde piętro ma "scenę"**: stałe miejsce w holu (np. koniec holu przy oknie / gniazdku), gdzie nikt nie staje w kolejce.
  Kolejka ma swoją stronę, scena swoją. Scenka (żarówka, ogrodnik, okno, malarz...) idzie tam od razu, bez szukania pustego holu.
- `THIN_SEEKING` / `THIN_PLAYING` (ścinanie przyjazdów) **do usunięcia**: to ukryta dźwignia. Scenka nie potrzebuje mniej ludzi,
  potrzebuje swojego miejsca.
- **Noc = scena całego budynku**: puste piętra to miejsce na większe scenki (malarz, woźny z mopem, ogrodnik, nocna zmiana,
  sprzątanie po imprezie, ekipa budowlana na nowym piętrze). Gracz ma wtedy czas patrzeć.
- Pacer liczy scenki na dzień (cel np. 4–6 dziennie na Easy, 2–4 na Hard), a badanie mierzy "scenki na bieg" (otwarty wątek).

### 3.9 Trudność = na co idzie uwaga (zgodnie z zasadą użytkownika)
| | Easy | Normal | Hard |
|---|---|---|---|
| popyt vs μ_ref | 0,7 | 1,0 | 1,3 |
| po co jest uwaga | świat, scenki, katalog | po równo | przetrwanie |
| zapowiedź szczytu | dokładna | dokładna | przybliżona |
| pasek wpływa na wybór narzędzi | tak (łagodnie) | nie | nie |
| scenki na dzień | dużo | średnio | mało |

(liczby orientacyjne; wyznaczą je boty, balans należy do szefa projektu)

---

## 4. Co zostaje, co się zmienia, co wylatuje

**Zostaje bez zmian:** symulacja, postaci i zachowania (`BEHAVIOURS`), narzędzia jako jedyne dźwignie, pusta noc, cisza 2:00–4:30,
`BUILT_FOR_WAIT_S = 30`, `INTERFLOOR_SHARE = 0.08`, sklep, perki, katalog, pacer uwagi, dwie drogi przegranej.

**Zmienia się:**
- governor: popyt z μ_ref, μ_gracza tylko jako bezpiecznik (`throughput.ts`, `director.ts planTick`);
- częstość narzędzi niezależna od paska (`groupWeight`, `latecomerChance`, `barLift`, `barBite`);
- wzrost budynku w nocy zamiast `GROWTH_AT`;
- gwiazdki: za każdy dzień, w HUD; koniec tygodnia zamiast 30:00;
- scenki: stałe miejsce w holu + noc.

**Wylatuje:** ścinanie przyjazdów przez scenki (`THIN_*` w `sceneroom.ts`), gwiazdka "cały sklep", kamień milowy 30:00 (zastąpiony
niedzielną nocą).

**Do zbadania botami po zmianie:** różnica wyniku gracz aktywny vs pasywny (miara "wpływu", cel: wyraźna na każdym poziomie),
odsetek wygranych w widełkach `score.js`, scenki na dzień, puste noce 100 %.

---

## 5. Decyzje (projektant gry, po odpowiedziach użytkownika 23.12.2026)

Użytkownik oddał decyzje o grywalności projektantowi. Ustalone:

- **Q0 TAK.** Popyt z budynku wzorcowego (μ_ref), budynek gracza tylko jako bezpiecznik. 30 s zostaje zamrożone.
- **Q1 TAK.** Noc to domknięcie etapu: budynek się opróżnia, przychodzi podsumowanie dnia, w nocy buduje się nowe piętro, gracz wybiera
  strategię na następny dzień (to jest "perk": 1 z 3 kart, np. "cierpliwi lokatorzy", "wyższy czynsz") i robi zakupy.
  **Gra stoi na ekranie nocy**, aż gracz kliknie "Następny dzień". Rano rusza nowy dzień.
- **Q2 TAK.** Częstość narzędzi nie zależy od paska. Zależy od tego, jak często coś zdarza się w życiu (zasada użytkownika):
  | klasa | przykłady |
  |---|---|
  | codzienne (wiele razy dziennie) | telefon, słuchawki, zakupy, kurier, pogawędka, spóźnialski |
  | często (raz, dwa razy dziennie) | żart, kłótnia, okno, ładowarka, katar, wózek, dziecko, VIP |
  | rzadko (co kilka dni) | pies, gaz, inspektor, żarówka, staruszek, awaria, ogrodnik, mop |
  | bardzo rzadko (raz na tydzień albo wcale) | alarm, przerwa w prądzie, malarz, UFO |
- **Q3 (wyjaśnione).** "Ścinanie przyjazdów" = gdy scenka szukała miejsca, gra po cichu wpuszczała mniej ludzi do budynku. To znika.
  Scenki grają **w losowych miejscach, tam gdzie scenka na to pozwala** (żarówka w pustym holu, kłótnia i żart w kolejce, okno przy
  oknie). Gdy w danej chwili nie ma pasującego miejsca, scenka czeka albo wybiera inne piętro, bez wpływu na liczbę ludzi. "Stała scena" odpada.
- **Q4.** Cel i koniec gry:
  - **Dzień = poziom** (ok. 4 min). Pon–nd = 7 poziomów, jeden tydzień = jedna gra (~28 min).
  - **Cel dnia widoczny w HUD od rana**: dotrwać do nocy. Gwiazdki dnia: ★ dzień przetrwany, ★★ pasek o północy ≥ 50,
    ★★★ pasek o północy ≥ 75. Podsumowanie nocy pokazuje gwiazdki, rezygnacje, średnie czekanie, VIP-y, nowe postaci.
  - **Przegrana dnia (pasek 0 albo przepełniony hol) = powtórka tego dnia** od rana, z budynkiem i monetami z poprzedniej nocy.
    Nie wraca się do poniedziałku.
  - **Sukces = przetrwany tydzień**: ekran końcowy w niedzielę w nocy, suma gwiazdek (max 21), najlepszy wynik zapisany.
  - Potem **"Tydzień 2"**: nowa wieża, wyższy poziom trudności (Easy → Normal → Hard jako kolejne tygodnie, albo wybór od razu).
  - "Cały sklep kupiony" tylko jako osiągnięcie. Kamień milowy 30:00 znika.
- **Dni zamiast er 6-minutowych** (każdy dzień dokłada coś nowego):
  pon. podstawy i nauka, wt. VIP-y i awarie, śr. wózki i dzieci, czw. alarmy, pt. najcięższy wieczór tygodnia,
  sob. i nd. bez porannego szczytu, nd. wieczór = finał.

## 6. Poprawka użytkownika (23.12.2026): etapy zamiast dni tygodnia

Budynek nie rośnie o piętro dziennie, więc nie ma nazw dni tygodnia. Gra ma **7 etapów, po jednym na każdą wysokość wieży**: "Stage 1 · up to floor 4",
"Stage 2 · up to floor 5" ... "Stage 7 · up to floor 10". Etap trwa jedną dobę zegara (rytm doby zostaje: poranny i wieczorny szczyt, pusta noc), noc zamyka
etap, przegrany etap gra się od nocy przed nim, noc ostatniego etapu kończy grę: "The tower is complete". Pracownicy budynku (malarz, sprzątacz, ogrodnik,
dozorca z żarówką) są w budynku najwyżej pojedynczo (`WORKERS` w `curiosities.ts`).
