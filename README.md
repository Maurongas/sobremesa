# Sobremesa

Los cafés de Ensenada, calificados deslizando el dedo. Los que faltan están en blanco y negro; al visitarlos toman color.

- **Calificar:** cuatro deslizadas (café 40, atención 25, lugar 25, precio 10) y salen cinco estrellas. Los extras se pegan encima como recortes: suman hasta 10 o restan hasta 12. Un día raro se guarda, pero no cuenta para el promedio.
- **La lista se actualiza sola:** cada lunes `.github/workflows/cafes.yml` corre `npm run cafes`, que lee [Overture Maps](https://overturemaps.org) y guarda `public/datos/cafes.json`.
- **Todo vive en el teléfono.** No hay cuentas ni servidor. El respaldo está en Perfil, Ajustes.
- **Widgets de iPhone:** «Registrar un café» y «Café de hoy», en `ios/App/Widgets`.

```
npm install
npm run dev      # http://localhost:5180
npm test
npm run cafes    # busca cafés nuevos
npm run papel    # redibuja cartón, iconos y piezas de los widgets
```

Para el iPhone: Actions, **iPhone**, Run workflow. Deja `Sobremesa.ipa` sin firmar para instalarlo con Sideloadly.

Lugares: Overture Maps Foundation (CDLA-Permissive-2.0). Mapa: OpenFreeMap, © OpenStreetMap. Letras: League Gothic y Covered By Your Grace (SIL OFL). Las imágenes de cada café son de su página de Facebook o su sitio.
