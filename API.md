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
| POST | /uploads | prijavljen | Slika (multipart, polje `file`, JPG/PNG/WEBP, do 5 MB); 201 `{url}`, 400 neispravna slika, 413 prevelik fajl |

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
| POST | /auth/login | javno | `{email, password}` | 200 `{token, user}`; 400 prazna polja; 401 pogrešan imejl ili lozinka; 429 blokiran 2 min |
| POST | /auth/logout | prijavljen | - | 200 `{message}`; 401 nije prijavljen |
| GET | /catches/mine | prijavljen | - | moji ulovi, najnoviji prvi |
| GET | /catches/location/&lt;id&gt; | javno | - | `{catches, record}`; 404 lokacija ne postoji |
| POST | /catches | prijavljen | `{location_id, species, weight_kg, length_cm, caught_on, image_url?}` | 201 Catch; 400; 404 |
| PUT | /catches/&lt;id&gt; | prijavljen, vlasnik | isto kao POST | Catch; 400; 403; 404 |
| DELETE | /catches/&lt;id&gt; | prijavljen, vlasnik | - | 204; 403; 404 |

Pravila za registraciju: sva polja su obavezna, lozinka ima bar 8 znakova, `birth_date` je u prošlosti, `gender` je `muski`, `zenski` ili `drugo`. Novi korisnik dobija ulogu `ribolovac`.

## Celina 2 – Korisnici, admin, izvestaji

| Metod | Putanja | Uloga | Telo zahteva | Odgovor |
| --- | --- | --- | --- | --- |
| POST | /users/author-requests | ribolovac | - | AuthorRequest (201) |
| GET | /users/author-requests/me | ribolovac, autor | - | poslednji AuthorRequest ili null |
| GET | /users/author-requests | admin | - | lista zahteva |
| GET | /users/authors/&lt;id&gt; | javno (prijavljen vidi i svoje omiljene) | - | AuthorProfile; 404 ako autor ne postoji |
| PATCH | /users/author-requests/&lt;id&gt; | admin | status, rejection_reason (obavezan kod odbijanja, maks. 1000 karaktera) | AuthorRequest |
| GET | /users/authors/top | javno | - | lista do 5 najbolje ocenjenih autora |
| GET | /users | admin | - | lista User |
| GET | /reports/pdf | admin | - | 200 PDF izvestaj; 401 nije prijavljen; 403 nema dozvolu |
| DELETE | /users/<id> | admin | - | 204 |

**AuthorProfile:** `{id, first_name, last_name, profile_image_url, joined_at, location_count, average_rating, rating_count, largest_catch, locations}`

`locations` je lista LocationSummary. Prosečna ocena računa se iz svih ocena autorovih lokacija. Najveći ulov je najteža riba zabeležena na njegovim objavljenim lokacijama. Ako nema ocena ili ulova, odgovarajuća vrednost je null.
**TopAuthor:** `{id, first_name, last_name, profile_image_url, location_count, average_rating, rating_count}`

Rangiranje: opadajuće po prosečnoj oceni svih ocena autorovih lokacija, zatim po broju ocena i rastuće po ID-u. Autori bez ocena se izostavljaju. Rezultat se kešira u Redis-u 5 minuta.

## Celina 3 – Lokacije

| Metod | Putanja | Uloga | Telo zahteva | Odgovor |
| --- | --- | --- | --- | --- |
| GET | /locations | javno (prijavljen vidi i svoje omiljene) | | lista LocationSummary, najnovije prve: Location + `author {id, first_name, last_name}`, `rating {average, count}`, `is_favorite` |
| GET | /locations/&lt;id&gt; | javno (prijavljen vidi i svoje) | | LocationDetails: Location + `author {id, first_name, last_name}`, `rating {average, count, mine}`, `favorites_count`, `is_favorite` |
| POST | /locations | autor | LocationInput | 201, LocationDetails |
| PUT | /locations/&lt;id&gt; | autor, samo vlasnik | LocationInput (cela lokacija) | LocationDetails |
| DELETE | /locations/&lt;id&gt; | autor, samo vlasnik | | 204 (brisu se i ocene, omiljeni, komentari, ulovi) |
| PUT | /locations/&lt;id&gt;/rating | prijavljen, nije autor lokacije | `{value: 1-5}` | `{average, count, mine}`; ponovna ocena menja staru |
| POST | /locations/&lt;id&gt;/favorite | prijavljen | | `{is_favorite, favorites_count}` |
| DELETE | /locations/&lt;id&gt;/favorite | prijavljen | | `{is_favorite, favorites_count}` |
| GET | /locations/&lt;id&gt;/comments | javno | | lista Comment, najnoviji prvi |
| POST | /locations/&lt;id&gt;/comments | prijavljen | `{title, text, image_url?}` | 201, Comment |

**LocationInput:** `name`* (do 128), `latitude`* (-90..90), `longitude`* (-180..180), `water_type`* (reka, jezero, kanal, more, sljuncara...),
`target_fish`* (lista, bar jedna), `difficulty`* (pocetnik, srednji, napredni), `season`, `time_of_day`, `trip_duration`,
`recommended_anglers` (1-100), `equipment`, `technique`, `image_url`,
`tags {night_fishing, is_free, kid_friendly, permit_required}`. `*` = obavezno.

**Comment:** `{id, location_id, title, text, image_url, created_at, user {id, first_name, last_name}}`

Greske: 400 validacija (`details` po poljima), 401 nije prijavljen, 403 nije autor / tudja lokacija / ocena sopstvene, 404 lokacija ne postoji.

## Celina 4 – Prognoza, profil i slike

| Metod | Putanja | Uloga | Telo zahteva | Odgovor |
| --- | --- | --- | --- | --- |
| GET | /forecast/&lt;location_id&gt; | javno | | |
| GET | /profile | prijavljen | | UserProfile (User.to_dict()) |
| PATCH | /profile | prijavljen | bilo koja od: `first_name, last_name, email, birth_date, gender, country, street, street_number, profile_image_url` | UserProfile; 400 neispravni podaci; 409 imejl zauzet |
| PUT | /profile/password | prijavljen | `{current_password, new_password}` | 200 `{message}`; 400 pogrešna trenutna ili prekratka nova lozinka |

**Slike (Celina 4):** klijent prvo pošalje sliku na `POST /uploads` i dobije `{"url": "/api/uploads/<ime>"}`.
Taj `url` se šalje u `image_url` (lokacija, ulov, komentar) ili `profile_image_url` (profil). Na frontendu to radi komponenta `ImageUpload`.

