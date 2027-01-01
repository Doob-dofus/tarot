# 🃏 Tarot Marco — maquettes du MVP

Application mobile de tarot français (projet en cadrage) — règles officielles FFT.

## Tester la maquette

👉 **Ouvrir `index.html`** (MVP V1.2 — tables à 3, 4 et 5 joueurs contre des bots, hors-ligne, avec une première version du mode **Duplicate** 🏆 et plusieurs profils par appareil).

Publié via GitHub Pages : <https://doob-dofus.github.io/tarot/>

## Accueil et sous-menus

L'application s'ouvre sur une page d'accueil. Les pages sont décrites dans `menu/menu.js` (objet `PAGES`) et mises en forme dans `menu/menu.css` ; les écrans du jeu restent dans `v1.3/`.

- **Profil** : créer / modifier (avatar parmi les 10 figures gratuites, couleur du cadre, petit mot ; listes `AVATARS` et `FRAMES` dans `v1.3/part2.js`), statistiques ; les 10 atouts restent à débloquer
- **Acheter** : tarocoins, avatars, tables et dos de cartes, articles
- **Jouer** : à 3, 4 ou 5 (une donne avec choix de la mise, duplicate, club, concours du jour, concours de la semaine), tutoriel
- **À savoir** : débuter, règles, probabilités, aide, contacter
- **Promotions** : promo du jour, jetons journaliers, tentez votre chance
- **Paramètres** et **CGU** en bas de l'accueil

Les pages marquées « Bientôt » ou « À rédiger » sont des coquilles. Les tarocoins (monnaie du club : gagnés en jouant ou achetés, misés pour jouer) y sont présentés sans montant, et rien n'est encore débité. Leur visuel, le T doré sur feutrine, existe en trois fichiers : `menu/tarocoin.svg` (à partir de 32 px), `menu/tarocoin-petit.svg` (version simplifiée, à côté d'un texte) et `menu/tarocoins-pile.svg`.

## Versions

