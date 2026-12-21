# Front de Potes

Jeu de soirée « téléphone sur le front » : un joueur pose le téléphone sur son front, son équipe lui fait deviner un maximum de cartes en 60 secondes. On incline la tête vers le bas pour valider, vers le haut pour passer. Les thèmes classiques se mélangent aux private jokes du groupe.

Appli web installable (PWA), sans serveur ni compte : tout reste sur le téléphone.

- Jouer : https://lebitord.github.io/proto-inclinaison/
- iPhone : ouvrir dans Safari, Partager › « Sur l’écran d’accueil », et activer le verrouillage d’orientation.

## Fichiers

- `index.html` : écrans et style
- `app.js` : logique du jeu (équipes, manches, capteur, score, éditeur, partage par lien)
- `cards.js` : thèmes classiques (6 × 100 cartes) et thème « Soirée adultes »
- `sw.js` : cache pour jouer sans réseau
