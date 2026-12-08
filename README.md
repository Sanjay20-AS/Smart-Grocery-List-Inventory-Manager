# Smart Grocery List & Inventory Manager (PantryPal)

A full-stack household grocery list, pantry inventory, recipe planning, and smart restocking application built with **Next.js**, **NestJS**, **Prisma**, **PostgreSQL**, **Redis + BullMQ**, and **FastAPI**.

---

## 1. Project Objectives

- Centralize household grocery lists, pantry inventory lots, and recipes in one shared workspace.
- Track inventory quantities and expiration dates per lot while preventing negative remaining stock.
- Surface actionable smart suggestions for low-stock items, expiring-soon lots, and expired inventory.
- Convert recipe ingredients into grocery list entries by subtracting available pantry stock.
- Provide a responsive, installable Progressive Web App (PWA) with static shell caching.

---

## 2. Features Implemented

- **Authentication & Household Isolation**: JWT-based registration and login with `bcrypt` password hashing, automatic default household creation, member invitations (owner-only), and strict household-level authorization on all inventory, list, recipe, and price endpoints.
- **Pantry Inventory & Lots**: Item catalog management, individual `InventoryLot` tracking with purchase/expiry dates, and stock consumption with validation against negative remaining quantities.
- **Grocery Lists**: Multiple lists per household, manual and recipe-generated entries, quantity/unit display, and check/uncheck toggling.
- **Smart Suggestions**: Automatic detection of low-stock items (`stock < minQty`), items expiring within 3 days, and expired lots with remaining stock.
- **Recipes**: Recipe creation with markdown steps and structured ingredients, plus one-click missing-ingredient calculation and addition to a grocery list.
- **Price Tracking**: `PriceHistory` storage (populated via receipt import) and retrieval of recent price records per item.
- **Receipt & Barcode Ingestion (Demo Stub)**: NestJS proxy endpoints forwarding to a Python FastAPI service for receipt upload validation and barcode lookup.
- **Background Jobs**: BullMQ + Redis daily digest job scheduling (`0 7 * * *`) for low-stock and expiry alerts.
- **PWA Support**: Web app manifest (`manifest.webmanifest`) and service worker (`sw.js`) for static shell caching and offline fallback.

---

## 3. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 14, React 18, Tailwind CSS, TypeScript |
| Backend | NestJS 10, Node.js, TypeScript, `bcrypt`, `@nestjs/jwt`, `helmet` |
| ORM & Database | Prisma 6, PostgreSQL 16 |
| Background Jobs | Redis 7, BullMQ, `ioredis` |
| Ingestion Service | Python 3.11, FastAPI, Uvicorn |
| Testing | Jest (backend), Playwright (frontend E2E) |
| Infrastructure | Docker, Docker Compose |

---

## 4. System Architecture

```text
[Next.js Web App (3000)] ---> [NestJS API (3001)] ---> [PostgreSQL (5432/5433)]
                                     |
                                     +---> [Redis (6379) / BullMQ]
                                     |
                                     +---> [FastAPI Ingest (8000)]
```

---

## 5. Complete Project Folder Structure

