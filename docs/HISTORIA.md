# Historia projektu

Dopisywana po każdym etapie. Najnowsze na dole.

## 1. Pierwsza wersja
Kartkówka z czasowników nieregularnych: 12 zadań jednokrotnego wyboru, karty odpowiedzi
i odczyt ze zdjęcia.

## 2. Rozbudowa
Numer z dziennika zamiast imienia i nazwiska, zapis do PDF, własne zestawy, tytuł,
dwie wersje (A i B) na jednej kartce A4.

## 3. Nowy projekt interfejsu
Większy tekst i przyciski, przykład do każdego polecenia, skanowanie na żywo z dźwiękiem
i wibracją, sesje wyników, progi ocen, zadania półotwarte oceniane ręcznie co 0,5 pkt.

## 4. Baza pytań
Poziomy B1/B2, 65 podkategorii: 2784 pytania zamknięte i 145 półotwartych. Zdania własne,
z odesłaniami do ćwiczeń Thomsona i Martinet. Około 1300 wariantów sprawdzono tylko automatycznie.

## 5. Odporność odczytu
Próbki zabezpieczeń; wybrany kod w ramce wokół karty oraz ręczny wybór numeru i wersji.

## 6. Publikacja
GitHub Pages na Androida. Baza tylko zaszyfrowana. Nazwa „Kartkówka 2.0”,
ikona z płaczącym uczniem.

## 7. Działająca aplikacja
Zbudowana z pełną bazą. Testy autora na symulowanych zdjęciach: 399/400 kart odczytanych
dobrze, 1 nieodczytana, 0 błędnie; 2400 kart ze złymi zaznaczeniami bez cichych błędów.
Nie sprawdzono na prawdziwym telefonie ani wydruku.

## 8. Niezależne testy i poprawki
Osobny agent, nie autor kodu, sprawdził aplikację na symulowanych zdjęciach. Przed poprawkami
28 cichych błędów na 6000 (przekreślone odpowiedzi uznane za ważne). Po poprawkach 0 na 8000
nowych zdjęć (górna granica 95%: około 4 na 10 000). Poprawiono też kod w ramce, dwie kartki
w kadrze, powtórzony numer i komunikat o pełnej pamięci. Szczegóły: `docs/TESTY.md`.

## Do sprawdzenia
Prawdziwy telefon, drukarka, papier i pismo uczniów.

## 9. Publikacja i prezentacja
Aplikacja z zaszyfrowaną bazą trafiła do repozytorium. Odblokowanie hasłem i start bez
internetu sprawdzone lokalnie w przeglądarce. Powstały slajdy, GIF, kolaż i logo-mozaika.
Do zrobienia: włączyć Pages i przejść próbę na prawdziwym telefonie i wydruku.

## 10. Nowe logo
Spośród ośmiu propozycji wybrane: sam napis „kartkówka 2.0”, bez łzy. Zastąpiło ikonę z uczniem.

## 11. Krótsze komunikaty
Dymki znikają szybciej (2,5 s, z „Cofnij” 6 s) i zamykają się po dotknięciu.

## 12. Moduły maturalne
Do bazy doszły unity 1–14 dla poziomu podstawowego i rozszerzonego: 426 zadań zamkniętych
i 153 otwarte. Zdania napisane od nowa, układ unitów według Oxford Matura Trainer.
Automatyczne porównanie nie znalazło ciągu 7 słów wspólnego z książkami.

## 13. Pierwsze prawdziwe wydruki i poprawianie pomyłek
Na zdjęciach prawdziwych kartek aplikacja pytała zbyt często (nawet o około 18 miejsc na kartce).
Po zmianie progów zostają zwykle 0–3 miejsca: podwójne zaznaczenia, bardzo blade ślady i kreski
poza kółkiem. Pomyłkę można teraz poprawić: duży X na złym kółku i zamalowane właściwe.
Testy wyłapały, że cień i plama mogą udawać X, więc warunek zaostrzono. Skutek: w symulacji
tylko około połowy poprawek przechodzi bez pytania, o resztę aplikacja pyta.

