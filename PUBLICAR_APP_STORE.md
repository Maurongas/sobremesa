# Sobremesa: qué falta para publicarla en la App Store

Revisado el 28 de diciembre de 2026 sobre `main` (commit `408e865`, versión 0.2.0; en Xcode dice 1.0). Es una lista de pendientes: no cambia nada del código.

**En resumen:** la app en sí está bien para Apple (no tiene cuentas ni servidor, y los permisos ya tienen su texto). Lo que falta es firmarla para la tienda, cambiarle el nombre, resolver lo de las fotos de los cafés y preparar la ficha.

## Cómo está hecha

- App web (React + Vite) dentro de una app de iPhone con **Capacitor 9**, más dos widgets nativos (`ios/App/Widgets`) y un pedacito nativo que le pregunta a Apple Maps por cafés (`ios/App/App/Mapas.swift`).
- Identificador: `com.sobremesa.app` (el de los widgets: `com.sobremesa.app.widgets`). iOS 16 o más nuevo; los widgets, iOS 17.
- Se compila en una Mac de GitHub (`.github/workflows/iphone.yml`), así que **no necesitas Mac**. Hoy deja un `.ipa` **sin firma** para Sideloadly.
- Todo se guarda en el teléfono. La lista de cafés se baja de `maurongas.github.io/sobremesa/datos/cafes.json` y se actualiza sola cada día.

## Ya está hecho (no hay que tocarlo)

- Textos de los permisos de cámara, fotos, guardar en fotos y ubicación (`ios/App/App/Info.plist`).
- `ITSAppUsesNonExemptEncryption = false`.
- Ícono de 1024 × 1024 sin transparencia.
- Sin cuentas ni inicio de sesión: no hace falta «Iniciar sesión con Apple» ni borrar cuentas.
- El perfil para compartir viaja dentro del link, sin servidor: no cuenta como contenido publicado por usuarios.
- Créditos de Overture Maps, OpenFreeMap/OpenStreetMap y las letras, en la app y en el README.

## Para tus amigos: tres formas de dársela

Antes de lo demás, decide cuál quieres, porque cambia cuánto trabajo es:

1. **TestFlight con link público.** Lo más rápido. Apple revisa solo la primera versión, pero de forma más ligera. Cada versión dura **90 días** y hay que mandar otra. Sirve hasta para 10,000 personas. Necesitas los pasos 1 a 5 de abajo.
2. **App Store, sin aparecer en búsquedas** («Unlisted App Distribution»). Revisión completa, pero solo la encuentra quien tiene el link. Se pide a Apple con un formulario. Buena opción si es para amigos.
3. **App Store normal.** Revisión completa y cualquiera la encuentra. Todos los pasos.

En las tres ya no hay que renovarla cada 7 días con Sideloadly.

## Lo que falta, en orden

### 1. Inscribirte en el Apple Developer Program
- **Qué es:** la membresía de 99 USD al año. La misma sirve para Spirelle y Sobremesa.
- **Por qué Apple lo pide:** sin ella no se puede firmar para la tienda ni para TestFlight.
- **Cómo se resuelve:** paso 1 de `docs/TESTFLIGHT.md` del repositorio de Spirelle.

### 2. Elegir otro nombre para la tienda
- **Qué es:** ya existe otra app llamada **«Sobremesa»** en la App Store, de otra persona.
- **Por qué Apple lo pide:** dos apps no pueden tener el mismo nombre en la tienda.
- **Cómo se resuelve:** usa algo como «Sobremesa: cafés de Ensenada» o «Sobremesa Ensenada» al crear la ficha. En el teléfono puede seguir diciendo «Sobremesa» (`CFBundleDisplayName`).

### 3. Registrar los identificadores y crear la app
- **Qué es:** apartar `com.sobremesa.app` y `com.sobremesa.app.widgets`, y crear la ficha en App Store Connect.
- **Por qué Apple lo pide:** cada app y cada widget necesitan su identificador.
- **Cómo se resuelve:** igual que los pasos 2 a 4 de la guía de Spirelle. Si `com.sobremesa.app` ya está ocupado (la otra «Sobremesa» podría tenerlo), usa uno tuyo como `mx.maurongas.sobremesa`: se cambia en `capacitor.config.ts` y en `ios/App/App.xcodeproj/project.pbxproj`; el de los widgets se arma solo a partir de ese (`scripts/widgets.rb`). Ojo: si lo cambias, la app de la tienda es otra app para el teléfono, y las calificaciones de quien la tenía por Sideloadly no pasan solas. Que saquen un respaldo antes (Perfil → Ajustes y respaldo).

