# Nowe scenki: plan i karty (reżyser scenek, od 25.12.2026)

Zasady ustalone z użytkownikiem:
- **Częstość bez zmian.** Nowe scenki tylko powiększają pulę, z której losuje planCuriosity.
- **Karta przed kodem.** Każda scenka ma kartę, user ją akceptuje, dopiero potem kod. Opis, portret w katalogu i gra muszą się zgadzać. **Postacie i zachowania mają w katalogu tylko ruchomy portret (CatalogPortrait), bez animacji z budynkiem.** Animację z budynkiem (DemoStage) mają tylko wydarzenia, ulepszenia i akcje. Każdą postać da się wywołać w labie testowym (launchSurprise), który musi pokazywać ją dokładnie tak jak w grze.
- **Seria (odcinki).** Każdy odcinek jest wyraźny, trwa 15–25 s i da się go zauważyć. Katalog pokazuje licznik np. 1/3, a nieobejrzane części są zamazane i mają zagadki. Gra gra kolejne części po kolei, najwyżej jeden odcinek na etap. Postęp zapisuje się jak etapy inspektora (markSeen "id#n").
- **Kostiumy.** Postać wchodzi do budynku już przebrana (dressArrivals). Każda postać ma ludzkie godziny w hours.ts.
- **Wpływ na grę.** Liczby (wagi, przerwy, efekty) zatwierdza szef projektu, a po kodzie puszcza boty. Rowerzysta i zebranie są kodowane z wyłączonym wysyłaniem: szef włączy je po badaniu.
- **Różnorodność.** Każda karta ma punkt „Różnorodność”, który sprawdza, czy teksty i elementy graficzne wystarczają dla immersji. Częsta postać potrzebuje więcej wariantów, rzadka mniej, a stała postać (jeden kot, jeden hydraulik) ma jeden wygląd na budynek.
- **Ręka gracza.** Każda karta mówi, co się dzieje przy **kliku** i przy **uniesieniu** (przeciągnięciu) postaci.
- **Dźwięki.** Po zatwierdzeniu wszystkich kart lista dźwięków idzie do usera, który zdecyduje, co generować, a co dostarczy jako sample. Głosy uzgadniamy z instancją głosów.

Wybrane: kot (seria), trzymający się za ręce (zamiast serii pary), lunatyk, pizza, ciasto, rowerzysta, wiertarka, zalanie, gołąb, pająk, tablica, zebranie.
Odrzucone: alpinista myjący okna, kolędnicy, choinka. Seria pary wypadła.

Kolejność pracy:
1. Mechanizm odcinków razem z kotem.
2. Gołąb, pająk, tablica, trzymanie się za ręce.
3. Pizza, ciasto, lunatyk.
4. Wiertarka, zalanie.
5. Rowerzysta i zebranie (wysyłanie wyłączone).

---

## 1. Zaginiony kot (seria 3 odcinków) — ZAAKCEPTOWANA

