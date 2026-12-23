# wsmmovil

Aplicación móvil de WorkSpaceManager en React Native con Expo. Sale del repositorio original [famel/WorkSpaceManager](https://github.com/famel/WorkSpaceManager) y va separada del backend, que está en [wsmbackend](https://github.com/beorlegui/wsmbackend), y de la web, que está en [wsmweb](https://github.com/beorlegui/wsmweb).

El workflow `ci.yml` comprueba los tipos, pasa las pruebas, genera el paquete de JavaScript para Android y lo guarda como artefacto. `sast.yml` pasa CodeQL y `secretos.yml` revisa el historial con Gitleaks.

```bash
npm ci
npm test
npx expo export --platform android
```
