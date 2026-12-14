# Glossaire Study

Le fichier `src/lib/study/glossary-wikipedia.json` reprend les entrées de
[Liste d'abréviations en santé](https://fr.wikipedia.org/w/index.php?oldid=242269066)
par les [contributeurs de Wikipédia](https://fr.wikipedia.org/w/index.php?title=Liste_d%27abr%C3%A9viations_en_sant%C3%A9&action=history).
Ce jeu de données adapté est sous [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/),
distinct de la licence du code de LifeOS. Les listes (A–Z, symboles, chiffres,
lettres grecques) ont été converties en texte et indexées ; les liens et appels
de note ne sont pas reproduits. Les définitions alternatives sont conservées.
La source n’est pas une référence clinique normative.

Reproduire la conversion : `python scripts/import-study-glossary.py` avec
`lxml`, ou passer en argument le HTML de la révision indiquée. Le navigateur
utilise le jeu de données inclus à la compilation, sans requête Wikipédia ni IA
à la sélection. Ceci ne rend pas LifeOS lui-même utilisable hors connexion.