- **Wygląd:** mały pręgowany rudy kot z ogonem w górę. Właścicielką jest stała starsza sąsiadka z tej rozgrywki (z laską i imieniem, np. Mrs Rose). Kartka „LOST CAT” z rysunkiem kota.
- **Odcinek 1/3, Ucieczka (~15 s):** kot wybiega ze schodów, przebiega przed kolejką, siada i liże łapę. Ludzie wołają „A cat!” ❗. Potem kot ucieka schodami w górę. Dowolny hol, przechodzi obok kolejki, więc nie potrzebuje pustego holu. Bez wpływu na pasek.
- **Odcinek 2/3, Poszukiwania (~25 s):** sąsiadka z laską w pustym holu swojego piętra woła „Kitty, kitty…”, rozgląda się i przypina na tablicy kartkę „LOST CAT”. Gdy nie ma tablicy, przypina kartkę na ścianie. Kartka wisi do odcinka 3. Bez wpływu na pasek.
- **Odcinek 3/3, Powrót (~20 s):** kot siedzi w kolejce na parterze, wsiada z ludźmi do windy (nie zajmuje miejsca) i jedzie na piętro sąsiadki. Ona bierze go na ręce, pojawiają się ❤, kolejka mówi „Aww”. Kartka znika. **Podnosi pasek:** sąsiedzi odzyskują ~0,3 cierpliwości (liczbę zatwierdza szef).
- **Pętla:** ten sam kot i te same odcinki w kółko (koty uciekają ciągle): 1, 2, 3, 1…
- **Ręka gracza (ZAAKCEPTOWANE):** klik w kota daje miauknięcie albo mruczenie i ❤, bez wpływu na grę. Kota nie da się unieść, bo nie jest gościem. Sąsiadka (w odcinkach i w śladzie) reaguje jak zwykły gość.
- **Ślad:** sąsiadka jadąca z kotem na rękach jako zwykły gość, w dowolnym momencie, także przed odcinkami.
- **Jedyna reguła:** na ekranie najwyżej jeden kot (odcinek i ślad nigdy naraz).
- **Godziny:** 8–19 (ludzie wchodzą i wychodzą, sąsiadka szuka za dnia, do domu wraca przed zmrokiem). Rzadkość: rzadka.
- **Katalog:** karta „The lost cat” z licznikiem odcinków. Zagadki: „Where did it go?”, „Have you seen him?”, „Home at last”. Portret: siedzący kot machający ogonem. Lab: osobny przycisk dla każdego odcinka i dla śladu.
- **Różnorodność:** jeden kot na wieżę, jego maść losuje ziarno budynku (rudy pręgowany, czarny, szary, trójkolorowy). Okrzyki kolejki ~6 („A cat!”, „Kitty!”, „Whose cat is this?”, „Aww, look!”…). Wołanie sąsiadki ~4 warianty. Kartka „LOST CAT” w 3 wersjach (rysunek, „REWARD”, z numerem telefonu w paskach do odrywania).
- **Dźwięki:** miauknięcie, mruczenie, tupot łapek. **Głosy:** „A cat!”, „Kitty, kitty…”, „Aww”.

## 2. Trzymający się za ręce — ZAAKCEPTOWANA (zamiast serii pary)

- Dwie dowolne osoby z jednej grupy wchodzą do budynku już za rękę (tak jak kłótnia: przebrani na wejściu). W kolejce i w windzie stoją obok siebie. **Zasada celu jak przy imprezie:** jadą na to samo piętro, wsiadają razem i wysiadają razem.
- Tylko dla oka (story). Godziny 8–23 (wracają razem ze sklepu, z kina, od znajomych). Rzadkość zwykła, czyli codzienny widok.
- **Ręka gracza (propozycja):** klik jak u zwykłego gościa. Gdy gracz uniesie jedną osobę, ręce się puszczają, a druga sięga za nią z ❗. Po postawieniu znowu chwytają się za ręce.
- **Różnorodność:** bez wariantów (user). To dowolni goście w swoich zwykłych strojach.

## 3. Lunatyk — ZAAKCEPTOWANA

