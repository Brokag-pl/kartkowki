# Kartkówka 2.0: raport z niezależnych testów

Wszystkie „zdjęcia” wygenerował skrypt. Nikt nie sprawdził jeszcze aplikacji prawdziwym telefonem na wydrukowanych kartkach.

## Jak testowano

- **Zdjęcia kartek:** własny generator (`app/test/stress.py`), niezależny od testów autora. 30 rodzajów zniekształceń, m.in. cień, odblask, poruszenie, szum, zagięcia, plamy, zakryte rogi, bazgroły po ramce i dwie kartki w kadrze. Do tego 23 rodzaje złych zaznaczeń.
- **Cichy błąd:** zły wynik przyjęty bez pytania nauczyciela. Liczą się też zły test, wersja, klucz i numer z dziennika.
- **Aplikacja:** klikanie w przeglądarce bez okna, w rozmiarze telefonu (`test_user.py`, 30 sprawdzeń), oraz testy autora (86 i 7 sprawdzeń).

## Wyniki

| | Przed poprawkami | Po poprawkach (nowe zdjęcia) |
|---|---|---|
| Zdjęcia | 6000 | 8000 |
| Odczytane bez pytania | 641 | 877 |
| Do decyzji nauczyciela | 3743 | 5192 |
| Dwie kartki w kadrze, odmowa zapisu | 0 | 199 |
| Dwie kartki, zauważona tylko jedna (odczytana dobrze) | 0 | 4 |
| Nieodczytane, nic nie zapisano | 1588 | 1728 |
| **Ciche błędy** | **28** | **0** |

Wszystkie 28 cichych błędów to przekreślona odpowiedź uznana za ważną. Zero na 8000 nie znaczy „nigdy”: w takich warunkach błąd może się zdarzyć do około 4 razy na 10 000 zdjęć (górna granica, 95%).

Pierwsza tura poprawek też dała 0 na 8000, ale celowany test przekreśleń znalazł kolejne błędy na nieostrych zdjęciach. Po drugiej turze: 0 cichych błędów na 4200 zdjęć i około 20 000 przekreślonych wierszy.

Zdjęcia były celowo bardzo trudne, więc odsetka pytań i nieodczytanych kartek nie należy przenosić na zwykłą klasę.

## Co poprawiono

1. **Przekreślone odpowiedzi:** czytnik wykrywa cienkie i rozmyte kreski, także przy numerze i punktach.
2. **Kod w ramce:** przy mocno zabazgranej ramce mógł przejść zły klucz (22 na 300 000 losowych uszkodzeń). Teraz 9 na 3 000 000. Kosztem jest nieco więcej odmów odczytu.
3. **Dwaj uczniowie z tym samym numerem:** aparat mógł uznać drugą kartkę za „już zapisaną” i ją pominąć. Teraz pyta.
4. **Dwie kartki w kadrze:** wcześniej się nie czytały. Teraz aplikacja prosi o zostawienie jednej.
5. **Ręczny wybór testu** nie zasłania już czytelnego kodu z ramki.
6. **Klucz inny niż znany dla tego testu:** aplikacja zatrzymuje zapis.
7. **Pełna pamięć:** pojawia się jasny komunikat „Wynik NIE został zapisany”, a skaner działa dalej.
8. **Znak obok kółka:** gdy pustych zadań jest najwyżej trzy, wycinki kartki widać od razu.
9. **Drobne:** przycisk latarki znika, gdy telefon jej nie ma. Jaśniejsze teksty przy powtórzonym numerze i przekreśleniach. Nowa wskazówka o jednobarwnym blacie.

## Znane ograniczenia

- Wyraźnie zamalowany **zły numer** z dziennika przejdzie, jeśli nikt inny na liście go nie ma.
- Znak **obok kółka** aplikacja zwykle pokazuje jako „brak odpowiedzi”. Nauczyciel musi spojrzeć na wycinek.
- Niedbale zamalowane kółko często wywołuje zbędne pytanie: w teście około 1 na 7 wierszy.
- Najgorzej czytają się: urwany lub zakryty róg, pogięty papier, poruszone zdjęcie i tło w kratkę.

