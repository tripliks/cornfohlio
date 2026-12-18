# Specbook

A Fohlio-style FF&E specification app: Next.js 16 (App Router, Turbopack), Chakra UI v2, Prisma 6 on Postgres.

## Run it

```bash
npm install                    # .npmrc sets legacy-peer-deps (Chakra v2 predates React 19)
docker compose up -d           # Postgres on :5432, or point DATABASE_URL at your own
cp .env.example .env
npx prisma db push             # or: npx prisma migrate dev --name init
npm run db:seed                # sample "Tartine" project from your screenshots
npm run dev
```

Open http://localhost:3000.

## What's in

| Area | Notes |
| --- | --- |
| Organizer | Folder tree (nested floors/rooms, per-folder counts and totals), schedule tabs, inline-editable items table, search |
| Items | New item, Quick entry (`4 x Dining chair`, one per line), Add from library, Copy/Move (across projects too), Delete to recycle bin |
| Projects | Create, Duplicate (folders, schedules, items), Delete |
| Library | Save items from any project, reuse in others |
| Mood boards | Image grid; add an image by URL and spec it later |
| Dashboard | Budget, spend by schedule/folder, status breakdown |
| Export | `GET /api/projects/:id/export` returns CSV |

## Layout

```
prisma/schema.prisma      Project, Schedule, Folder (self-nesting), Item, LibraryItem
src/lib/actions.ts        every mutation, as server actions
src/app/projects/...      server pages: fetch, serialize, hand to client components
src/components/           Organizer, FolderTree, ItemsTable, Modals, Shell...
```

Edits in the table are optimistic and saved on blur. Structural actions (new item, delete, move) revalidate the page.

## Not built yet

Auth and role permissions, purchase orders and shipment tracking, the web clipper, AI product extraction from URLs/PDFs, Revit sync, Pinterest import, file uploads (images are URLs for now), drag-to-reorder, and tests.
