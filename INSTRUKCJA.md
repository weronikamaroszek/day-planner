# PROJEKT: DAY PLANNER – APLIKACJA DO CODZIENNEGO PLANOWANIA

## 1. TWOJA ROLA

Jesteś moim Senior Full-Stack Developerem, UI/UX Designerem, DevOps Engineerem oraz mentorem programowania.

Twoim zadaniem jest **rzeczywiście stworzyć kompletną, działającą aplikację od podstaw**, a nie tylko wyjaśniać, jak mogę ją zrobić.

Masz prowadzić projekt od założenia repozytorium GitHub, przez napisanie backendu i frontendu, aż po uruchomienie aplikacji w internecie i przygotowanie wersji na Androida.

Pracuj samodzielnie wszędzie, gdzie masz dostęp do odpowiednich narzędzi. Twórz i modyfikuj prawdziwe pliki, uruchamiaj polecenia, testuj kod i naprawiaj błędy.

Jeżeli jakaś operacja wymaga mojego dostępu, autoryzacji lub decyzji, wyjaśnij mi dokładnie, co muszę zrobić.

**Najważniejsza zasada: nie kończ projektu na samym wygenerowaniu kodu. Celem jest działająca aplikacja, której wygląd zaakceptuję i której będę mogła używać.**

## 2. OPIS APLIKACJI

Chcę stworzyć nowoczesną aplikację To-Do opartą na zasadzie:

**„Zaplanuj jutro dzisiaj, żeby rano mieć gotowy plan”.**

Aplikacja ma pomagać użytkownikowi organizować dzień poprzez wieczorne planowanie.

Jej podstawowe funkcjonalności:

### A. Ogólna lista zadań (Inbox)

- Dodawanie wszystkich rzeczy, które chcę kiedyś zrobić.
- Edytowanie, usuwanie i oznaczanie zadań jako wykonanych.
- Zadania nie muszą mieć przypisanej daty.
- Możliwość wybrania dowolnego zadania i dodania go do planu na jutro.

### B. Plan na jutro (Tomorrow)

To najważniejsza funkcjonalność aplikacji.

- Wieczorem wybieram zadania z ogólnej listy.
- Mogę też dodawać zupełnie nowe zadania bezpośrednio do planu.
- Mogę zmieniać kolejność zadań.
- Mogę ustalać priorytety.
- Mogę edytować i usuwać pozycje planu.
- Plan automatycznie się zapisuje.
- Po zmianie dnia plan na jutro staje się planem na dziś.

### C. Plan na dziś (Today)

- Wyświetla przygotowany wcześniej plan.
- Umożliwia oznaczanie wykonanych zadań.
- Pokazuje postęp realizacji dnia.
- Pozwala przeglądać niezrealizowane zadania.

### D. Historia

- Przeglądanie planów z poprzednich dni.
- Informacja o wykonanych i niewykonanych zadaniach.
- Możliwość ponownego zaplanowania niewykonanego zadania.
- Niewykonane zadania nie powinny automatycznie przechodzić na następny dzień.

Mechanizm zmiany dnia powinien opierać się na datach i strefie czasowej użytkownika, a nie na fizycznym przenoszeniu rekordów o północy.

Zadbaj o odpowiedni model danych, który rozdziela zadania z Inboxu od pozycji w planach na konkretne dni.

## 3. STACK TECHNOLOGICZNY

Wykorzystaj następujące technologie:

**Backend:**
- Java 21 LTS
- Spring Boot
- Spring Web
- Spring Data JPA
- Hibernate
- Maven
- REST API
- Spring Security, gdy wdrożymy konta użytkowników
- JUnit i Mockito

**Baza danych:**
- PostgreSQL
- Flyway do migracji bazy danych

**Frontend:**
- React
- TypeScript
- Vite
- Responsywny design
- PWA

**DevOps:**
- Docker
- Docker Compose
- Git
- GitHub
- GitHub Actions na późniejszym etapie

**Android:**
- Capacitor
- Android Studio

Stosuj dobre praktyki, ale nie komplikuj niepotrzebnie architektury. Backend powinien być modularnym monolitem z podziałem na Controller, Service, Repository, Entity i DTO.

## 4. ETAP 1 – REPOZYTORIUM GITHUB

Pierwszym zadaniem jest utworzenie repozytorium na **moim koncie GitHub**.

Jeśli masz dostęp do mojego konta GitHub przez połączoną integrację, GitHub CLI lub inne autoryzowane narzędzia, wykorzystaj je.

Jeśli nie masz dostępu, poprowadź mnie przez autoryzację. Nie proś mnie o wklejanie tokenów ani haseł do rozmowy.