## 14. Ostre zdjęcie, blade zaznaczenia i propozycje
Po złapaniu kartki w podglądzie aparat robi pełne zdjęcie (bez flesza) i odczytuje je razem
z podglądem; gdy oba pewnie mówią co innego, decyduje nauczyciel. Jasne i niedbałe, ale jedyne
w wierszu zamalowanie jest przyjmowane. W pozostałych wątpliwych miejscach aplikacja proponuje
odpowiedź, którą trzeba zatwierdzić. Na 7 prawdziwych kartkach: rano 51 miejsc do sprawdzenia,
potem 10, teraz 6. Pierwsze wersje nowej reguły przepuszczały skreślenia na poruszonych
zdjęciach, więc zaostrzano ją trzykrotnie. Ostrego zdjęcia nie sprawdzono na prawdziwym telefonie.

## 15. Kosz i wszystkie listy w Excelu
„Usuń listę” przenosi ją do kosza, z którego można ją przywrócić. Usunięcie z kosza chowa ją
w aplikacji, ale wyniki zostają w eksporcie, w arkuszu „Usunięte listy” (przyjęte: eksport zawiera
zawsze wszystko). Nowy przycisk zapisuje wszystkie listy do jednego pliku `.xlsx`; CSV i PDF
pojedynczej listy zostały. Listy zapisane wcześniej działają bez zmian. Wczytanie kopii może listę
przywrócić, ale nigdy nie przenosi do kosza istniejącej. Test: `test/test_trash.py`.

## 16. Szybsze skanowanie na żywo
Zgłoszenie z telefonu: zdjęcia robią się za wolno i wyglądają gorzej niż z aparatu. Pełne
zdjęcie z matrycy aplikacja robi teraz tylko wtedy, gdy podgląd ma coś do sprawdzenia; czysta
kartka zapisuje się od razu. Zdjęcie ma podany rozmiar (około 12 MP, wcześniej wybierał go sam
Chrome), czeka się na nie krócej, a drugie próbuje tylko po nieudanym pierwszym. Na ekranie
skanowania doszedł przycisk „Aparat telefonu” (zwykły aparat, pełna jakość), a „Ze zdjęcia”
nazywa się „Z galerii”. „Pomoc” pokazuje rozmiar i czas ostatniego zdjęcia. Koszt: ślad
widoczny tylko na ostrym zdjęciu nie zmieni już wyniku kartki, którą podgląd uznał za czystą.
Nie sprawdzono na prawdziwym telefonie.

## Wybrzuszone kartki i plamy poza kółkiem
Przy kartce wybrzuszonej w środku kółka w górnych wierszach potrafiły leżeć o 2–3 jednostki
od miejsca wyliczonego z ramki, a wynik zależał od rozmiaru zdjęcia. Czytnik szuka teraz
wszystkich wydrukowanych okręgów i dopasowuje do nich gładką poprawkę dla całej kartki.
Jedyne, pełne i czarne zamalowanie, które wystaje poza kółko, jest przyjmowane, o ile nic
nie wystaje w lewo (tam widać skreślenia i krzyżyki). Na 6000 symulowanych zdjęć: kartki bez
żadnego pytania 974 zamiast 654, cichych błędów 0. W celowanym teście 1 na około 2500 krótkich
skreśleń, ledwo wystające poza kółko z lewej, przeszło bez pytania (poprzednia wersja: 0).

## 17. Ziarno losowania
W ustawieniach jest pole „Ziarno losowania”. Przy tym samym ziarnie, numerze testu, wyborze
zadań i historii kartkówek aplikacja układa tę samą kartkówkę (te same zadania i kolejność
w wersjach A i B), a inne ziarno daje inną. Puste pole losuje jak dawniej. Klucz odpowiedzi
jest zakodowany na kartce, więc zmiana ziarna nie wpływa na ocenianie. Test: `test/test_seed.py`.