```text
smart-grocery-list-inventory-manager/
├── apps/
│   ├── api/                        # NestJS backend
│   │   ├── prisma/
│   │   │   ├── schema.prisma       # PostgreSQL schema & enums
│   │   │   └── seed.ts             # Demo data seed script
│   │   ├── src/
│   │   │   ├── access.ts           # Household membership guards
│   │   │   ├── app.module.ts       # Root NestJS module
│   │   │   ├── auth.controller.ts  # Register, login, /me
│   │   │   ├── auth.ts             # JwtGuard
│   │   │   ├── digest.service.ts   # BullMQ daily digest worker
│   │   │   ├── households.controller.ts
│   │   │   ├── import.controller.ts
│   │   │   ├── inventory.controller.ts
│   │   │   ├── jobs.controller.ts
│   │   │   ├── lists.controller.ts
│   │   │   ├── main.ts             # App bootstrap, Helmet, CORS, /api prefix
│   │   │   ├── prices.controller.ts
│   │   │   ├── prisma.service.ts
│   │   │   ├── recipes.controller.ts
│   │   │   └── suggestions.controller.ts
│   │   ├── test/
│   │   │   └── smoke.spec.ts       # Jest smoke tests
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── ingest/                     # Python FastAPI service
│   │   ├── app.py                  # /health, /ocr/receipt, /barcode/{code}
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   └── web/                        # Next.js frontend
│       ├── app/
│       │   ├── list/page.tsx       # Grocery list page
│       │   ├── pantry/page.tsx     # Pantry inventory page
│       │   ├── recipes/page.tsx    # Recipes page
│       │   ├── globals.css
│       │   ├── layout.tsx
│       │   ├── page.tsx            # Dashboard
│       │   └── register-sw.tsx     # Service worker registration
│       ├── components/
│       │   └── ClientShell.tsx     # Auth & household bootstrap
│       ├── lib/
│       │   └── api.ts              # Fetch wrapper with JWT
│       ├── public/
│       │   ├── manifest.webmanifest
│       │   └── sw.js               # Static shell caching
│       ├── tests/
│       │   └── list.spec.ts        # Playwright E2E test
│       ├── Dockerfile
│       └── package.json
├── infra/
│   └── docker-compose.yml          # db, redis, ingest, api, web
├── .env.example
├── .gitignore
└── README.md
```

---

## 6. Database Design & Important Entities

Defined in `apps/api/prisma/schema.prisma`:

- **Enums**: `Unit` (`PIECE`, `G`, `GRAM`, `KG`, `ML`, `L`, `TBSP`, `TSP`, `PACK`), `Role` (`OWNER`, `MEMBER`).
- **User & Household**: `User` authenticates with email/passwordHash; `HouseholdMember` links users to `Household` with a `Role`.
- **Item & InventoryLot**: `Item` stores household catalog items (`defaultUnit`, `preferredAisle`, `minQty`, `barcode`, `category`). `InventoryLot` tracks individual batches (`qty`, `consumedQty`, `expiryAt`, `boughtAt`).
- **GroceryList & GroceryEntry**: `GroceryList` belongs to a household; `GroceryEntry` tracks items or custom text, quantity, unit, `checked` state, and `source` (`manual`, `recipe`).
- **Recipe & RecipeIngredient**: Stores recipe title, markdown steps, and required ingredient quantities/units.
- **PriceHistory**: Records item prices, store name, currency (default `INR`), and timestamp.
- **Notification**: Stores household notification records.

---

## 7. Backend API Endpoints

All endpoints are prefixed with `/api` and protected by `JwtGuard` unless noted:

- **Auth**: `POST /api/auth/register` (public), `POST /api/auth/login` (public), `GET /api/auth/me`
- **Households**: `GET /api/households`, `POST /api/households`, `POST /api/households/:id/invite`
- **Inventory**: `GET /api/inventory/items?householdId=...`, `POST /api/inventory/items`, `POST /api/inventory/items/:id/lots`, `POST /api/inventory/lots/:id/consume`, `GET /api/inventory/overview?householdId=...`
- **Lists**: `GET /api/lists`, `GET /api/lists/household/:householdId`, `POST /api/lists`, `POST /api/lists/:id/entries`, `PATCH /api/lists/entries/:id/check`
- **Recipes**: `GET /api/recipes/:householdId`, `POST /api/recipes`
- **Suggestions**: `GET /api/suggestions/:householdId`, `POST /api/suggestions/recipes/:recipeId/add-to-list/:listId`
- **Prices**: `GET /api/prices/item/:itemId/history`
- **Import**: `GET /api/import/barcode/:code`, `POST /api/import/receipt`
- **Jobs**: `POST /api/jobs/:householdId/schedule-daily`

---

## 8. Frontend Pages

- **Dashboard (`/`)**: Displays household summary metrics (catalog items, inventory lots, smart alerts, unchecked grocery items) and quick navigation cards.
- **Grocery List (`/list`)**: View active grocery list entries, add manual items, and check/uncheck items.
- **Pantry Inventory (`/pantry`)**: View inventory lots, expiry dates, and consume stock.
- **Recipes (`/recipes`)**: View saved recipes, create new recipes, and add missing ingredients to the grocery list.

---

## 9. Smart Suggestion Logic

