# URL Shortener: API Design

Two endpoints cover every requirement.

| Operation | Endpoint |
|---|---|
| Create a short URL | `POST /urls` |
| Follow a short URL | `GET /{short_code}` |

## Create a short URL

```text
POST /urls
{
  "long_url": "https://www.example.com/articles/some-long-title",
  "custom_alias": "my-event",
  "expires_at": "2027-06-01T00:00:00Z"
}
```

`custom_alias` and `expires_at` are optional.

| Case | Status |
|---|---|
| Created | `201` with `{ "short_url": "https://short.ly/my-event" }` |
| The long URL, alias, or date isn't valid | `400` |
| The alias is already taken | `409` |

An alias can't be a word the service uses in its own paths, such as `urls`.

## Follow a short URL

```text
GET /my-event
```

| Case | Status |
|---|---|
| Found and active | `302` with the long URL in the `Location` header |
| Unknown code | `404` |
| Expired | `410` |

## Why 302 and not 301?

| | `301` Permanent | `302` Temporary |
|---|---|---|
| Browser behavior | Usually remembers the redirect and skips our server next time | Asks our server every time by default |
| Good for | Less traffic | Control over every click |
| Problem | A cached link keeps working after it expires | We handle every click |

We use **302**, because links can expire and must stop working when they do. It also leaves room for click analytics later.
