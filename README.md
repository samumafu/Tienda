This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Migración de Redis

La primera petición que usa la base de datos copia los arreglos antiguos a `productos:v2`, `ventas:v2`, `fiados:v2` y `fiadores:v2`. Redis aplica la copia y guarda el marcador `tienda:migracion:v2` en la misma operación. Las demás instancias esperan la migración antes de operar. Se conservan las llaves antiguas como respaldo, el orden de las ventas y los IDs existentes. El contador queda al menos en el mayor ID numérico de producto, listo para asignar el siguiente con `INCR`.

Desactiva las escrituras de la versión anterior antes de abrir la nueva. Sus llaves quedan como una copia del momento de la migración y las operaciones posteriores se guardan en las llaves `:v2`.

### Prueba manual en una base aislada

1. En un Redis de pruebas, guarda arreglos JSON en `productos`, `ventas`, `fiados` y `fiadores`. Incluye un producto con ID `12` y stock `10`, un fiado antiguo que tenga solo el nombre del producto y un `contador_id` menor que `12`.
2. Configura `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` para esa base y ejecuta `npm run dev`. Abre Productos, Ventas y Fiados. Comprueba los registros históricos, las llaves originales y el marcador. Reinicia el servidor y comprueba que las ventas antiguas aparecen una sola vez.
3. Abre Productos en dos ventanas de `localhost` o en dos celulares conectados a la misma vista previa HTTPS. Registra una venta de dos unidades y un fiado de tres unidades del producto de prueba al mismo tiempo. Deben quedar cinco unidades, ambos registros deben aparecer y ambas operaciones deben permitir exportar el PDF.
4. Agrega un producto en cada celular. Sus IDs deben ser distintos y mayores que `12`. Intenta asignar el mismo código de barras a ambos. Solo uno debe guardarlo y el otro debe mostrar el mensaje de código duplicado.
5. Haz dos abonos simultáneos sobre el mismo fiado y comprueba que el total abonado incluye ambos. Abre un producto para editarlo, vende una unidad desde el otro celular y cambia solo el nombre en el formulario abierto. La edición debe conservar el stock actualizado.
