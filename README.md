# La violetterie

Jeu de soirée « téléphone sur le front », chacun pour soi ou en équipes : un joueur pose le téléphone sur son front, les autres lui font deviner un maximum de cartes en 60 secondes. On incline la tête vers le bas pour valider, vers le haut pour passer. Les thèmes classiques se mélangent aux private jokes du groupe.

Appli web installable (PWA), sans serveur ni compte : tout reste sur le téléphone.

- Jouer : https://lebitord.github.io/la-violetterie/
- iPhone : ouvrir dans Safari, Partager › « Sur l’écran d’accueil », et activer le verrouillage d’orientation.

## Fichiers

- `index.html` : écrans et style
- `app.js` : logique du jeu (équipes, manches, capteur, score, éditeur, partage par lien)
- `cards.js` : thèmes classiques (6 × 100 cartes courtes) et thème « Soirée adultes »

Options de partie : difficulté (facile, normal, expert), contrainte par carte, mélangée ou une par manche, manche finale à points doublés et cartes dorées à 3 points.

Les private jokes s’ajoutent depuis le téléphone (Accueil › « + Ajouter une private joke ») : elles restent sur le téléphone et se partagent par lien.
- `sw.js` : cache pour jouer sans réseau
