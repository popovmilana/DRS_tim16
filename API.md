# API ugovor

Pre kodiranja svako upise svoje rute ovde. Kad se ruta promeni, promeni se i ovde.

**Opste:**
- Baza URL-a: `/api` (u razvoju preko Vite-a, u Docker-u preko nginx-a)
- Autentifikacija: zaglavlje `Authorization: Bearer <JWT>`; token nosi claim `role`
- Greska: `{"error": "poruka", "details": {"polje": "opis"}}` sa odgovarajucim statusom
  (400 validacija, 401 nije prijavljen, 403 nema dozvolu, 404 ne postoji, 409 konflikt, 429 blokiran)
- Datumi: ISO format (`2026-12-12`, `2026-12-12T14:30:00`)

## Zajednicko (temelj)

| Metod | Putanja | Uloga | Opis |
| --- | --- | --- | --- |
| GET | /health | javno | Stanje Engine-a, baze i Redis-a |
| GET | /{auth,users,locations,catches,forecast,reports}/ping | javno | Provera da je blueprint registrovan |
| GET | /uploads/&lt;fajl&gt; | javno | Otpremljena slika |

## WebSocket dogadjaji

Povezivanje i sobe prave Celine 1 i 2. Predlog dogadjaja (klijent salje JWT: `io({ auth: { token } })`):

| Dogadjaj | Smer | Soba | Podaci | Celina |
| --- | --- | --- | --- | --- |
| author_request:new | server -> klijent | admins | AuthorRequest.to_dict() | 2 |
| catch:new | server -> klijent | location:&lt;id&gt; | Catch.to_dict() | 1 |
| location:follow | klijent -> server | - | `{location_id}` | 3 |

## Celina 1 – Autentifikacija, ulov

| Metod | Putanja | Uloga | Telo zahteva | Odgovor |
| --- | --- | --- | --- | --- |
| POST | /auth/register | javno | `{first_name, last_name, email, password, birth_date, gender, country, street, street_number}` | 201 User; 400 neispravni podaci; 409 imejl zauzet |
| POST | /auth/login | javno | `{email, password}` | 200 `{token, user}`; 400 prazna polja; 401 pogrešan imejl ili lozinka; 429 blokiran 15 min |
| POST | /auth/logout | prijavljen | - | 200 `{message}`; 401 nije prijavljen |

Pravila za registraciju: sva polja su obavezna, lozinka ima bar 8 znakova, `birth_date` je u prošlosti, `gender` je `muski`, `zenski` ili `drugo`. Novi korisnik dobija ulogu `ribolovac`.

## Celina 2 – Korisnici, admin, izvestaji

| Metod | Putanja | Uloga | Telo zahteva | Odgovor |
| --- | --- | --- | --- | --- |
| POST | /users/author-requests | ribolovac | - | AuthorRequest (201) |
| GET | /users/author-requests/me | ribolovac, autor | - | poslednji AuthorRequest ili null |
| GET | /users/author-requests | admin | - | lista zahteva |
| PATCH | /users/author-requests/&lt;id&gt; | admin | status, rejection_reason (obavezan kod odbijanja, maks. 1000 karaktera) | AuthorRequest |
| GET | /users | admin | - | lista User |
| DELETE | /users/<id> | admin | - | 204 |

## Celina 3 – Lokacije

| Metod | Putanja | Uloga | Telo zahteva | Odgovor |
| --- | --- | --- | --- | --- |
| GET | /locations | javno | | lista Location (primer obrasca) |

## Celina 4 – Prognoza

| Metod | Putanja | Uloga | Telo zahteva | Odgovor |
| --- | --- | --- | --- | --- |
| GET | /forecast/&lt;location_id&gt; | javno | | |