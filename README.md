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

## Probar /vender en Android con Chrome

Usa productos y fiadores de prueba. La cámara requiere un contexto seguro. `http://localhost` funciona en el equipo que ejecuta el navegador, pero una dirección local como `http://192.168.1.10:3000` abierta desde el celular requiere HTTPS. [Requisitos de getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)

- **Vercel Preview.** Configura las variables de Upstash del entorno Preview con una base aislada. Abre en Chrome la URL HTTPS del despliegue de prueba y añade `/vender`. [Entornos de Vercel](https://vercel.com/docs/deployments/environments#preview-environment-pre-production)
- **Túnel local.** Con `cloudflared` instalado y datos de prueba, ejecuta `npm run build` y `npm run start` en el equipo. En otra terminal ejecuta `cloudflared tunnel --url http://localhost:3000`. Abre en Chrome la URL `https://…trycloudflare.com/vender` indicada en la terminal. Al terminar, detén el túnel con Ctrl+C. [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)

1. Pulsa **Escanear uno**, permite la cámara y apunta a un producto registrado. Comprueba que se agrega y se cierra la cámara. En **Escanear varios**, alterna dos códigos. El mismo código se ignora durante dos segundos y el distinto se acepta enseguida. Comprueba el nombre, el sonido, el resumen y **Listo**. Cambia de pestaña para verificar que la cámara se detiene.
2. Escanea un código nuevo y elige **Es un producto que ya tengo**. Busca uno de los productos sin código y verifica que conserva su stock y precio. Prueba también **Producto nuevo**, los botones rápidos y **Micrófono** si Chrome lo admite. En modo múltiple el visor debe seguir abierto tras guardar. El siguiente formulario de alta debe recordar la categoría.
3. Cambia una cantidad con los botones y con el teclado numérico. Recarga y comprueba que el carrito sigue ahí. Supera el stock y confirma **Cobrar de todos modos**. Comprueba el PDF, el historial y el carrito vacío. Repite con varios productos usando **Fiar**, primero creando un fiador y luego eligiéndolo.
4. Abre **Vincular códigos**, busca un producto sin código y escanéalo. Comprueba el avance al siguiente y recarga para verificar que el contador refleja los códigos guardados en todo el catálogo. Prueba **Saltar** y escanea un código ya asignado a otro producto para verificar que aparece el error y se mantiene la selección.
5. Deniega el permiso de cámara y agrega un producto con la búsqueda. Para probar la recuperación del catálogo, desconecta temporalmente la base de pruebas y verifica **Reintentar** en `/vender` y `/productos`.
