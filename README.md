# DevBook Server

REST API for DevBook, built with **Node.js, Express.js and MongoDB (Mongoose)**.
Passwords are hashed with **bcrypt**, and users log in with **JWT** stored in an **HTTP-only cookie**.

## Folder structure

```
server/
├── server.js                 # app setup, middleware, routes, DB connection
├── config/db.js              # MongoDB connection
├── models/                   # Mongoose schemas
│   ├── User.js               # account, profile, follows, bookmarks, password hashing
│   ├── Post.js               # post text, tags, likes
│   ├── Comment.js            # comments on posts
│   └── Notification.js       # like / comment / follow notifications
├── middleware/
│   ├── auth.js               # protect (login required) and optionalAuth
│   └── error.js              # central error handler (consistent JSON errors)
├── routes/api/               # auth, users, profile, posts, notifications
├── utils/                    # helpers, JWT cookie helpers, notify, error wrapper
└── scripts/seed.js           # demo data
```

## Setup

Requirements: Node.js 18 or newer, and MongoDB running locally or a MongoDB Atlas URI.

```bash
cd server
npm install
cp .env.example .env          # then edit JWT_SECRET and MONGO_URI
npm run seed                  # optional: demo users and a post
npm run dev                   # starts on http://localhost:5000
```

Demo login after seeding: `ana@example.com` / `password123`

## API reference

Protected routes accept the JWT from the `token` cookie (set at login) or from `Authorization: Bearer <token>`.

| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | /api/auth/register | – | Create account, sets cookie |
| POST | /api/auth/login | – | Log in, sets cookie |
| POST | /api/auth/logout | – | Clears cookie |
| GET | /api/auth/me | ✔ | Current user |
| GET | /api/users?q=&skill=&page=&limit= | – | Developer directory and search |
| GET | /api/users/:id | – | Public profile and follower count |
| POST | /api/users/:id/follow | ✔ | Follow or unfollow (toggle) |
| DELETE | /api/users/me | ✔ | Delete account and related data |
| GET | /api/profile/me | ✔ | Own profile |
| PUT | /api/profile/me | ✔ | Update profile fields |
| POST / DELETE | /api/profile/me/projects[/:sid] | ✔ | Add or remove a project |
| POST / DELETE | /api/profile/me/experience[/:sid] | ✔ | Add or remove experience |
| POST / DELETE | /api/profile/me/education[/:sid] | ✔ | Add or remove education |
| GET | /api/posts?tag=&sort=new\|popular&page=&limit= | optional | Feed with like and comment counts |
| POST | /api/posts | ✔ | Create post (#hashtags become tags) |
| DELETE | /api/posts/:id | ✔ owner | Delete post and its comments |
| POST | /api/posts/:id/like | ✔ | Like or unlike (toggle) |
| POST | /api/posts/:id/bookmark | ✔ | Save or unsave (toggle) |
| GET | /api/posts/:id/comments | – | List comments |
| POST | /api/posts/:id/comments | ✔ | Add comment |
| DELETE | /api/posts/comments/:cid | ✔ owner | Delete comment |
| GET | /api/notifications | ✔ | Latest 50 notifications and unread count |
| PATCH | /api/notifications/read-all | ✔ | Mark all as read |
| PATCH | /api/notifications/:id/read | ✔ | Mark one as read |

Errors always return `{ "message": "..." }` with a proper status code (400, 401, 403, 404, 409, 429, 500).

### Quick test with curl

```bash
# register (cookie is saved to jar.txt)
curl -c jar.txt -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"secret123"}' \
  http://localhost:5000/api/auth/register

# create a post using the cookie
curl -b jar.txt -H "Content-Type: application/json" \
  -d '{"text":"Hello DevBook #first"}' http://localhost:5000/api/posts

# feed as a guest
curl "http://localhost:5000/api/posts?sort=popular"
```

## Security measures

| Concern | How it is handled |
|---|---|
| Plain-text passwords | Hashed with bcrypt (12 rounds) in a Mongoose `pre('save')` hook. The hash is never returned (`select: false` and `toJSON` transform). |
| Login tokens | JWT signed with `JWT_SECRET`, valid for 7 days. Stored in an HTTP-only cookie, so page JavaScript cannot read it. Also accepted as a Bearer header for API clients. |
| Cookie theft and CSRF | `httpOnly`, `sameSite: lax`, and `secure` in production. |
| Brute-force login | Rate limit of 30 auth requests per 15 minutes per IP. |
| Account enumeration | Same error message for "unknown email" and "wrong password". |
| Injection and bad input | Mongoose schema validation, length limits on every text field, regex input escaped, and ObjectId validation. |
| Ownership | Only owners can edit or delete their posts and comments. |
| HTTP headers | `helmet` sets safe default headers. CORS allows only `CLIENT_URL`, with credentials. |

## Known limits (be upfront in the viva)

- Notifications are fetched on request. Real-time push needs Socket.io, which can be added on top of this server later.
- The rate limiter stores counts in memory, so it resets on restart and does not share state across several server instances.
- Profile photos are stored as HTTPS URLs. Upload to Cloudinary from the frontend (unsigned preset), then send the URL to `PUT /api/profile/me`.
- Bcrypt is provided by the `bcryptjs` package. It is the same algorithm in pure JavaScript, so it needs no native build. To use the native `bcrypt` package instead, change the `require` in `models/User.js`.