## Czego NIE sprawdzono

- prawdziwego telefonu z Androidem (w dniu pierwszego raportu): aparatu, ostrości, latarki, dźwięku, wibracji i szybkości,
- prawdziwej drukarki, papieru i cięcia kartek,
- prawdziwego pisma i zamalowań uczniów,
- pracy z prawdziwą nauczycielką lub nauczycielem.

**Przed pierwszą oceną na serio:** wydrukować 10–20 kartek, wypełnić je różnymi długopisami i ołówkiem, zeskanować docelowym telefonem i porównać każdy wynik ręcznie.

Liczby szczegółowe: `assets/results.json`. Zadania na obrazkach są wymyślone, nie pochodzą z bazy.

## Po zmianie progów i dodaniu poprawek (25.12.2026)

| Test | Zdjęcia | Ciche błędy |
|---|---|---|
| Kampania, te same zdjęcia co wyżej | 8000 | 0 |
| Kampania, nowe zdjęcia | 6000 | 0 |
| Celowane przekreślenia | 4200 | 0 |

Po drodze kampania znalazła 3 ciche błędy: cień lub plama udawały duży X na jednym z kilku
zamalowanych kółek. Warunek poprawki zaostrzono i wszystkie testy powtórzono.

- Czytelnie zamalowany wiersz wymaga decyzji mniej więcej raz na 6 razy (w tych celowo trudnych zdjęciach).
- Poprawka dużym X przechodzi bez pytania mniej więcej w połowie przypadków.
- Na 7 zdjęciach prawdziwych wydruków przy rozmiarze 1800 px zostaje 0–3 miejsc na kartkę do sprawdzenia.
- Poprawiania pomyłek dużym X nie sprawdzono jeszcze na prawdziwym wydruku.

## Po dodaniu propozycji i przyjmowania jasnych zaznaczeń (25.12.2026)

- Kampania 8000 zdjęć i porównanie 6000 zdjęć trzema wersjami czytnika: 0 cichych błędów.
- Skreślenia długopisem (około 1200 zdjęć): 0 cichych błędów.
- **Znane ograniczenie, obecne od początku:** skreślenie ołówkiem na poruszonym zdjęciu może
  przejść niezauważone (5 zdjęć na około 1200). Ostre zdjęcie z aparatu ma to ograniczać,
  co nie jest jeszcze sprawdzone na telefonie.
- Propozycje w porównaniu (celowo trudne zdjęcia): 5384 z 5991 zgodne z zamiarem ucznia;
  596 wskazywało odpowiedź, którą uczeń skreślił lub wymazał. Dlatego trzeba je sprawdzić na wycinku.

## Dowolna liczba zadań (25.12.2026)
- Przejście przez aplikację: 91 sprawdzeń bez błędów.
- 224 symulowane zdjęcia, w tym nowe układy: 1 kartka nieodczytana (bazgroły na 3 bokach),
  0 błędnych odczytów. Test użytkownika: 30 bez błędów.
- Kod w ramce, po 2,8 mln celowo zniszczonych ramek: 3 błędnie przyjęte (przed zmianą 7).
- Po połączeniu z nowym czytnikiem kółek: te same testy, 448 zdjęć według układów, 0 błędnych
  odczytów; pytań o potwierdzenie na nowych układach nie jest więcej niż na starych.

## Komputer i telefon
`test/test_sync.py`: dwa i trzy urządzenia. 27 sprawdzeń bez błędów na lokalnej kopii serwera i na serwerze w Cloudflare, m.in.
praca bez internetu na obu, sprzeczne wyniki, kosz, łączenie linkiem z QR i odłączenie.