### 4. Agregar un workflow que la firme y la mande a TestFlight
- **Qué es:** hoy `iphone.yml` compila **sin firma**. Falta uno como `.github/workflows/testflight.yml` de Spirelle, que firme en la nube con la llave de App Store Connect.
- **Por qué Apple lo pide:** App Store Connect solo acepta compilaciones firmadas con tu cuenta.
- **Cómo se resuelve:** copiar el de Spirelle y adaptarlo:
  - Correr `npx cap sync ios` y `ruby scripts/widgets.rb` antes del `xcodebuild archive`, para que entren los widgets.
  - Usar `-allowProvisioningUpdates` con la llave para que firme también los widgets.
  - Subir solo el número de compilación en cada envío (`CURRENT_PROJECT_VERSION`, hoy está fijo en 1), porque Apple rechaza dos envíos con el mismo número.
  - Y la versión: pon `MARKETING_VERSION` igual a la de `package.json` (hoy dice 1.0 y el paquete 0.2.0).
  - Guardar los cuatro secretos (`APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY`) en este repositorio.
  - Como el repositorio es público, los minutos de Mac de GitHub son gratis.

### 5. Agregar el archivo de privacidad (`PrivacyInfo.xcprivacy`)
- **Qué es:** un archivo que dice qué datos recopila la app y por qué usa ciertas funciones del sistema.
- **Por qué Apple lo pide:** desde mayo de 2024 lo revisa en cada envío. Spirelle ya lo tiene; Sobremesa no.
- **Cómo se resuelve:** crear `ios/App/App/PrivacyInfo.xcprivacy` con «no recopila datos» y sin rastreo, y agregarlo al proyecto (en `scripts/widgets.rb`, igual que se agrega `Mapas.swift`). Si Apple manda un correo diciendo que falta una razón para alguna función, se agrega ahí.

### 6. Decidir si va en iPad
- **Qué es:** el proyecto está marcado para iPhone **y** iPad (`TARGETED_DEVICE_FAMILY = "1,2"`).
- **Por qué Apple lo pide:** si la app dice que funciona en iPad, hay que subir capturas de iPad de 13 pulgadas (2064 × 2752) y Apple la prueba en iPad.
- **Cómo se resuelve:** lo más simple es dejarla solo para iPhone: cambiar a `TARGETED_DEVICE_FAMILY = 1` en la app (los widgets pueden quedarse igual). Si la quieres en iPad, prueba que se vea bien y saca esas capturas.

### 7. Resolver las fotos de los cafés que no son tuyas
- **Qué es:** las imágenes de cada café vienen de su página de Facebook (`graph.facebook.com`) o de su sitio, sin su permiso. También se muestra su Instagram con el recuadro oficial de Instagram.
- **Por qué Apple lo pide:** la guía 5.2 pide permiso para usar fotos, logos y contenido de otros. Es de los motivos de rechazo más comunes cuando se nota.
- **Cómo se resuelve**, de más seguro a menos:
  - Mostrar solo las fotos que toma cada persona y un dibujo o color para los cafés sin foto.
  - O pedir permiso a los cafés (un mensaje por Instagram basta) y guardar quién dijo que sí.
  - El recuadro oficial de Instagram y el link a su perfil sí se permiten, porque Instagram los ofrece para eso.

### 8. La lista de cafés que se baja de internet
- **Qué es:** `robot/guia.mjs` lee la guía ensenadacafes.com, y la lista se baja de GitHub Pages cada vez.
- **Por qué Apple lo pide:** la guía 5.2 aplica también a datos de otros. Y si GitHub Pages no responde, la app no debe quedarse vacía (guía 2.1).
- **Cómo se resuelve:** quedarte con los nombres y la ubicación (datos públicos, de Overture Maps y Apple Maps) y no copiar textos ni fotos de la guía. Verifica que la app abra sin internet con la última lista guardada.

### 9. Probarla en un iPhone real desde TestFlight
- **Qué es:** instalarla desde TestFlight y probar lo que no se ha probado: Apple Maps, la cámara, guardar en fotos, subir a Instagram, el botón Actualizar y los dos widgets.
- **Por qué Apple lo pide:** si algo truena o se queda en blanco, la rechazan (guía 2.1).
- **Cómo se resuelve:** ya con el paso 4 hecho. Prueba también sin internet y con la ubicación negada, porque el revisor a veces dice que no a los permisos.

