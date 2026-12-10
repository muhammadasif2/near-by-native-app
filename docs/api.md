# API

Base path `/api/v1`. Responses are `{ "success": true, "data", "meta?" }` or
`{ "success": false, "error": { "code", "message", "details?" } }`.

Authentication uses httpOnly cookies set by the auth routes. Requests that change data are refused
when their `Origin` differs from the site's host. Input rules are in `src/server/schemas.js`.

## Public

| Method and path | Parameters |
|---|---|
| GET `/health` | |
| GET `/categories` | |
| GET `/config` | |
| GET `/places/nearby` | `lat`, `lng`, `category`, `radius` (100–50000 m), `sort` (distance, rating, popularity), `minRating`, `openNow`, `maxPrice`, `page`, `pageSize` |
| GET `/places/details` | `ref` (`local:<uuid>` or `osm:<type>/<id>`), `lat`, `lng` |
| GET `/search` | `q`, `lat`, `lng`, plus the nearby filters |
| GET `/search/suggest` | `q`, `lat`, `lng` |
| GET `/locations/geocode` | `q` |
| GET `/directions` | `fromLat`, `fromLng`, `toLat`, `toLng`, `mode` (driving, walking, cycling) |
| GET `/reviews` | `ref`, `page`, `pageSize` |

## Accounts

| Method and path | Body |
|---|---|
| POST `/auth/register` | `email`, `password` (10+), `displayName` |
| POST `/auth/login` | `email`, `password` |
| POST `/auth/refresh`, `/auth/logout` | |
| POST `/auth/forgot-password` | `email` |
| POST `/auth/reset-password` | `email`, `code`, `password` |
| POST `/auth/verify-email` | `code` |
| POST `/auth/resend-verification` | |
| POST `/auth/change-password` | `currentPassword`, `newPassword` |
| GET, PATCH, DELETE `/users/me` | PATCH: `displayName`, `phone`, `avatarUrl`; DELETE: `password` |
| GET, DELETE `/users/me/search-history` | |
| GET, POST `/notifications` | POST marks all read |
| GET, POST, DELETE `/favorites` | `ref` |
| POST `/reviews` | `ref`, `rating`, `comment` |
| PATCH, DELETE `/reviews/:id` | `rating`, `comment` |
| POST `/reviews/:id/report` | `reason`, `note` |

## Admin

| Path under `/admin` | Roles |
|---|---|
| `stats`, `reviews`, `reviews/:id`, `reports`, `reports/:id` | Moderator, Admin, Super Admin |
| `users`, `users/:id`, `categories`, `categories/:id`, `businesses`, `businesses/:id`, `analytics`, `notifications`, `uploads`, GET `config` | Admin, Super Admin |
| PUT `config`, role changes and staff accounts | Super Admin |
