# Platforma za razmenu ribolovnih lokacija i ulova

DRS 2026/2027. Komponente: **Client** (React + TypeScript + Material UI), **Engine** (Flask), **Database** (MySQL), **Redis**.

## Arhitektura

Engine je podeljen na slojeve (Clean Architecture):

```
backend/app/
├── domain/          pravila u cistom Python-u (enum-i, validacija, greske) – bez Flask-a i baze
├── application/     servisi po celinama: logika, poziva repozitorijume, baca greske iz domain-a
├── infrastructure/  baza (modeli, repozitorijumi), Redis, procesi; imejl i WebSocket dodaju celine
├── api/             Flask rute: procitaju zahtev, pozovu servis, vrate JSON
└── cli/             flask komande (seed)
```

**Pravilo zavisnosti:** `api → application → domain`, a `application → infrastructure`.
Ruta nikad ne pise SQL upit, servis nikad ne vraca HTTP status, domain ne uvozi nista od toga.
Primer celog toka: `GET /api/locations` (api/locations → application/locations → LocationRepository).

Client:

```
frontend/src/
├── app/             App, router, tema
├── shared/          api klijent, tipovi, auth, zajednicke komponente
└── features/        po folder za svaku celinu
```

## Prvo pokretanje (razvoj)

Potrebno: Python 3.9 + `pipenv==2025.0.4`, Node 24, Docker Desktop.

```bash
copy .env.example .env
docker compose up -d db redis mailpit

cd backend
copy .env.example .env
pipenv install --dev
pipenv run flask --app wsgi db upgrade
pipenv run flask --app wsgi seed
pipenv run python run.py

cd frontend          # novi terminal
npm install
npm run dev
```

| Adresa | Sta je |
| --- | --- |
| http://localhost:5173 | Client (razvoj) |
| http://localhost:5000/api/health | Engine |
| http://localhost:8025 | Mailpit (poslati imejlovi) |

Test nalozi, lozinka `Test123!`: `admin@ribolov.rs`, `autor@ribolov.rs`, `ribolovac@ribolov.rs`.

Temelj ne sadrzi funkcionalnosti pojedinacnih celina (prijava, imejl, WebSocket, validacija lokacija), njih pravi svaka celina.

## Zajednicki alati (ne pravi svoje)

| Treba ti | Koristi |
| --- | --- |
| Greska ka klijentu | `raise ValidationError("Poruka", {"polje": "opis"})` iz `app.domain.errors` |
| Validacija | funkcije iz `app.domain.validators` |
| Zastita rute | `@role_required(Role.AUTOR)`, `current_user_id()` iz `app.api.security` |
| Upit u bazu | repozitorijum u `infrastructure/db/repositories` (nasledi `BaseRepository`) |
| Redis | `get_redis()` i imena kljuceva iz `KEYS` u `infrastructure/cache/redis_client.py` |
| Zaseban proces | `submit(funkcija, ...)` iz `infrastructure/workers/pool.py` |
| Frontend poziv | `api.get<Tip>('/putanja')`, `errorMessage(err)` iz `shared/api/client` |
| Uloga na frontu | `const { user, hasRole } = useAuth()` |

## Baza

Model menja samo vlasnik celine, uvek kroz migraciju, i commit-uje je zajedno sa modelom:

```bash
pipenv run flask --app wsgi db migrate -m "kratak opis"
pipenv run flask --app wsgi db upgrade
```

## Git

- `main` uvek radi; rad na granama `feature/<celina>-<opis>`, spajanje preko pull request-a.
- CI (GitHub Actions) mora biti zelen pre spajanja.
- `.env` nikad u git, samo `.env.example`.
- Pre kodiranja upisi svoje rute u `API.md`.


## Docker

Sve na jednom racunaru: `docker compose up -d --build`, pa http://localhost:8080.
Test podaci: `docker compose exec engine flask --app wsgi seed`.


Vise racunara (A = podaci, B = aplikacija):

