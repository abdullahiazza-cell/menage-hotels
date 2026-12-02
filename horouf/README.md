# Horouf

Appli familiale (PWA) pour apprendre à lire les lettres arabes, deux minutes par jour. Servie par GitHub Pages à l'adresse `/horouf/`.

- `index.html` : la page et tout le style (thèmes nuit et jour).
- `data.js` : tout le contenu, relu d'un bloc : les 28 lettres, les signes, les 12 leçons et leurs mots.
- `app.js` : séances, révisions espacées (boîtes de Leitner, invisibles), rosace, test de départ, profils par prénom.
- `sw.js`, `manifest.webmanifest`, `icons/` : installation sur l'écran d'accueil et ouverture sans réseau.

Aucun serveur, aucun compte : la progression reste dans le navigateur de chaque téléphone (`localStorage`, clé `horouf-v1`). On donne l'accès en envoyant le lien.

Le son vient de la voix arabe du téléphone (synthèse vocale du navigateur) : elle est approximative, surtout sur les lettres lourdes. La transcription est toujours affichée, aucun exercice ne dépend du son. De vrais enregistrements pourront la remplacer : la fonction `say()` de `app.js` est le seul point de passage.

Pour publier une nouvelle version : changer `APP_V` dans `app.js` et `VERSION` dans `sw.js`, puis pousser sur `main`.
