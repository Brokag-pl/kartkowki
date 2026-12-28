# Kartkówka 2.0

Aplikacja do układania, drukowania, skanowania i oceniania kartkówek.
Działa w przeglądarce. Wyniki zostają na urządzeniu użytkownika, chyba że połączy je z drugim (niżej).
Baza pytań jest dostępna po podaniu hasła.

Materiał: „Gramatyka” (B1/B2) oraz „Podręczniki”: Oxford matura podstawowa i rozszerzona,
każdy po 14 unitów (słownictwo, minidialogi, fragmenty zdań, transformacje i gramatyka do unitu).
Zadania zamknięte mają 3 albo 4 odpowiedzi; można też wybrać wielokrotny wybór (dokładnie dwie dobre, punkt za obie).

Zadania z własnych podręczników nauczyciela mogą przychodzić osobną zaszyfrowaną paczką z serwera
[server-books/](server-books/) (adres w `server-books/url.txt`, pusty plik ukrywa funkcję). Paczkę tworzy
`ATLAS_PASS=… python3 tools/books.py zadania.json`; pliku z zadaniami nie ma w repozytorium.

**Liczba zadań:** od 5 do 20 zamkniętych i do 5 otwartych (jedno otwarte zajmuje miejsce dwóch
zamkniętych).

**Odpowiedzi:** 3 albo 4 do wyboru. Po włączeniu „Wielokrotnego wyboru” w każdym zadaniu zamkniętym
dobre są dokładnie dwie, a punkt jest tylko za obie i żadnej złej. Gdy uczeń zamaluje inną liczbę
kółek niż dwa, aplikacja zapyta nauczyciela. Kartki wydrukowane wcześniej skanują się jak dotąd.

**Pomyłka na kartce:** skreśl zamalowane kółko dużym X, tak żeby wystawał poza nie,
i zamaluj właściwe. Gdy X nie jest wyraźny, aplikacja zapyta nauczyciela.

**Odczyt kółek:** oprócz pomiarów zaczernienia czytnik pyta małą sieć (`src/model.js`, uczoną na
symulowanych kartkach skryptami z `tools/model/`). Sieć działa w urządzeniu. Gdy nie ma pewności albo
widzi skreślenie, decyduje nauczyciel.

**Stan:** działa w testach symulowanych; przed pierwszą oceną sprawdź na wydruku.

## Sprawdzian (osobna aplikacja)
W folderze [sprawdzian/](sprawdzian/) jest druga, prostsza aplikacja do sprawdzania dowolnych testów z własnym
kluczem: zadania zamknięte A–D (do 40) i otwarte oceniane przez nauczyciela (do 10), własne punkty, grupy A i B,
karta odpowiedzi A4, odczyt ze zdjęcia, wyniki klasy i zapis do Excela. Treść testu uczeń dostaje osobno.
Po zmianie w `sprawdzian/src/`: `python3 sprawdzian/build.py` (czytnik rogów, rysowanie, style i czcionkę
bierze z Kartkówki), testy: `python3 sprawdzian/test/test_sprawdzian.py` i `test_marks.py`.
**Stan:** działa na symulowanych zdjęciach, na wydruku jeszcze nie sprawdzona.

## Wcześniejsze kartkówki
Każda wydrukowana albo zapisana jako PDF kartkówka zostaje na urządzeniu. „Wcześniejsze kartkówki”
na ekranie głównym: szukanie po dziale, dacie, godzinie i klasie, potem ponowny druk bez zmian.
Kartkówka nazywa się datą i numerem z danego dnia („25.12.2026, nr 2”). Jeśli kartki skanuje inne
urządzenie, wczytaj na nim kopię zapasową, inaczej pokaże tylko numer zapisany w ramce („Test nr 5”).