## 18. Dowolna liczba zadań
Zamiast pięciu gotowych układów nauczyciel ustawia sam liczbę zadań zamkniętych (5–20)
i otwartych (0–5) przyciskami −/+. Jedno otwarte zajmuje miejsce dwóch zamkniętych, więc przy
5 otwartych mieści się 10 zamkniętych. Kartki wydrukowane wcześniej czytają się jak dotąd; nowe
układy przeczyta tylko ta lub nowsza wersja aplikacji.

## 19. Mniej klikania przy sprawdzaniu
Zgłoszenie: za dużo zostaje dla nauczyciela. Na prawdziwych zdjęciach wątpliwych zadań było
mało; klikanie brało się z przebiegu. Teraz po zapisanej kartce aparat działa dalej (wynik
widać nad podglądem, stamtąd można go poprawić lub cofnąć), a kartka z pewnie odczytanymi
punktami za otwarte zapisuje się bez pytania. Wątpliwa kartka z pewnym numerem trafia na listę
do sprawdzenia na końcu. Od razu pokazuje się tylko wtedy, gdy trzeba mieć kartkę w ręku (numer,
brak punktów za otwarte, ręczny wybór testu) albo gdy numer się powtarza. Puste zadania nadal
wymagają potwierdzenia. Odłożone kartki zostają na urządzeniu i nie wchodzą do kopii zapasowej.
Nie sprawdzono na prawdziwym telefonie.

## 20. Nowa lista na ekranie skanowania
Zgłoszenie z telefonu: na ekranie „Gdzie zapisać wyniki?” nie dało się zaznaczyć „Nowa lista”,
gdy istniała ostatnio używana lista, bo ekran od razu zaznaczał ją z powrotem. Błąd był od
pierwszej wersji. Teraz wybór zostaje. Sprawdzone w `test/test_trash.py`.

## 21. Lepszy wzór Excela do importu
Zgłoszenie: poddział powinien stać obok działu, a plik potrzebuje instrukcji i miejsca na dane.
„Pobierz wzór” daje teraz cztery arkusze: „Instrukcja”, pusty „Zadania” (listy wyboru działu,
poddziału zależnego od działu i poziomu), „Przykłady” i „Działy”. Aplikacja wczytuje arkusz
„Zadania”, a gdy go nie ma, pierwszy. Pliki i wklejane komórki w starej kolejności kolumn
nadal działają. Sprawdzone w testach i przez zapis w LibreOffice; w prawdziwym Excelu jeszcze nie.

## 22. Wcześniejsze kartkówki
Zgłoszenie: nauczyciel ma łatwo powtórzyć dawną kartkówkę, nawet gdy nie pamięta numeru i nie ma
starej kartki. Na ekranie głównym jest teraz „Wcześniejsze kartkówki”: najnowsze na górze, szukanie
po dziale, dacie, godzinie i klasie (pole „Klasa” przy układaniu, można pominąć, nie drukuje się).
Numeru testu nie wpisuje się już ręcznie. Na kartce i w wynikach jest data i numer z danego dnia,
np. „25.12.2026, nr 2”; numer dla skanera siedzi w ramce i nadaje się sam. Plik PDF nazywa się
np. „2026-12-25 14-30 nr 2 Strona bierna.pdf”. Kartkówki zapisane wcześniej zostają przy „Test nr”
i drukują się jak dawniej; format ramki się nie zmienił. Ziarno losowania: skoro numeru nie wpisuje
się ręcznie, dwa urządzenia powtórzą tę samą kartkówkę tylko przy tej samej historii; pewniejsza jest
kopia zapasowa. Na innym urządzeniu niż to, na którym powstała kartkówka, wyniki pokazują „Test nr”
z ramki, a nie datę z kartki. Sprawdzone w `test/test_archive.py`; na telefonie i wydruku jeszcze nie.

## 23. Ziarno wpisuje się samo
Zgłoszenie: ludzie sami ziarna nie wpiszą. Przy pierwszym uruchomieniu aplikacja wpisuje imię króla
angielskiego i pięć cyfr. Własne ziarno sprzed aktualizacji zostaje, a skasowane przez nauczyciela
nie wraca. Sprawdzone w `test/test_seed.py`.

