# Store metadata — App Store Connect

Ce dossier garde la source de vérité des textes publiés sur l'App Store, pour
que la fiche et le dépôt ne divergent pas.

| Fichier | Contenu |
|---|---|
| `whats-new-1.0.4.md` | Texte « Nouveautés / What's New » de la version 1.0.4 (FR + EN) |
| `reponse-app-review-2.3.10.md` | Réponse au refus Apple du 10/11/2026 + marche à suivre |
| `reponse-play-review-read-media-images.md` | Réponse Google Play sur `READ_MEDIA_IMAGES` (l'app n'écrit que dans la galerie) |

---

## Règle permanente — Guideline 2.3.10 (Accurate Metadata)

> « L'app ou sa metadata contient des informations sur des plateformes tierces
> qui peuvent ne pas être pertinentes pour les utilisateurs de l'App Store. »

En pratique, **aucun texte vu par l'utilisateur** ne doit nommer une plateforme
tierce : Android, Google Play, Play Store, APK, Expo Go, « development build ».

Cela vaut pour :

- le champ **« Nouveautés / What's New »** (la source du refus du 10/11/2026) ;
- la **description**, le **texte promotionnel**, les **mots-clés**, le **sous-titre**,
  dans **toutes les langues** ;
- les **textes affichés dans l'app** (messages d'erreur, bannières, aide).

Écrire « widgets », « sur l'écran verrouillé », « dans l'app », « sur ton iPhone »
— jamais « la version Android ».

### Gardien automatique

`__tests__/NoThirdPartyPlatformText.test.ts` échoue si un texte affiché dans
l'app (dictionnaires `fr`/`en`/`ar` de `lib/i18n.ts`) contient un terme
interdit. Il ne couvre que l'app ; la fiche App Store Connect reste à relire
à la main avant chaque soumission.

Ce qui reste **autorisé** :

- les **clés** de traduction contenant « android » (`widgets.howTo.android`) :
  elles ne sont jamais affichées telles quelles, elles branchent le bon libellé
  par plateforme ;
- les **commentaires de code**, absents du bundle affiché ;
- le bloc `android` de `app.json` (configuration de build, jamais affichée).
