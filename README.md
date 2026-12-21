# Amigo secreto

Next.js, Drizzle y Postgres (Neon). Se entra solo con link, sin cuentas.

## Local

```bash
npm install
cp .env.example .env.local   # pega el DATABASE_URL de Neon
npm run db:migrate
npm run dev
```

`npm test` prueba el sorteo.

## Vercel

1. `npx vercel link`
2. En el dashboard del proyecto: Storage, crear una base Neon y conectarla (agrega `DATABASE_URL` sola).
3. `npx vercel --prod`

Las migraciones corren solas en cada deploy (`vercel-build`).

Si cambias `db/schema.ts`: `npm run db:generate`, y `npm run db:migrate` para aplicarlo en local.