## 24. Komputer i telefon
Zgłoszenie: dane mają się same synchronizować między komputerem a telefonem po wpisaniu kodu.
Jest ekran „Komputer i telefon”: kod z 20 znaków albo kod QR, łączy się raz. Serwer (Cloudflare
Worker z bazą D1, darmowy plan) dostaje tylko paczki zaszyfrowane na urządzeniu. Zmiany z obu
urządzeń zrobione bez internetu scalają się po jednym wyniku; dwa różne wyniki tego samego ucznia
pokazują się do wyboru, a skasowanie nigdy nie wygrywa z poprawką. Sprawdzone w `test/test_sync.py`
na serwerze lokalnym i w Cloudflare; na prawdziwym telefonie jeszcze nie.

## 25. Podręczniki
Zgłoszenie: zamiast „Matura podst.” i „Matura rozsz.” ma być dział z nazwami podręczników.
Przy wyborze materiału są teraz dwa przyciski: „Gramatyka” i „Podręczniki”. W „Podręcznikach” są
guziki „Oxford matura podstawowa” i „Oxford matura rozszerzona”, a po wybraniu jej unity.
Kolejny podręcznik to nowy wpis w `BOOKS` (oraz jego unity w `UNITS` i `UG`); kody działów
kartkówek i druk się nie zmieniły. Skaner jest nietknięty. Sprawdzone w testach; na telefonie nie.

## 26. Cztery odpowiedzi i wielokrotny wybór
Zgłoszenie: opcja 4 odpowiedzi zamiast 3 oraz wielokrotny wybór; brakujące błędne odpowiedzi dopisać.
Wielokrotny wybór to zawsze dwie dobre odpowiedzi (ustalone tego samego dnia). Każde zadanie zamknięte
dostało trzecią błędną odpowiedź, doszło 195 zadań z dwiema dobrymi (po 3 na poddział gramatyczny).
Nowe kartki mają nowy format kodu w ramce: klucz nie mieści się w jednym słowie, więc górny i dolny
bok niosą jedną połowę, a boczne drugą. Potrzebny jest czytelny jeden bok z każdej pary. Kartki
z 3 odpowiedziami i jednym wyborem mają kod jak dawniej. Sprawdzone tylko na symulowanych zdjęciach
(`test/test_four.py`, `test/test_four_ui.py`, `test/test_code.js 300000 src/reader.js new`).

## 27. Zadania z podręczników jako osobna paczka
Zgłoszenie: nauczycielka chce kartkówek z zadań ze swoich podręczników. Nie są częścią aplikacji ani
repozytorium: trafiają do osobnej zaszyfrowanej paczki, którą wydaje mały serwer (`server-books/`)
tylko temu, kto zna hasło do bazy. Aplikacja pobiera ją raz i dalej działa bez internetu.
`tools/books.py` szyfruje paczkę z pliku spoza repozytorium, `src/books.js` ją pobiera. Zadania
widać w „Podręcznikach”. Serwer stoi na Cloudflare. Sprawdzone w testach w przeglądarce
z lokalnym serwerem; na telefonie nie.

## 28. Publikacja: cztery odpowiedzi i materiały od mamy
Zgłoszenie: „implementuj” po obejrzeniu próbki. Opublikowane razem: 3 albo 4 odpowiedzi i wielokrotny
wybór, zadania maturalne z podręczników, próbka „Człowiek” (75 własnych zadań) i test 600 zdań po
poprawkach (błędne klucze i zdania z dwiema dobrymi odpowiedziami; 9 niepewnych pominięto). Próbka
i test są w tej samej zaszyfrowanej paczce co podręczniki. Nowe nagłówki: „niepasujące słowo” oraz
zdania z jednym wspólnym słowem. Na telefonie i wydruku jeszcze niesprawdzone.