- **Wygląd:** piżama w paski, szlafmyca z pomponem, zamknięte oczy, ręce wyciągnięte przed siebie, powolne człapanie w kapciach, „Zzz” nad głową cały czas.
- **Przebieg (~35 s):** wychodzi z mieszkania na wyższym piętrze, już w piżamie, i staje w kolejce. Wsiada do windy i wysiada na przypadkowym piętrze, stoi, kołysze się i obraca. Wsiada z powrotem i wraca do swojego mieszkania. Ludzie obok szepczą „Shh, don't wake him!”.
- **Klik gracza:** budzi się, robi zawstydzoną minę 😳 („Where… am I?”), „Zzz” znika, dalej jedzie normalnie do domu. To nie pocieszenie i nie zużywa dobrych słów.
- **Uniesienie:** budzi się w powietrzu i macha nogami w przerażeniu 😱 (bez „Zzz”). Po postawieniu kręci mu się w głowie jak każdemu, potem jest zawstydzony 😳 i jedzie normalnie do domu. Obudzony lunatyk nie zasypia znowu.
- **Godziny 0:00–1:45:** o 1:45 nowy lunatyk już nie startuje, więc zdąży wrócić przed zamknięciem etapu o 2:30. Budynek opróżnia się jak zwykle, tak jak zaproponował szef.
- **Pasek:** bez wpływu (story). Nie traci cierpliwości, nigdy nie rezygnuje, nie liczy się do wyniku (jak inżynier). Zajmuje 1 miejsce w windzie.
- **Alarm pożarowy:** budzi się i schodzi schodami.
- **Rzadkość:** rzadki. Jest ciekawostką nocy.
- **Katalog:** „The sleepwalker”, zagadka „Shh, don't wake him.” Portret: kołysze się z rękami przed sobą, „Zzz”. Lab: przycisk (lab pomija godziny).
- **Różnorodność:** rzadki, więc niewiele: 3 piżamy (paski, kropki, krata) i 3 kolory szlafmycy. Mamrotanie przez sen ~5 („Five more minutes…”, „Mmm… pancakes…”). Szepty kolejki ~4. Po przebudzeniu ~3.
- **Dźwięki:** ciche chrapanie, szuranie kapci. **Głosy:** „Shh…”, „Is he asleep?”, „Where… am I?”.

## 4. Dostawca pizzy — ZAAKCEPTOWANA

