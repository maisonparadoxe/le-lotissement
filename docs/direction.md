# Positionnement et direction artistique

## Validé par l'auteur
- **Originalité du jeu** : le téléphone qui se transforme selon l'histoire et implique le joueur. C'est l'argument de vente principal (montrable en quinze secondes) ; le ton sert à choisir le public.
- **Références de ton** : *Desperate Housewives*, *Big Little Lies*, *The White Lotus* (soap de prestige : réalisation soignée, personnages crédibles, plaisir coupable de secrets, de rivalités et d'adultères).
- **Principe : haut concept, exécution mesurée.**
  - Écriture et jeu des personnages mesurés, on joue sur le non-dit.
  - Trois ou quatre excès assumés par épisode (cliffhanger, révélation, gros plan qui s'attarde, SMS qui tombe au pire moment).
  - Clin d'œil léger à la *Desperate Housewives* : le jeu sait qu'il est un feuilleton, sans le dire.
  - Le mot « telenovela » reste un outil interne ; en promotion : « drame de voisinage à suspense », « série interactive ».
- **Sensuel et suggéré, jamais explicite** (voir `ton.md`).

## Public visé (précisé par l'auteur)
- **Majoritairement des femmes, de tous âges**, qui connaissent les références citées (*Desperate Housewives*, *Big Little Lies*, *The White Lotus*) ou qui regardent sur Netflix et ailleurs des séries du même style. Ce ne sont donc pas forcément des joueuses habituées.
- Conséquences à garder en tête :
  - **Peu de friction au démarrage** : lancer le jeu et relier le téléphone doit prendre une minute, sans installer d'outils. Le téléphone en QR code est un atout (rien à installer côté téléphone), mais l'installation côté ordinateur est le point faible à traiter.
  - **Prise en main immédiate** : les gestes du téléphone doivent se comprendre sans explication ; pas de QTE exigeants, temps élargi disponible, texte lisible.
  - **Thèmes adultes** (adultère, séduction, voyeurisme, suggérés) : prévoir un classement 16+ ou 18+ selon les plateformes.
  - **Promotion** : là où ce public regarde et parle de séries (réseaux sociaux, communautés de fans de séries, presse télé), avec des extraits courts du téléphone qui se transforme.

## Style graphique : décision de l'auteur
- **Un seul style, le « comics »** (aplats nets, ombres d'encre noire, palette limitée, fonds clairs unis), généré avec Illustrious en local. L'uniformisation se fait par les prompts (mêmes réglages, mêmes tags de style, même cadrage), puis éventuellement par un traitement commun (fond, noirs, blancs, contraste, grain).
- **Différencier les visages des femmes** par la coiffure, la forme du visage et la couleur de peau.
- Premiers portraits générés : Alice, Béatrice, Monica, Paul, Alban. Points à corriger : âges trop jeunes, visages féminins trop proches, cadrages variables, boucles d'oreilles d'Alice trop proches du losange des *Sims*, cicatrice de trachéotomie d'Alice (cou) à rétablir.

## Couleur principale par personnage (validé)
Une dominante environ aux deux tiers de la tenue (vêtement principal, foulard, bijou), avec de la liberté pour l'histoire. Elle sert aussi à l'interface (nom dans le dialogue, bulle des SMS, jauge de relation), à l'affiche de chaque épisode, et à la couleur sélective des scènes de nuit (la couleur de la personne que le regard d'Alice fixe). Ne pas compter sur la couleur seule : chaque personnage doit aussi se reconnaître à sa silhouette (coiffure, accessoire, forme du visage), pour les joueurs qui confondent certaines couleurs.

| Personnage | Couleur principale |
|---|---|
| Alice | Vert bouteille |
| Béatrice | Bordeaux |
| Paul | Bleu nuit |
| Monica | Noir avec accents dorés |
| Alban | Brun rouille (terre) |
| Lou (plus tard) | Turquoise (proposition) |

## Différenciation des personnages (validé)
- **Alice** : visage anguleux, mâchoire marquée, pommettes hautes, sourcils épais, cheveux courts ébouriffés brun foncé, peau claire à reflet olive, cicatrice de trachéotomie au cou. 41 ans.
- **Béatrice** : visage rond et doux, petit nez, sourcils fins, cheveux blonds bouclés aux épaules, peau très claire, joues roses, perles. 50 ans.
- **Monica** : visage long et étroit, nez fin, sourcils très arqués, cheveux noirs très longs et lisses, **peau olive mate**, rouge à lèvres foncé, bijoux dorés. 45 ans.
- **Paul** : mâchoire carrée, cheveux bruns grisonnants aux tempes, barbe de trois jours poivre et sel, yeux noisette. 45 ans.
- **Alban** : visage creusé et marqué, cheveux et barbe gris courts, peau halée. 58 ans. Rendu rugueux de la version de nuit ; version de jour propre.

## Passage en 2,5D avec Godot (orientation validée par l'auteur)
- **Rendu « HD-2D », à la manière d'*Octopath Traveler*** : décors en 3D vus comme une maquette (caméra inclinée fixe, profondeur de champ, lumière jour/nuit, reflets de la piscine), personnages en 2D posés dans la 3D.
- **Personnages aux proportions adultes**, pas d'allure enfantine ni de grosse tête : silhouettes élancées, plus grandes à l'écran que dans *Octopath Traveler*.
- **Les expressions passent par le portrait du dialogue**, comme dans un visual novel : un buste en grand à côté de la boîte de texte, qui change selon l'humeur (neutre, sourire, froid, trouble). Ce sont les portraits Illustrious déjà prévus dans `assets-episode1.md`. Les personnages dans le décor n'ont donc pas besoin de visages détaillés.
- Le téléphone-manette et le moteur d'histoire ne changent pas ; Godot remplace seulement l'écran principal.
- Idée de mise en scène : le lotissement vu comme une maison de poupée, où le joueur regarde chez les voisins (voyeurisme, clin d'œil au générique de *Desperate Housewives*).
- Reste à décider : le style des personnages dans le décor (pixel art ou illustration découpée).

## Arcanes du tarot des personnages (validé par l'auteur)
Chaque personnage principal correspond à un arcane majeur du tarot de Marseille. L'arcane sert dans l'interface (une carte par personnage dans le dossier, les choix présentés comme des cartes) et en promotion (« six cartes, six suspects »).

| Personnage | Arcane | Pourquoi | Emblème sur la carte |
|---|---|---|---|
| Alice | La Mort (XIII) | L'arcane sans nom : transformation plutôt que fin. Légalement morte, elle revient avec un autre visage. | Un miroir à main fêlé |
| Béatrice | L'Impératrice (III) | Elle règne sur le domaine ; nourricière en façade, dominatrice en vérité. | Le pot de confiture couronné, collier de perles |
| Paul | L'Amoureux (VI) | L'homme pris entre deux femmes, incapable de choisir. | Deux verres de vin, dont un marqué de rouge à lèvres |
| Monica | La Lune (XVIII) | Jalousie, illusions, l'eau la nuit (le bassin, la baignade de minuit). | Un croissant de lune au-dessus de l'eau du bassin |
| Alban | L'Ermite (IX) | Le veilleur solitaire à la lanterne, qui fait ses rondes et garde un secret. | Une lanterne |
| Lou | Le Jugement (XX) | L'appel qui réveille les morts : c'est elle qui fait revenir Alice. | Un vieux téléphone qui sonne |

- **La carte de Lou reste face cachée** jusqu'à la révélation de la fin de l'épisode 4 (elle est « la ligne de l'inconnu »). Elle ne doit pas figurer en clair dans la promotion.
- Lou est mineure : sa carte reste symbolique (un objet), jamais un portrait suggestif.

## En discussion, pas encore validé

### Interface et menu (maquette `prototypes/menu-principal.html`)
- Inspiration : l'interface de *Gods Play Dice* (encre et papier, une seule couleur d'accent, chaque choix a un mouvement). On reprend la mécanique, pas l'imagerie.
- Menu principal (**validé par l'auteur**) : une horloge gravée qui tourne à chaque choix ; l'option active passe dans un bandeau bordeaux en papier déchiré. Chaque option est une heure de l'histoire (Nouvelle partie = 21 juin, 23 h 47 ; Continuer = 20 h, le dîner ; Relier un téléphone = 00 h 21 ; Options = 16 h, le thé chez Béatrice ; Quitter = 22 h).
- Arcanes du tarot des personnages : validés, voir plus haut.

### Moteur d'affichage (décidé par l'auteur)
**On reste dans le navigateur ; Godot est abandonné pour l'instant.** Rien à installer pour le public (une page, un QR code), tout l'existant est réutilisé (serveur, téléphone, histoire, sécurité), et la 2,5D tourne déjà dans le navigateur (maquette `prototypes/maquette-hd2d.html`, Three.js). Ordre de travail retenu : 1) le menu en horloge dans le jeu ; 2) la scène 1 en 2,5D dans le jeu ; 3) la première scène de l'épisode 2.

### Style graphique
Références citées par l'auteur : *Desperate Housewives*, romans noirs, *Spider-Noir*, *Hellblazer* (John Constantine), *Beck* (manga), *The Walking Dead* (comics), comics *Batman*, et un attrait pour un côté telenovela érotique. (*Silver Pines* : à préciser.)

Piste recommandée : **« noir encré » à deux registres, façade et vérité**.
- Le jour, les scènes sociales : quartier lisse et lumineux, avec de la couleur.
- La nuit, les secrets, le voyeurisme, les souvenirs : noir et blanc, ombres épaisses, grain.
- Une couleur sélective (le bordeaux et la lumière chaude de la bible).
- Des visages toujours expressifs, même dans l'ombre.
- Les deux registres peuvent partager les mêmes illustrations : seul le traitement de couleur et de contraste change.
- Mise en scène « telenovela » : gros plans sur les yeux, petits zooms, halo lumineux, musique qui ponctue les révélations. Signature visuelle proposée : le gros plan sur le regard d'Alice, qui rejoint le viseur du téléphone.
- Lumière des nuits : thrillers érotiques des années 80-90 (stores vénitiens, fumée, néons).
- Pistes de référence : couvertures de romans noirs de poche des années 50-60, *Sin City* (couleur sélective), *Blacksad*.
- On s'inspire sans copier le style d'un dessinateur en particulier.

### Voix (décision de l'auteur)
Pas de voix pour l'instant : le jeu se lit. Les moments où une voix compterait (« Laisse-la. », le message vocal de Paul, l'appel de Lou) passent par le texte, des sons sans paroles et l'écran du téléphone. L'idée des voix est gardée pour plus tard (liste dans `assets-episode1.md`).

### Identité sonore (idées)
- Les sons du téléphone (SMS, touches du digicode, obturateur du viseur) sortent du haut-parleur du téléphone ; musique et ambiance sortent de l'ordinateur.
- Une signature sonore par rôle du téléphone.
- Sons de banlieue trop calme (arrosage, taille-haie, couverts, eau de piscine).
- Musique minimale et tendue, un motif par personnage.
- **Principe validé : utiliser au maximum les sons et vibrations du téléphone comme effets de mise en scène.** Exemple proposé par l'auteur : pour le réveil du coma ou la scène d'hôpital, le bip du moniteur cardiaque (électrocardiogramme) sort du téléphone, qui peut aussi vibrer au rythme du pouls. Autres idées : battement de cœur qui s'accélère pendant un flirt ou une filature, obturateur et mise au point du viseur, claquement des touches du digicode, sonnerie d'un appel manqué, vibration d'un message qui arrive au pire moment.