| Version | Fichier | Contenu |
| --- | --- | --- |
| V1.0 | `tarot_mvp_345_v1.html` | MVP unifié 3/4/5 joueurs (05/10/2026) |
| V1.1 | `tarot_mvp_345_v1.1.html` | Correctifs des retours de Marc (19/10/2026) : Excuse jamais gardée pour le dernier pli (FFT), profil conservé d'une visite à l'autre, table dégagée du panneau d'info, couleurs rehaussées, explication des cartes non jouables |
| V1.2 | `tarot_mvp_345_v1.2.html` | Retours du point du 30/10/2026 : règle de la couleur appelée (interdite à l'entame du 1er tour seulement), clic unique pour jouer, sens antihoraire, animations de pli, preneur et Roi appelé visibles, chien montré en Petite/Garde, cartes agrandies et main entièrement visible (PC, téléphone paysage, Z Fold), compteur de points sans fuite de l'écart, bots qui protègent le Petit, multicompte, **Duplicate V0** (vivier Garde/Garde sans, jamais deux fois la même donne, enchères libres, comparaison à poste égal) |

## Table du club

La table de la photo d'accueil sert de décor au jeu (thème `club` dans `THEMES`, actif par défaut, et proposé une fois à ceux qui avaient une feutrine ; les feutrines restent dans Pause et Paramètres).

- `menu/table-club.webp` : la photo sans la boîte, le paquet, le jeton ni la chaise du premier plan ; `menu/chaise.webp` : cette chaise, détourée.
- `v1.3/scene.js` et `v1.3/scene.css` : placement des joueurs sur les chaises, animation d'entrée et, quand on quitte la table, de sortie (un clic ou une touche les passe ; ignorées si l'appareil demande moins d'animations).

## Historique complet du projet

Les maquettes V0.x intermédiaires et le dossier de cadrage sont conservés dans l'espace Notion du projet.

## Duplicate V0 (V1.2)

- Seules les donnes jouées en **Garde** ou **Garde sans** entrent au vivier.
- Un joueur ne rejoue jamais une donne déjà vue ; les enchères restent libres.
- Comparaison à poste égal (même main, même rôle) avec un % de topage.
- Limite de la maquette : vivier et profils stockés dans le navigateur (pas encore de serveur) ; une dizaine de donnes témoins par table sont fournies pour tester.

## V1.3 bêta — retours des testeurs

- Couleur appelée affichée comme symbole, sans fausse carte ; croix des résultats et sortie de partie avec confirmation.
- Bouton 🃏 « Agrandir ma main » : grille défilante avec noms lisibles et sélection tactile des cartes.
- Duplicate : chaque joueur reçoit la main du preneur initial, avec rotation des sièges et du donneur ; comparaison locale dans le même rôle. Les anciennes donnes dont le siège du preneur ne peut être établi sont masquées sans suppression.
- Les enchères restent libres : recevoir la main du preneur initial ne garantit pas de devenir preneur au rejeu.
- Les scores restent locaux au navigateur, incluent éventuellement des bots et ne constituent pas un classement FFT officiel. Tests sur téléphone réel et validation de Marc/Véronique nécessaires ; aucun serveur ni multijoueur.

## Retours de Véronique (décembre 2026 – janvier 2027)

- Score : le Petit au bout est toujours acquis au camp qui fait le dernier pli, y compris quand le contrat chute (36 points pour 51 en Garde, Petit au bout pour la défense : (25 + 15 + 10) × 2 = 100). Les poignées vont au camp gagnant.
- Fin de donne : « Partie gagnée de / chutée de », « Calcul des points », « Résultats ».
- Bots : le roi appelé tombe dès que sa couleur est jouée (sauf avec 6 cartes ou plus, et même alors si la dame ou le cavalier est joué) ; le Petit est donné sous l'atout fort d'un partenaire, ou gardé pour le bout quand il ne reste plus d'atout ailleurs.
- Cartes : vraies images pour tout le jeu, source et licence dans `cartes/SOURCE.md`.
- Quitter une donne arrête maintenant réellement les bots de cette donne.
- Les résultats de duplicate enregistrés avant cette correction gardent l'ancien calcul.

## Lisibilité des parties (retours de Marc et Véronique, 1er janvier 2027)

- Historique : chaque carte est écrite (« Karim joue le 7 de cœur »), le panneau défile pour relire la donne (`logPlayer` et `cardPhrase` dans `v1.3/part2.js`).
- Couronne rouge du preneur au-dessus de son avatar ; la couleur se change avec `--couronne` dans `index.html`.
- Chien étalé 3 secondes en Petite et en Garde, quelle que soit la vitesse de jeu ; il reste caché en Garde sans et en Garde contre.
- Joueur attendu : halo animé et nom sur fond doré, y compris pendant l'appel et l'écart.
- Probabilités : « 16 figures, dont 4 Rois » ; les moyennes du panneau ❓ de la table sont alignées sur celles de la page « À savoir ».
- Petit au bout vérifié à 3, 4 et 5 joueurs pour les quatre contrats : 10 × 1, 2, 4 ou 6, au camp du dernier pli. Le détail du calcul est affiché en fin de donne.

## Chelem et Excuse (1er janvier 2027)

D'après le [règlement FFT des donnes libres](https://fftarot.fr/assets/documents/ReglementFFT_DonnesLibres.pdf) :

- Le chelem se compte sur les plis faits : l'Excuse gardée par un camp sans aucun pli ne l'annule plus, et elle vaut alors 4 points.
- Un camp qui a fait tous les plis et entame le dernier avec l'Excuse le remporte ; le Petit est alors au bout s'il est joué à l'avant-dernier pli.
- Excuse jouée sur un pli remporté par son propre camp : aucune carte n'est rendue à l'adversaire (il recevait un demi-point de trop).
