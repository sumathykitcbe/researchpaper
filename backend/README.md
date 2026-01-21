# Research Paper Backend

Minimal Express backend for the Research Paper repository.

Setup:

1. Copy `.env.example` to `.env` and set `MONGO_URI` and `JWT_SECRET`.
2. Run `npm install` in the `backend` folder.
3. Run `npm run dev` to start in development.

APIs:
- `POST /api/auth/register` register
- `POST /api/auth/login` login
- `GET /api/auth/me` get current user
- `POST /api/papers/upload` upload PDF (form-data `paper`)
- `GET /api/papers/my` get my uploads
- `GET /api/papers/assigned` papers assigned to current reviewer
- `POST /api/papers/:id/assign` assign reviewer (admin)
- `POST /api/papers/:id/review` submit review (assigned reviewer)