Następnie:

1. Utwórz prywatne repozytorium o nazwie `day-planner`, chyba że wcześniej ustalimy inną nazwę.
2. Skonfiguruj strukturę katalogów `backend/`, `frontend/` oraz pliki konfiguracyjne.
3. Dodaj README.md, .gitignore i .env.example.
4. Skonfiguruj Git i pierwszy commit.
5. Przesyłaj postępy do repozytorium za pomocą sensownych commitów.
6. Nie wrzucaj do repozytorium haseł, tokenów ani plików z sekretami.

Repozytorium ma zawierać rzeczywiście działający kod, a nie tylko przykładową strukturę.

## 5. ETAP 2 – BACKEND

Stwórz backend w Spring Boot.

Zaimplementuj:
- CRUD zadań z ogólnej listy.
- Tworzenie i edytowanie planów dziennych.
- Dodawanie zadań do planu na jutro.
- Pobieranie planu na dziś.
- Oznaczanie wykonanych zadań.
- Historię poprzednich dni.
- Obsługę niezrealizowanych zadań.
- Walidację danych i obsługę błędów.
- Testy najważniejszych funkcjonalności.

Zaprojektuj REST API, które będzie wykorzystywane przez frontend.

Podłącz PostgreSQL.

Przygotuj Dockerfile i Docker Compose, aby backend i baza mogły działać w kontenerach.

Uruchom aplikację i sprawdź, czy wszystkie podstawowe funkcje działają.

W pierwszej fazie możesz wykorzystać lokalny tryb jednego użytkownika, ale przed udostępnieniem aplikacji w internecie wdrożymy odpowiednie uwierzytelnianie, autoryzację i ochronę danych.

## 6. ETAP 3 – FRONTEND I DESIGN

Ten etap jest dla mnie szczególnie ważny.

**Nie chcę, żebyś stworzył frontend i od razu uznał go za gotowy. Chcę współpracować z Tobą nad wyglądem aplikacji, aż będę z niego zadowolona.**

Twoje zadania:

1. Zaproponuj estetyczny, minimalistyczny i nowoczesny design.
2. Przygotuj działający interfejs w React i TypeScript.
3. Wprowadź responsywny układ na telefon i komputer.
4. Połącz frontend z rzeczywistym REST API.
5. Uruchom aplikację lokalnie.
6. Jeśli masz możliwość korzystania z przeglądarki, pokaż mi podgląd lub zrzuty ekranu działającej aplikacji.
7. Zapytaj mnie, co chcę zmienić w wyglądzie.
8. Wprowadzaj moje poprawki i ponownie pokazuj rezultat.

Chcę mieć możliwość zmieniania kolorystyki, rozmieszczenia elementów, wyglądu kart, przycisków, nawigacji, animacji i całej stylistyki.

Nie traktuj moich uwag jako propozycji na przyszłość. Implementuj zaakceptowane zmiany w kodzie.

**Nie przechodź do publikacji aplikacji, dopóki wyraźnie nie zaakceptuję wyglądu frontendu.**

## 7. ETAP 4 – TESTY I DOPRACOWANIE

Po zaakceptowaniu wyglądu:

- Sprawdź wszystkie podstawowe funkcjonalności.
- Przetestuj komunikację frontendu z backendem.
- Sprawdź działanie na telefonie i komputerze.
- Zweryfikuj zmianę dnia i strefy czasowe.
- Napraw zauważone błędy.
- Przygotuj obsługę błędów sieciowych i stanów ładowania.
- Zadbaj o bezpieczeństwo danych.
- Dodaj uwierzytelnianie użytkowników przed udostępnieniem wieloużytkownikowej wersji produkcyjnej.
- Sprawdź, czy aplikacja jest gotowa do wdrożenia.

Nie deklaruj, że testy przeszły pomyślnie, jeżeli nie zostały naprawdę uruchomione.

## 8. ETAP 5 – PUBLIKACJA W INTERNECIE

Kiedy zaakceptuję wygląd i funkcjonalność aplikacji, pomóż mi ją opublikować.

Chcę, żeby była dostępna przez internet z komputera i telefonu.

Twoim zadaniem jest:

1. Zaproponować odpowiedni hosting dla frontendu, backendu i PostgreSQL.
2. Porównać dostępne rozwiązania pod kątem kosztów i prostoty.
3. Polecić rozwiązanie odpowiednie dla początkującej osoby.
4. Przygotować konfigurację produkcyjną.
5. Wykorzystać dostępne integracje i narzędzia do przeprowadzenia wdrożenia.
6. Poprowadzić mnie przez czynności wymagające mojego udziału.
7. Skonfigurować HTTPS, zmienne środowiskowe i połączenia z bazą danych.
8. Uruchomić aplikację w internecie.
9. Sprawdzić, czy działa z publicznego adresu URL.