### 10. Política de privacidad y página de soporte
- **Qué es:** dos direcciones que pide la ficha.
- **Por qué Apple lo pide:** todas las apps necesitan política de privacidad, aunque no recopilen nada (guía 5.1.1), y una URL de soporte.
- **Cómo se resuelve:** dos páginas sencillas en GitHub Pages, por ejemplo `public/privacidad.html` y `public/soporte.html`: que todo se guarda en el teléfono, que la ubicación solo se usa para ordenar los cafés cercanos, que el recuadro de Instagram lo carga Instagram, y un correo de contacto.

### 11. Textos y capturas de la tienda
- **Qué es:** nombre, subtítulo (30 caracteres), palabras clave (100 caracteres), descripción y al menos una captura de iPhone.
- **Por qué Apple lo pide:** sin ellos no se puede mandar a revisión.
- **Cómo se resuelve:** la medida obligatoria hoy es **1206 × 2622** (o 1179 × 2556), hasta 10 capturas, sin transparencia. Se pueden sacar en el simulador de la Mac de GitHub, como hace `ios.yml` de Spirelle.

### 12. App Privacy, edad y notas para el revisor
- **Qué es:** tres formularios de App Store Connect.
- **Por qué Apple lo pide:** son obligatorios.
- **Cómo se resuelve:**
  - App Privacy: «no recopila datos». Revisa si el recuadro de Instagram cuenta como un tercero que recopila; si dudas, dilo en la política.
  - Edad: no tiene contenido de usuarios publicado ni compras; debería quedar en la edad más baja.
  - Notas: explica que la app es para los cafés de Ensenada, Baja California, que no necesita cuenta, y cómo se califica un café. Así el revisor, que no está en Ensenada, entiende qué ver.

### 13. Si la publicas en Europa: estado de comerciante
- **Qué es:** la pregunta de la ley de servicios digitales de la UE.
- **Por qué Apple lo pide:** sin contestarla no sale en la UE.
- **Cómo se resuelve:** si dices que sí eres comerciante, Apple muestra tu dirección y teléfono. Para una app de Ensenada lo más simple es quitar los países de la UE en «Pricing and Availability».

### 14. Mandarla a revisión (o al link de TestFlight)
- **Qué es:** elegir la compilación y mandarla.
- **Por qué Apple lo pide:** toda app pasa por revisión.
- **Cómo se resuelve:** si la rechazan, el mensaje dice qué guía no cumplió; se corrige y se manda otra.

## Si después la abres a otras ciudades

Hoy Ensenada está escrita en varias partes. Esto es lo que habría que cambiar:

- **La lista de cafés:** `robot/actualizar.mjs` busca solo dentro de un recuadro fijo alrededor de Ensenada (`CAJA`), y `robot/limpiar.mjs` reparte los cafés en zonas de Ensenada (Centro, El Sauzal, Valle de Guadalupe…). Haría falta una lista por ciudad (`datos/tijuana.json`, etc.) y zonas para cada una.
- **La guía local:** `robot/guia.mjs` solo lee ensenadacafes.com. Otras ciudades no tienen esa guía; quedarían solo Overture Maps y Apple Maps, con menos fotos y menos datos.
- **Apple Maps en el teléfono:** `ios/App/App/Mapas.swift` tiene fijos los pedazos de mapa de Ensenada. Tendría que recibir la ciudad, o usar la ubicación de la persona.
- **El mapa:** `src/ui/Mapa.tsx` abre centrado en Ensenada. Tendría que abrir en la ciudad elegida.
- **Los textos y las aves:** «Ensenada» aparece en `src/ui` (Cafés, Ficha, Perfil, Hojas, Mapa) y en `src/lib/mapas.ts` y `compartir.ts`; las aves locales (`src/lib/aves.ts`) son de aquí.
- **Los widgets:** llevan la lista de cafés metida dentro (`ios/App/Widgets/cafes.json`). Con varias ciudades pesarían más; mejor que lean la ciudad elegida.
- **Elegir ciudad:** una pantalla al inicio (o por ubicación) y guardar la elección.
- **El robot diario:** correría una vez por ciudad. En un repositorio público los minutos de Linux son gratis, pero tarda más.
- **La revisión de Apple:** no cambia. Solo se manda una versión nueva con la ciudad agregada, y el nombre de la tienda ya no debería decir solo «Ensenada».

Para que tus amigos la usen ahora no hace falta nada de esto: puedes publicarla solo para Ensenada y abrirla después.

## Lo que no pude revisar

- Si `com.sobremesa.app` y los nombres que propongo están libres en Apple.
- Cómo se ve en iPad.
- Que Apple Maps, la cámara, Instagram y los widgets funcionen en un iPhone real.
- Cambios que estén solo en tu compu y no estén subidos.