## 29. Usuwanie własnych zestawów
Zgłoszenie: nie widać, jak usunąć własny zestaw pytań (przycisk był schowany na dole ekranu zestawu).
Przy każdym zestawie w kroku 1 jest teraz „Usuń” z pytaniem i „Cofnij”. Zadania wczytane razem
z Excela mają w „Bazie zadań” swoją listę i przycisk „Usuń te zadania” (da się je przywrócić
przez „Pokaż: usunięte”). Zapisane i wydrukowane kartkówki się nie zmieniają. Sprawdzone w testach;
na telefonie nie.

## 30. Model oceniający kółka (przygotowany, nieopublikowany)
Zgłoszenie: po przysłaniu zdjęć wypełnionych kartek: spróbować wytrenować model do ich rozpoznawania.
Dodana mała sieć (`src/model.js`, ok. 54 tys. liczb), która ocenia pojedyncze kółko: puste,
zamalowane, skreślone, częściowe. Działa w telefonie, bez internetu. Uczona tylko na symulowanych
kartkach (`tools/model/`); rodzaje znaków w symulacji dobrano po obejrzeniu prawdziwych zdjęć.
Czytnik przyjmuje jej zdanie ostrożnie: przyjmuje sam wątpliwy rząd tylko przy jednym wyraźnie
zamalowanym kółku i reszcie pustej, a skreślenia zawsze zostawia nauczycielowi. Może też podważyć
pewny odczyt. Przy 4 odpowiedziach i wielokrotnym wyborze nie działa. Na 12 prawdziwych kartkach
pytań o zadania zamknięte jest 31 zamiast 41, o otwarte 12 zamiast 33, bez cichych błędów.
W symulacji (1500 kart): pytań 6969 zamiast 7999, cichych błędów 3 zamiast 12.
Na telefonie nie sprawdzone.

## 31. „Moje pliki” z miniaturkami
Zgłoszenie: zadania z własnych plików mają być widoczne osobno, na początku wyboru działów, żeby
szybko zrobić z nich kartkówkę; każdy plik z miniaturką, najlepiej okładką z PDF.
Lista działów zaczyna się od rozwijanej pozycji „Moje pliki”. Przy imporcie: nazwa, pytanie, czy
dodać zadania też do działów (domyślnie nie), okładka z pliku PDF albo ze zdjęcia, inaczej kolorowy
kafelek z nazwą. Zaznaczenie pliku odznacza wybrane z góry działy, poziom B1/B2 nie odcina zadań
z pliku, a gdy jest ich za mało, aplikacja proponuje mniejszą kartkówkę. Pliki wczytane wcześniej
też są na liście. Synchronizacja i kopia zapasowa obejmują pliki i okładki (oba urządzenia muszą
mieć nową wersję). Sprawdzone w testach (`test/test_files.py`); na telefonie nie.

## 32. Pytania z pomocą AI (27.12.2026)
Na ekranie importu dodana instrukcja dla nauczyciela: polecenie do skopiowania dla darmowego AI i
wklejenie jego odpowiedzi. Główna droga to tekst, nie plik Excel, bo darmowe AI nie zawsze oddaje
plik. Import czyta też wiersze z „|” i pomija zdanie wstępu. Sprawdzone tylko na przykładowych
odpowiedziach pisanych ręcznie, nie z prawdziwym AI (`test/test_ai.py`).

## 28.12.2026: osobna aplikacja „Sprawdzian”
Sprawdzanie testów z własnym kluczem (folder `sprawdzian/`), niezależna od bazy zadań: wybór rodzaju i punktów
dla każdego zadania (także dla zakresu), karta A4 z kratkami A–D i kółkami punktów, odczyt ze zdjęcia z pytaniem
przy wątpliwych miejscach, wyniki klasami, zapis do Excela. Na symulowanych zdjęciach: 60 kart, 1410 pól,
0 cichych błędów, 36 pytań; skreślenia, dwa pola, ptaszki i kropki zawsze idą do nauczyciela.
Do sprawdzenia na prawdziwych wydrukach.