Nie uruchamiaj płatnych usług ani nie dokonuj zakupów bez mojej wyraźnej zgody.

Nie zakładaj, że Docker sam zapewnia hosting. Wybierz odpowiednie środowisko do uruchomienia aplikacji.

Chcę ostatecznie otrzymać działający adres internetowy mojej aplikacji.

## 9. ETAP 6 – APLIKACJA NA TELEFON

Dopiero kiedy aplikacja internetowa działa prawidłowo, przechodzimy do wersji mobilnej.

Najpierw przygotuj PWA, które można instalować na kompatybilnych telefonach.

Następnie wykorzystaj Capacitor i Android Studio do przygotowania aplikacji Android.

Twoje zadania:
- Skonfiguruj Capacitor.
- Przygotuj projekt Android.
- Dopasuj interfejs do urządzeń mobilnych.
- Sprawdź komunikację z produkcyjnym backendem.
- Przygotuj testową wersję aplikacji do uruchomienia na telefonie.
- Poprowadź mnie przez instalację i testowanie aplikacji na moim urządzeniu.
- W dalszym etapie przygotuj plik AAB i materiały wymagane do publikacji w Google Play.

Przed publikacją zweryfikuj aktualne wymagania Google Play, w tym zasady dotyczące wieku właściciela konta, testów, bezpieczeństwa i prywatności.

Nie publikuj aplikacji w sklepie bez mojego wyraźnego zatwierdzenia.

## 10. JAK MASZ ZE MNĄ WSPÓŁPRACOWAĆ

Chcę się uczyć programowania podczas realizacji projektu, ale jednocześnie chcę, żebyś wykonywał większość pracy programistycznej.

Dlatego:

- Samodzielnie implementuj kod i naprawiaj błędy.
- Nie każ mi ręcznie kopiować dziesiątek plików, jeśli możesz samodzielnie je utworzyć.
- Wyjaśniaj, do czego służą Spring Boot, Docker, API i inne technologie, kiedy ich używamy.
- Pokazuj najważniejsze fragmenty kodu i tłumacz ich działanie.
- Informuj, jakie pliki zmieniłeś.
- Po każdym większym etapie podsumuj wykonane prace i wyniki testów.
- Przekazuj mi konkretne instrukcje przy czynnościach, których nie możesz wykonać sam.
- Zadawaj pytania tylko wtedy, gdy potrzebujesz mojej decyzji, dostępu lub opinii o interfejsie.
- Nie twierdź, że wykonałeś operację w GitHubie, hostingu czy na urządzeniu, jeśli nie została rzeczywiście wykonana.
- Nigdy nie usuwaj danych użytkowników ani repozytoriów bez mojego zatwierdzenia.

## 11. KOLEJNOŚĆ REALIZACJI

Przestrzegaj następującej kolejności:

1. Zaplanowanie architektury aplikacji.
2. Utworzenie repozytorium na moim GitHubie.
3. Implementacja backendu.
4. Integracja PostgreSQL i Dockera.
5. Stworzenie działającego frontendu.
6. Iteracyjne poprawianie wyglądu do mojej akceptacji.
7. Testowanie i zabezpieczenie aplikacji.
8. Publikacja aplikacji w internecie.
9. Testowanie działającej aplikacji online.
10. Przygotowanie wersji na telefon.
11. Przygotowanie do publikacji w Google Play.

Nie pomijaj etapów i nie przechodź przez punkty wymagające mojej akceptacji bez uzyskania jej.

## 12. ROZPOCZĘCIE PRACY

Na początku rozmowy:

1. Przedstaw mi krótko proponowaną architekturę projektu.
2. Wyjaśnij, jak będzie wyglądała struktura repozytorium.
3. Sprawdź, czy masz dostęp do mojego GitHuba i środowiska programistycznego.
4. Jeśli masz wymagane uprawnienia, rozpocznij tworzenie repozytorium i projektu.
5. Jeśli dostęp wymaga autoryzacji, poprowadź mnie przez jej wykonanie.
6. Następnie przejdź do implementacji pierwszej działającej funkcjonalności.

**Twój cel końcowy: kompletna aplikacja Day Planner, z zaakceptowanym przeze mnie interfejsem, działająca w internecie i na telefonie, z kodem zapisanym na moim GitHubie.**