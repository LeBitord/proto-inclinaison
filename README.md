# La violetterie

Jeu de soirée « téléphone sur le front », chacun pour soi ou en équipes : un joueur pose le téléphone sur son front, les autres lui font deviner un maximum de cartes en 60 secondes. On incline la tête vers le bas pour valider, vers le haut pour passer. Les thèmes classiques se mélangent aux private jokes du groupe.

Appli web installable (PWA), sans serveur ni compte : tout reste sur le téléphone.

- Jouer : https://lebitord.github.io/la-violetterie/
- iPhone : ouvrir dans Safari, Partager › « Sur l’écran d’accueil », et activer le verrouillage d’orientation.

## Fichiers

- `index.html` : écrans et style
- `app.js` : logique du jeu (équipes, manches, capteur, score, éditeur, partage par lien)
- `cards.js` : thèmes classiques (6 × 100 cartes courtes) et thème « Soirée adultes »

Options de partie : difficulté (facile, normal, expert), contrainte par carte, mélangée ou une par manche, manche finale à points doublés, cartes dorées à 3 points et bonus de série (+1 toutes les 3 cartes trouvées d’affilée). Qui commence est tiré au sort, et « Rejouer » relance une partie avec les mêmes joueurs et réglages.

Photos surprises (désactivées par défaut, dans l’écran Joueurs) : la caméra avant photographie ceux qui font deviner, 3 ou 4 fois par manche à des moments au hasard. Les photos apparaissent dans le récap et dans l’album de fin, qui se partage en une image. Elles restent sur le téléphone et sont effacées à la partie suivante.

Sauvegarde : dans « Private jokes », « Sauvegarder tout » crée un lien qui contient tous vos thèmes. Envoyez-le-vous : l’ouvrir (ou le coller dans « Coller un lien reçu ») restaure tout sur n’importe quel téléphone, sans rien effacer.

Les private jokes s’ajoutent depuis le téléphone (Accueil › « + Ajouter une private joke ») : elles restent sur le téléphone et se partagent par lien.
- `sw.js` : cache pour jouer sans réseau
