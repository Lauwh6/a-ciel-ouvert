# Ciel ouvert

Appli web d'astronomie, sans dépendance ni serveur.

- Les sources sont à la racine (`index.html`, `style.css`, `app.js`…), les ajouts de la version hébergée dans `web/`.
- `python3 web/fabrique.py` produit le site complet dans `web/site/`. À relancer avant chaque envoi.
- Dans Cloudflare : aucune commande de construction, `npx wrangler deploy` pour la mise en ligne.
- Cloudflare met en ligne `web/site/` à chaque envoi sur la branche `main` (voir `wrangler.jsonc`).