- **Wygląd:** czerwona czapka z daszkiem i czerwona kurtka (inne niż brązowy uniform kuriera). Płaskie pudło trzymane poziomo na dłoniach, z unoszącą się parą.
- **Przebieg:** wchodzi z ulicy już z pudłem, jedzie na piętro i znika w mieszkaniu. Po kilku sekundach wraca bez pudła, zadowolony, i zjeżdża na parter.
- **Kolejka obok:** wącha i mówi „Mmm, pizza!”, „Is that for me?”. Tylko głos, bez wpływu.
- **Pasek:** bez wpływu (story), bez napiwku (szef).
- **Godziny 18–1:** kolacja, mecz w telewizji, nocne zamówienie po imprezie. Rzadkość: zwykła (codzienny widok wieczorem).
- **Klik:** jak zwykły gość (dobre słowo działa normalnie).
- **Uniesienie:** dynda w powietrzu, ale pudło trzyma idealnie poziomo. Po postawieniu kręci mu się w głowie, a pudło dalej jest poziome.
- **Katalog:** „The pizza delivery”, zagadka „Still hot!”. Portret: kołysze pudłem z parą. Lab: przycisk.
- **Do szefa:** powrót na parter to jeden dodatkowy kurs windy za każdą dostawę.
- **Różnorodność:** częsty, więc potrzeba więcej: 1, 2 albo 3 pudła na sobie, czasem butelka napoju na pudle. Uniform jednej, fikcyjnej pizzerii (bez prawdziwych marek). Głosy kolejki ~8 („Mmm, pizza!”, „Is that for me?”, „Pepperoni?”, „Now I'm hungry.”…). W drodze powrotnej liczy monety albo pogwizduje.
- **Dźwięki:** brak własnych, tylko głosy kolejki.

## 5. Sąsiadka z ciastem — ODRZUCONA (user, 25.12)

- **Wygląd:** fartuch w kratkę, w rękach okrągła blacha z ciastem pokrojonym na 4 kawałki.
- **Przebieg:** wychodzi z mieszkania na swoim piętrze już z ciastem i staje w kolejce. Częstuje po kolei do 3 sąsiadów w tej samej kolejce: kawałek znika z blachy i pojawia się w ręce sąsiada, który je go z „Mmm!” i uśmiechem. Ostatni kawałek zawozi znajomej na inne piętro. Gdy czeka sama, po prostu jedzie.
- **Pasek:** podnosi. Każdy poczęstowany odzyskuje ~0,25 cierpliwości (liczba do zatwierdzenia przez szefa).
- **Godziny 14–19:** ciasto upieczone po obiedzie, pora popołudniowej kawy. Rzadkość: rzadka.
- **Klik:** jak zwykły gość.
- **Uniesienie:** przyciska blachę do siebie z przerażoną miną. Po postawieniu kręci jej się w głowie, potem częstuje dalej, jeśli zostały kawałki.
- **Katalog:** „The neighbor with a cake”, zagadka „Who wants a slice?”. Animacja: 4 piętra, ona i dwie osoby w kolejce na piętrze 2, częstuje, jedzą, jadą.
- **Dźwięki:** brzęk blachy lub talerzyka, „mmm” (głos).

## 6. Rowerzysta — ZAAKCEPTOWANA · wysyłanie wyłączone do badania szefa

- **Wygląd:** kask rowerowy, odblaskowa kamizelka, prowadzi rower obok siebie. Rower zajmuje razem z nim 2 miejsca w windzie, jak wózek inwalidzki.
- **Przebieg:** rano wychodzi z mieszkania z rowerem i zjeżdża do holu, a potem wychodzi na ulicę. Po południu wraca z ulicy i jedzie na swoje piętro. W deszczu jest mokry (krople z kasku, jak parasol u gości).
- **Gdy skończy mu się cierpliwość:** zarzuca rower na ramię i idzie schodami. To zwykła rezygnacja, ale wyraźnie widać, że ciężka.
- **Pasek:** story, ale 2 miejsca zmieniają ruch, więc wysyłanie jest wyłączone do badania botami szefa. Do decyzji szefa: czy jeździ windą towarową jak wózki.
- **Godziny 6–9 w dół i 16–19 w górę:** dojazd do pracy i powrót. Rzadkość: zwykła w tych godzinach.
- **Klik:** jak zwykły gość, a w odpowiedzi dzwoni dzwonkiem.
- **Uniesienie:** rower zostaje na nóżce w kolejce, a on dynda. Po postawieniu kręci mu się w głowie i wraca do roweru.
- **Katalog:** „The cyclist”, zagadka „Ding ding!”. Portret: z rowerem obok, dzwonek. Lab: przycisk.
- **Różnorodność:** częsty w szczycie, więc 5 kolorów roweru i 4 kolory kasku. Czasem plecak albo sakwa. W deszczu mokry, w zimie szalik i rękawiczki (jak goście). Głosy ~4 („Excuse me, bike coming through!”).
- **Dźwięki:** dzwonek rowerowy, terkot wolnobiegu przy prowadzeniu.

## 7. Sąsiad z wiertarką — ZAAKCEPTOWANA

- **Wygląd:** sąsiada nie widać, jest za ścianą. Widać tylko skutki: ściana holu drży, sypie się pył, a przy trzecim wierceniu z tynku wychodzi na chwilę wiertło, kręci się i chowa. Zza ściany słychać „Oops”. Zostaje mała dziurka, do końca rozgrywki, jak inne ślady na ścianach.
- **Przebieg (~15 s):** trzy serie wiercenia z przerwami. Drży ściana na końcu holu, z dala od drzwi windy, gdzie stoi kolejka, żeby wiertło i ludzie nie nachodzili na siebie. Reaguje tylko kolejka tego jednego holu (to samo piętro, ta sama strona szybów). Inne piętra i druga strona nic nie słyszą. Kolejka zatyka uszy, robi złe miny i mówi „Again?!”, „Not now!”.
- **Pasek:** obniża. Każdy w tym holu traci ~0,15 cierpliwości (liczba do zatwierdzenia przez szefa). Wiertarka ma być rzadka, żeby proporcje puli zostały jak dziś.
- **Godziny 10–19:** zwyczaj ciszy w bloku: nie wcześnie rano, nie wieczorem. Rzadkość: rzadka. Potrzebuje kolejki na piętrze (bez ludzi nie ma kogo denerwować).
- **Klik (USUNIĘTE 2026-12-25 na życzenie usera: nie ma pukania w ścianę; wiertarki nie da się przerwać, nie ma też wariantu młotka):** ~~klik w drżącą ścianę to pukanie. Wiercenie przestaje od razu, zza ściany słychać „Sorry!”, a strata cierpliwości kończy się w tej chwili. Dopóki gracz tego nie zobaczy, w katalogu jest to ukryta akcja „Knock on the wall” (needs: drill), tak jak „Calm the dog”.~~
- **Uniesienie:** nie dotyczy, bo nie ma postaci. Ludzie w holu reagują normalnie.
- **Katalog:** wydarzenie (events) z animacją w budynku: 4 piętra, kolejka na piętrze 1, ściana drży, wychodzi wiertło.
- **Różnorodność:** 2–4 serie wiercenia w różnym rytmie, czasem młotek zamiast wiertarki (stuk-stuk, ściana też drży). Dziurka w losowym miejscu. Głosy kolejki ~6 („Again?!”, „Not now!”, „Every single day…”). Zza ściany ~4 („Oops”, „Sorry!”, „Almost done!”).
- **Dźwięki:** wiercenie (seria, sample od usera). Głosy kolejki: „Again?!”.

## 8. Zalanie i hydraulik — ZAAKCEPTOWANA

- **Wygląd hydraulika:** granatowe ogrodniczki, czerwony klucz francuski w ręce, skrzynka z narzędziami (inny niż sprzątacz z mopem i ogrodnik w słomkowym kapeluszu).
- **Przebieg (~60–80 s), jeden człowiek przez cały czas, jak sprzątacz:**
  1. Z sufitu na końcu holu (z dala od kolejki) zaczynają kapać krople, a na podłodze rośnie kałuża (te same kształty co u sprzątacza). Kolejka patrzy w górę: „Is it raining in here?!”.
  2. Po ~10 s hydraulik wchodzi z ulicy i idzie schodami na to piętro. Stawia wiadro pod kroplami, a krople zaczynają w nie wpadać.
  3. Idzie schodami piętro wyżej i znika w mieszkaniu. Z góry słychać stukanie klucza, krople słabną i przestają kapać.
  4. Wraca, zabiera wiadro i staje w kolejce do windy. Zjeżdża na parter i wychodzi. Kałuża schnie powoli (~60 s).
- **Gdzie:** nigdy na najwyższym piętrze (nad nim nie ma mieszkania). Jak sprzątacz i malarz przechodzi obok kolejek i nie potrzebuje pustego holu, bo kałuża sama odsuwa ludzi.
- **Pasek:** bez wpływu (story). Wpływ ma już wiertarka.
- **Godziny: dowolne** (user: pęknięta rura nie wybiera godziny, hydraulik przyjeżdża, kiedy jest zalanie). Dwa warunki techniczne: jest pracownikiem budynku (WORKERS), więc gdy w budynku pracuje ktoś inny, zalanie czeka, aż wyjdzie. Nie zaczyna się w nocy tak późno, żeby nie zdążył wyjść przed zamknięciem etapu o 2:30. Rzadkość: rzadka.
- **Klik i uniesienie:** tak jak u sprzątacza. W czasie pracy nie reaguje, a w windzie w dół jest zwykłym pasażerem.
- **Alarm pożarowy:** schodzi z innymi, a wiadro zostaje do końca alarmu.
- **Katalog:** „The plumber” (people), portret: z kluczem i skrzynką, kiwa się. Zagadka „Drip, drip, drip.” Lab: przycisk.
- **Różnorodność:** jeden hydraulik na budynek (zawsze ten sam, jak sprzątacz). Kałuża w 7 kształtach (jak u sprzątacza). Na suficie zostaje zaciek do końca rozgrywki, w 7 kształtach (jak kałuża): ślad, że tu kiedyś ciekło. Głosy kolejki ~5 („Is it raining in here?!”, „Not again…”). Hydraulik ~3 („Here we go.”, „Fixed!”).
- **Dźwięki:** kapanie na podłogę, potem do wiadra (coraz wyższy ton, gdy wiadro się napełnia), stukanie klucza z góry.

## 9. Gołąb przez otwarte okno — CZEKA NA AKCEPTACJĘ (Q12)

- **Co to jest:** dalszy ciąg istniejącej scenki z oknem, bez własnego losowania. Nie zwiększa liczby ciekawostek. Gdy okno stoi otwarte (70–120 s), czasem (np. 1 na 4 okna) wlatuje gołąb.
- **Przebieg:** gołąb siada na parapecie, kręci głową i zeskakuje do holu. Drepcze po podłodze przy oknie i dziobie okruszki. Kolejka odsuwa się o krok i mówi „A pigeon!”, „Shoo!”. Gdy przychodzi pan w meloniku, żeby zamknąć okno, najpierw macha ręką i gołąb wylatuje, a potem okno się zamyka.
- **Pasek:** bez wpływu (story).
- **Godziny:** w dzień (6–20), bo w nocy gołębie śpią. Okno może być otwarte i w nocy, ale bez gołębia.
- **Klik w gołębia:** gracz go płoszy: trzepot skrzydeł, „gru” i wylatuje przez okno. Pan w meloniku zamyka wtedy okno jak zwykle.
- **Uniesienie:** nie da się, bo to nie gość.
- **Alarm pożarowy:** gołąb wylatuje.
- **Różnorodność:** 3 upierzenia (szary, biały, brązowy w cętki). Czasem przylatuje drugi i siada na parapecie. Głosy kolejki ~5. Dużo nie trzeba, bo zdarza się tylko przy części okien.
- **Katalog:** wydarzenie (events) z animacją w budynku: okno się otwiera, wchodzi gołąb, pan w meloniku go wygania i zamyka okno. Zagadka „Coo?”. Lab: przycisk „okno + gołąb”.
- **Dźwięki:** gruchanie, trzepot skrzydeł, stukanie dzioba o podłogę.

## ZOSTAŁO DO OMÓWIENIA (z userem)

1. **Gołąb (karta 9):** karta gotowa, czeka na akceptację (Q12).
2. **Pająk i arachnofob:** karta do napisania. Pomysł: istniejący pająk ze ściany zjeżdża na nitce przed gościa, który odskakuje z ❗. Tylko na piętrze z pająkiem.
3. **Tablica ogłoszeń:** karta do napisania. Pomysł: gość czyta tablicę i przypina kartkę, która zostaje („Zebranie wspólnoty”, „Czyj rower?”…). Kartka „LOST CAT” kota już jest w karcie 1.
4. **Zebranie wspólnoty:** karta do napisania. Wydarzenie planowane wieczorem (19–21): ludzie z wielu pięter zjeżdżają do holu, potem razem wracają. Wysyłanie wyłączone do badania szefa.
5. **Dźwięki:** po kartach pełna lista dla usera (co generować, co dostarczy jako sample). Wstępna lista jest w sekcji „Dźwięki” każdej karty.
6. **Teksty głosów:** do uzgodnienia z instancją głosów („Moduł generujący głosy ludków”).
7. **Liczby:** wagi puli, przerwy, efekty (powrót kota ~0,3, wiertarka ~0,15) do zatwierdzenia przez szefa, po kodzie jego boty.

## STAN WDROŻENIA (2026-12-25)
Wdrożone (tsc czysty, wszystkie testy zielone, nowy plik testów src/game/newscenes.test.ts):
- **Kot** 3 odcinki w pętli (localStorage "lift-cat-episode"), karta w Zdarzeniach z etapami 1/3-3/3, ślad: stała bywalczyni (elder) z kotem na rękach (30% jej wizyt, gdy nie ma innego kota). Klik w kota: miau + serce. Podniesienie: kot zeskakuje (znika z rąk). Umaszczenie 1 z 4 na wieżę (seed).
- **Za ręce** (zachowanie), **lunatyk**, **pizza** (karty w Ludziach/Zachowaniach, portrety, laboratorium).
- **Wiertarka** (zdarzenie z demem; akcja pukania usunięta).
- **Hydraulik / zalanie** (karta „The plumber”, zacieki 7 kształtów, kałuża 7 kształtów, wiadro).
- **Rowerzysta**: gotowy, ale WYŁĄCZONY flagą `CYCLIST_ON = false` w `src/game/curiosities.ts` (karta i demo pojawią się same po włączeniu).
- Dźwięki syntezowane (zastępcze): drill, drip, meow, bell. W liście „Wanted”: drill, meow, snore, wrench.

Ograniczenia techniczne (1 godzina gry = 10 s):
- Lunatyk 23:00-1:00 (musi wrócić do domu przed zamknięciem nocy o 2:30).
- Zalanie dowolna godzina oprócz 22:00-4:30 (robota trwa ~4 godziny gry; musi się skończyć przed nocą).
- Kot (odcinki) 8:00-19:00; ślad z kotem na rękach o każdej porze.
- Boty: wiertarka i hydraulik działają w botach (applyCuriosity); efekt powrotu kota (0.3) w botach nie występuje.

Do sprawdzenia przez szefa: bot study rowerzysty (miejsce w kabinie), wpływ wiertarki (0.15) i kota (0.3) na balans.


## POPRAWKI PO OGLĄDANIU (2026-12-25, uwagi użytkownika) — obowiązują zamiast starszych opisów w kartach

- **Rowerzysta:** rower jest 2 razy większy i narysowany na środku ludzika, bo prowadzony rower jest tuż przy ciele. Kierownica (wyższy element) jest zawsze po stronie, w którą idzie (jak przód wózka). Na schodach, także w drodze do schodów, niesie rower na ramieniu. Uniesiony puszcza rower, który zostaje w kolejce. W windzie rower jest pokazany od przodu: pionowa opona, kierownica z chwytami, dzwonek, lampka, widelec i błotnik. Stoi po jego prawej ręce, czyli na ekranie po lewej. Klik pociesza go jak każdego (najwyżej 2 razy), a on dziękuje dzwonkiem („Ding ding! Thanks!”).
- **Trzymający się za ręce:** nad parą jest jedno bijące serduszko, między głowami. Para jest zawsze razem: wsiada tylko razem (gdy w kabinie jest jedno wolne miejsce, puszcza ludzi za sobą), wysiada jedno po drugim i odchodzi w tę samą stronę. Gdy jedno zrezygnuje, idą oboje. Gdy jednego nie ma (przeniesiony na inne piętro, zrezygnował), drugie jest zwykłym gościem. Zgoda szefa, testy w newscenes.test.ts.
- **Lunatyk:** na złym piętrze nie idzie do mieszkania. Wychodzi z kabiny pod drzwi, stoi i kołysze się ~6 s (SLEEPER_SWAY_MS), potem wzywa windę i jedzie do domu. Piżama jest jaskrawa, w jednym kolorze z czapką (oprócz białego pompona), łącznie ze spodniami. Ręce są w kolorze piżamy, odrobinę dłuższe i grubsze, uniesione na wysokość ramion i zawsze zwrócone w stronę chodzenia. Zimowa czapka nie wchodzi na nakrycia nowych postaci.
- **Hydraulik:** najpierw kapie, a po ~10 s (PLUMBER_COMES_MS) hydraulik wchodzi z ulicy i idzie schodami na piętro zalania. Wiadro stawia dopiero, gdy rusza z tego piętra do mieszkania wyżej. Ma niebieskie ogrodniczki (szelki, mosiężne guziki, cały dół niebieski) na czerwonej koszuli.
- **Wiertarka:** dziura i dymek są na środku gołej ściany, między oknami (wallMid w Happenings.tsx). Na telefonie, gdzie lewy hol nie ma okien, wiertarka jest zawsze w lewym holu. Dźwięk wiertarki dostarczy użytkownik (sample).
- **Kot:** zamiast rysunku CSS jest emoji kota OpenMoji 1f408, stojącego na czterech łapach (nigdy siedzący). Kot czarny to 1f408-200d-2b1b, szary i trójkolorowy to ten sam kot przez filtr.
- **Skrzynka z bezpiecznikami** (awaria prądu): działa przy pierwszym kliknięciu (akcja na pointerdown) i jest większa (16×20).
- **Dźwięki kota (sample od użytkownika, public/sounds):** catangry.mp3 gra, gdy kot wybiega przez hol. purr.mp3 gra co 10–20 s, gdy kot jest na rękach. meow.mp3 gra co 10–20 s, gdy kot idzie z kimś, oraz po kliknięciu. Kot jest 2 razy większy.
- **Wolnobieg roweru (syntezator, „freewheel”):** szybkie, wysokie cykanie (~14 na sekundę) z cichym echem. Słychać je tylko wtedy, gdy rowerzysta prowadzi rower po piętrze: przy wejściu z ulicy, przy wsiadaniu i przy wysiadaniu. Nie słychać go na schodach ani w kabinie.
- **Wiertarka i chrapanie (sample od użytkownika):** drill.mp3 gra raz na serię wiercenia i jest ucinany z krótkim wyciszeniem, gdy seria się kończy. snore.mp3: śpiący lunatyk chrapie cicho i rzadko, co 16–28 s, przez ok. 3,5 s (fragment nagrania). Po obudzeniu chrapanie od razu cichnie.
- **Katalog, zakładka Sounds, grupa „The new scenes”:** drill, drip, meow, catangry, purr, bell, freewheel, snore. Obrazki to te same elementy, które rysuje gra: drżąca ściana z pyłem, zaciek z kroplami i wiadrem, kot OpenMoji, sąsiadka z kotem na rękach (nowy portret catlady), portret rowerzysty, rower z kręcącymi się kołami, portret lunatyka.
- **Rower prowadzony:** jest rysowany poza ciałem ludzika, więc nie podskakuje z jego krokiem, tylko sunie razem z nim. Koła mają 8 szprych i kręcą się przy prowadzeniu po piętrze, nie w windzie i nie na schodach. Cykanie jest głośniejsze. Chrapanie jest o 20% głośniejsze.
- **Chrapanie w częściach (sample od użytkownika):** w grze gra snore1a, potem 1b, 2a, 2b (wdech, wydech, wdech, wydech) w kółko, dopóki lunatyk stoi uśpiony pod windą albo w kabinie (nie podczas chodzenia). W czasie wdechu odchyla się o 6° do tyłu, czyli od rąk. Oś obrotu jest przy stopach. W czasie wydechu wraca do pionu. Ruch trwa dokładnie tyle co dana część nagrania. W kabinie zachowuje się tak samo jak pod windą. W katalogu gra całe snore.mp3. Cichość części to SAMPLE_TRIM 0.42.

- **Pukanie w ścianę USUNIĘTE (user):** nie ma akcji, karty, dema, dźwięku „knock”, „Sorry!” ani wariantu młotka. Wiertarki nie da się przerwać (szef: liczby zostają, boty i tak nigdy nie pukały). Dzwonek roweru gra z nagrania użytkownika (public/sounds/bell.mp3).
