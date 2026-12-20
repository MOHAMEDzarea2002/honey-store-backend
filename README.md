# Honey Store API

REST API for the Honey Store e-commerce app. Node.js + Express + Firebase Firestore.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/products` | List products (filters: category, minPrice, maxPrice, sort) |
| GET | `/api/category` | List categories |
| POST | `/api/orders` | Create an order |
| GET | `/api/orders` | List orders (auth) |
| GET | `/api/dashboard` | Dashboard statistics (auth) |

## Local development

Node.js 22 (the Vercel runtime is pinned to 22.x).

```bash
npm install
npm run dev
```

Set these environment variables:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`

## Deployment

Deployed on Vercel as a serverless function (`api/index.js`).