```bash
# Racunar A, u .env: DATA_BIND_IP=<IP racunara A>
docker compose -f compose.data.yaml up -d

# Racunar B, u .env: DATA_HOST=<IP racunara A>, CLIENT_URL=http://<IP racunara B>:8080
docker compose -f compose.app.yaml up -d --build
```

Na racunaru A dozvoli portove 3306 i 6379 u firewall-u.

## Procesi i baza (kao na vežbama)

- **Procesi (vežba 2):** pozadinski poslovi (imejl, PDF, ocena povoljnosti) idu kroz `multiprocessing.Pool` u `backend/app/infrastructure/workers/pool.py`. Umesto `pool.map` koristi se `pool.apply_async`, metoda iste klase, da slanje imejla ne blokira HTTP zahtev. Rezultat (npr. ocena) se čeka sa `.get(timeout=10)`. Kontekst je `spawn`, da procesi rade isto na Windows-u i u Docker-u.
- **Baza (vežba 3):** MySQL preko Flask-SQLAlchemy i drajvera `mysql-connector-python`; adresa je `mysql+mysqlconnector://...` u `DATABASE_URL`.

## Slanje imejlova (SMTP)

Za lokalno testiranje koristi se Mailpit,
dostupan na http://localhost:8025.

Za slanje pravih imejlova preko Gmail-a potrebno je
uključiti verifikaciju u dva koraka i generisati App password.

U lokalnom fajlu `backend/.env` podesiti:

```ini
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=projekat@gmail.com
SMTP_PASSWORD=APP_PASSWORD
SMTP_USE_TLS=true
SMTP_FROM=projekat@gmail.com
```

Primer adrese treba zameniti stvarnom Gmail adresom,
a APP_PASSWORD generisanom lozinkom za aplikaciju.

Za pokretanje aplikacije kroz Docker iste promenljive
podesiti u `.env` fajlu u korenu projekta i ponovo
kreirati Engine kontejner.

SMTP podaci se ne smeju commitovati na GitHub.
Slanje imejlova izvršava se u zasebnom procesu
preko multiprocessing.Pool, tako da ne blokira HTTP zahtev.

## MySQL testovi (Celina 2)

Testovi iz `tests/test_users.py` koriste posebnu MySQL bazu,
nezavisnu od glavne baze aplikacije.

U MySQL-u napraviti testnu bazu i korisnika:

```sql
CREATE DATABASE IF NOT EXISTS drskt1users CHARACTER SET utf8mb4;
CREATE USER IF NOT EXISTS 'drs_test'@'%' IDENTIFIED BY 'drs_test_local';
GRANT ALL PRIVILEGES ON drskt1users.* TO 'drs_test'@'%';
```

U `backend/.env` dodati:

```ini
TEST_USERS_DATABASE_URL=mysql+mysqlconnector://drs_test:drs_test_local@127.0.0.1:3306/drskt1users
```

Pokretanje testova iz backend foldera:

```bash
pipenv run pytest -q
```

Testovi kreiraju i brišu tabele isključivo u posebnoj testnoj bazi.
Glavna baza drs ne koristi se za ove testove.
GitHub Actions pokreće poseban MySQL servis za testiranje.

## Brisanje korisnika i autora (Celina 2)

Administrator može trajno obrisati korisnički nalog,
ali ne može obrisati administratorski nalog.

Brisanjem korisnika brišu se:

- njegovi podaci i zahtevi za ulogu autora;
- zapisi iz njegovog dnevnika ulova;
- ocene i komentari koje je ostavio;
- njegove omiljene lokacije i zapisi o praćenju lokacija.

Ako je obrisani korisnik autor, brišu se i sve njegove
ribolovne lokacije, zajedno sa svim povezanim ocenama,
komentarima, omiljenim lokacijama, praćenjima i ulovima,
uključujući podatke drugih korisnika vezane za te lokacije.

Brisanje se izvršava kaskadno kroz SQLAlchemy relacije
i MySQL strane ključeve sa ON DELETE CASCADE.

JWT token obrisanog korisnika više nije prihvaćen
na zaštićenim HTTP rutama (status 401).

Brisanje zapisa iz baze ne podrazumeva automatsko
brisanje otpremljenih fajlova sa diska.