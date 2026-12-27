# Ciel ouvert

Appli web d'astronomie, sans dépendance. Un petit service Cloudflare (`serveur/`) relie les scores entre appareils et envoie les notifications ; le reste marche sans lui.

- Les sources sont à la racine (`index.html`, `style.css`, `app.js`…), les ajouts de la version hébergée dans `web/`.
- `python3 web/fabrique.py` produit le site complet dans `web/site/`. À relancer avant chaque envoi.
- Dans Cloudflare : aucune commande de construction, `npx wrangler deploy` pour la mise en ligne.
- Cloudflare met en ligne `web/site/` à chaque envoi sur la branche `main` (voir `wrangler.jsonc`).

## Le service

- `serveur/index.js` : l'API (`/api/…`) et un objet durable par code de groupe. Il garde les prénoms, les scores, et pour chaque appareil abonné l'adresse de notification, la ville, sa position arrondie à 0,1 degré et les prochains rendez-vous.
- `serveur/messages.js` : quoi écrire et quand. Une notification par jour au plus, à 17 h 30 heure locale, ou jusqu'à 21 h 30 pour le duel.
- `serveur/pousse.js` : chiffrement et signature des notifications. La clé est créée au premier usage et ne quitte pas Cloudflare : aucun secret à régler.
- `node serveur/essais/essai.mjs` vérifie les règles, sans réseau.
- Le groupe est effacé quand son dernier appareil s'en va, ou après 400 jours sans visite.
- Météo : Open-Meteo, sinon MET Norway (CC BY 4.0).