Implemented in `apps/api/src/suggestions.controller.ts`:
- **Low Stock**: Sums remaining stock (`Math.max(0, lot.qty - lot.consumedQty)`) across all lots for an item; if `< item.minQty`, suggests restocking.
- **Expiring Soon**: Flags lots with `expiryAt` between now and `now + 3 days`.
- **Expired**: Flags lots with `expiryAt < now` that still have unconsumed quantity.
- **Recipe-to-List**: Compares each recipe ingredient's required `qty` against available household stock and adds only the shortfall to the target grocery list.

---

## 10. Receipt & Barcode Implementation Details

- `apps/ingest/app.py` provides `/health`, `POST /ocr/receipt`, and `GET /barcode/{code}`.
- **Important**: Both `/ocr/receipt` and `/barcode/{code}` are **demo stubs**. Receipt upload validates the file and returns predictable sample items (`Amul Milk`, `Tomato`, `Parle-G`). Barcode lookup returns `Amul Milk` for codes starting with `890` and `Unknown product` otherwise. No live OCR engine or external barcode database is connected.

---

## 11. PWA & Offline Capabilities

- `apps/web/public/manifest.webmanifest` configures standalone installation metadata.
- `apps/web/public/sw.js` caches the static app shell (`/`, `/list`, `/pantry`, `/recipes`, `/manifest.webmanifest`) and falls back to cached pages when offline.
- `/api` requests are not cached by the service worker; full offline mutation/synchronization is not implemented.

---

## 12. Docker Setup Instructions

```powershell
# From the repository root
docker compose -f infra/docker-compose.yml up --build
```

Services exposed:
- **Web**: `http://localhost:3000`
- **API**: `http://localhost:3001/api`
- **Ingest**: `http://localhost:8000`
- **PostgreSQL**: `localhost:5433` (internal `5432`)
- **Redis**: `localhost:6379`

---

## 13. Local Development & Prisma Migrations

### Environment Variables
Copy `.env.example` to `.env` (or set in your shell):
- `DATABASE_URL`: `postgresql://postgres:postgres@localhost:5433/grocery?schema=public`
- `JWT_SECRET`: Secret key for JWT signing
- `REDIS_HOST` / `REDIS_PORT`: `localhost` / `6379`
- `INGEST_URL`: `http://localhost:8000`
- `NEXT_PUBLIC_API_URL`: `http://localhost:3001/api`

### Backend (`apps/api`)
```powershell
cd apps/api
npm install
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run start:dev
```

### Frontend (`apps/web`)
```powershell
cd apps/web
npm install
npm run dev
```

### Ingest (`apps/ingest`)
```powershell
cd apps/ingest
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```

---

## 14. Demo Credentials

If seeded via `apps/api/prisma/seed.ts`:
- **Email**: `demo@grocery.local`
- **Password**: `GroceryDemo123!`

---

## 15. Testing Instructions & Actual Results

- **Backend Jest**: `cd apps/api; npm test` — `test/smoke.spec.ts` (2/2 tests passed).
- **Backend Build**: `cd apps/api; npm run build` — `nest build` succeeded.
- **Prisma**: `cd apps/api; npx prisma validate; npx prisma generate` — schema valid, client generated.
- **Frontend Build**: `cd apps/web; npx tsc --noEmit; npm run build` — TypeScript check and Next.js production build succeeded.
- **Frontend E2E**: `cd apps/web; npm run test:e2e` (requires running web + api servers).

---

## 16. Screenshots

*Screenshots placeholder — add UI screenshots here after running the application locally or via Docker.*

---

## 17. Feature Status & Known Limitations

- **Implemented**: Auth (JWT + bcrypt), household isolation, inventory lots & consumption, grocery lists, recipes & missing-ingredient calculation, smart suggestions, price history endpoint, BullMQ digest scheduling, PWA shell caching.
- **Demo / Stubbed**: Receipt OCR and barcode lookup in `apps/ingest/app.py` return static demo data.
- **Limitations**: Offline grocery list editing/sync is not implemented; `docker compose` could not be executed in the local sandbox environment due to Docker CLI access restrictions.
- **Future Improvements**: Integrate Tesseract/PaddleOCR, connect OpenFoodFacts API for barcodes, add offline IndexedDB queue for grocery list mutations, and add unit-conversion normalization across recipes and inventory.
