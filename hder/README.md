# Hder !

Appli familiale (PWA) pour apprendre la darija marocaine en parlant : scènes de la vie courante, kit de survie, note de prononciation au micro, défis et tirelire en dirhams.

- `index.html`, `app.js`, `data.js`, `sw.js` : l'appli, servie par GitHub Pages à l'adresse `/hder/`.
- `audio/` : les voix (Sawalni ASAT) déjà converties ; les voix plus récentes sont servies par le stockage public `hder-audio` de Supabase.
- L'API est la fonction Supabase `hder-api` (tables `hder_*`), séparée de Ma Réception.
- Accès personnels : un téléphone = un profil (`hder_device`). Papa (propriétaire) et les parents envoient des liens d'accès à usage unique (`hder_invite`, 7 jours) ; chacun n'enregistre que son propre profil ; en mode Troupe, les points des autres joueurs leur sont envoyés (événements `gift`).
- `_gen/items.json` : liste des voix à générer (utilisée par la fonction `hder-voix`).
- `_gen/cal.json` : phrases que le joueur dit, avec la voix modèle correspondante ; sert au calibrage de la note (la voix modèle notée sur sa propre phrase = 100 %).
- L'accueil a une carte « Lire les lettres arabes » qui ouvre Horouf (`../horouf/`) : pas de nouveau lien à envoyer. Horouf reste une appli séparée ; sa progression est rangée sur le téléphone, à part de celle de Hder.
- Pour publier une nouvelle version : changer la date dans `sw.js` (`VERSION` et `SHELL`) et dans les deux `?v=` de `index.html`, puis pousser sur `main`.