## Komputer i telefon
Ekran główny → „Komputer i telefon”. Jedno urządzenie pokazuje kod (i kod QR), drugie go skanuje
albo przepisuje. Potem kartkówki, wyniki, własne zadania, zestawy, progi ocen i ziarno same
pojawiają się na obu, gdy jest internet; bez internetu aplikacja działa jak dotąd i dosyła zmiany
później. Dane są szyfrowane na urządzeniu kluczem z kodu, więc serwer ich nie czyta. Kto ma kod,
widzi wszystko: „Odłącz wszystkie urządzenia” kasuje dane z serwera. Gdy dwa urządzenia zapiszą
różne wyniki tego samego ucznia, zostaje nowszy, a lista pokazuje oba do wyboru. Kartki odłożone
do sprawdzenia i ustawienia dźwięku oraz wielkości liter zostają na swoim urządzeniu.
Serwer: folder [server/](server/); jego adres trafia do `server/url.txt` przed budowaniem
(pusty plik ukrywa całą funkcję). Test: `test/test_sync.py`.

## Ziarno losowania
„Ustawienia” → „Ziarno losowania”: liczba lub słowo, które ustala kolejność losowania zadań
do kartkówek na tym urządzeniu. Przy pierwszym uruchomieniu wpisuje się samo (np. „Henryk VIII 48271”).
Puste pole oznacza zwykłe losowanie.

## Własne zadania z pomocą AI
Na ekranie importu przycisk „Zrób pytania z pomocą AI”: kopiuje gotowe polecenie dla darmowego AI,
nauczyciel dokłada do niego własne materiały i wkleja odpowiedź z powrotem do aplikacji. Wklejanie
przyjmuje wiersze rozdzielone znakiem „|” (także tabelkę), zdania wokół nich pomija. Zadania widać
w podglądzie przed dodaniem.

## Własne zadania z Excela
„Baza zadań i import z Excela” → „Dodaj wiele z Excela” → „Pobierz wzór pliku Excel”. Plik ma
arkusz z instrukcją, arkusz „Zadania” do wypełnienia (z listami wyboru działu, poddziału i poziomu),
przykłady i spis działów. Po wypełnieniu otwiera się go na tym samym ekranie. Aplikacja wczytuje
arkusz „Zadania”; pliki według starego wzoru też się wczytują. Ostatnia kolumna „Błędna 3” pozwala
użyć zadania na kartce z 4 odpowiedziami; dwie poprawne oddzielone średnikiem (przy wypełnionych
błędnych) dają zadanie wielokrotnego wyboru.
Własny zestaw usuwa się przyciskiem „Usuń” obok niego.

## Moje pliki
Każdy wczytany plik (albo wklejenie) jest osobną pozycją na początku listy działów, pod „Moje pliki”.
Przy imporcie nadaje się nazwę, wybiera, czy zadania mają być tylko tam, czy też w działach,
i opcjonalnie okładkę: stronę z pliku PDF (pierwsze 9 stron, pierwsza podpowiedziana) albo zdjęcie.
Zapisywany jest tylko mały obrazek; z PDF nie są czytane zadania. PDF otwiera biblioteka pdf.js
(Mozilla, licencja Apache 2.0, `src/vendor/`), dołączona do aplikacji i działająca bez internetu.
Nazwę i okładkę można zmienić, a plik usunąć w „Bazie zadań”; zapisane kartkówki się nie zmieniają.

## Listy wyników
Czysta kartka zapisuje się sama i aparat od razu czeka na następną. Kartka z wątpliwym
zaznaczeniem, ale pewnym numerem, czeka na koniec („Zakończ i sprawdź”); w wynikach i plikach
pojawia się dopiero po sprawdzeniu.

Każda lista zapisuje się na urządzeniu od razu po zapisaniu wyniku.
„Wyniki” → „Wszystkie listy do Excela” daje jeden plik `.xlsx`: spis list, arkusz na każdą listę
i arkusz „Usunięte listy”. „Usuń listę” przenosi ją do kosza, skąd można ją przywrócić.
Usunięta także z kosza znika z aplikacji, ale zostaje w pliku Excel i w kopii zapasowej.

## Pierwsze uruchomienie
1. Otwórz stronę w Chrome na telefonie i wpisz hasło do bazy.
2. Z menu Chrome wybierz „Dodaj do ekranu głównego”.
3. Wydrukuj kilka kartek, zeskanuj i porównaj wyniki ręcznie.

W aplikacji jest ekran „Pomoc – coś nie działa”.

- [Historia i iteracje projektu](docs/HISTORIA.md)
- [Raport z testów](docs/TESTY.md)
