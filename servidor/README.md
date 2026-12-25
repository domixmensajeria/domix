# Servidor de Domix (EasyPanel)

Supabase propio de Domix. En EasyPanel: proyecto `domix`, servicio `supabase`, origen Git de este
repositorio, rama `feat/base-de-datos-54-61`, carpeta `/servidor`.

- Los datos viven en volúmenes con nombre (`db-data`, `storage-data`): volver a desplegar o cambiar
  el origen no los borra. No renombrar esos volúmenes.
- `domix-db` aplica en cada despliegue las migraciones nuevas de `volumes/domix/migraciones`.
- `domix-respaldo` guarda una copia diaria durante 14 días en `domix-respaldos`.
- Las claves están solo en las variables de EasyPanel. Este repositorio es público.
