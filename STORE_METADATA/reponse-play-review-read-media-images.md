# Réponse à Google Play — READ_MEDIA_IMAGES (autorisations photos et vidéos)

**Version :** 1.0.4 · **Motif :** déclaration d'autorisations non déclarées
(`android.permission.READ_MEDIA_IMAGES`) alors que l'app ne lit aucune photo.

> **Pas de nouveau build possible pour l'instant** → c'est l'**option A**
> (justification du build actuel) qui s'applique. L'option B (build sans
> l'autorisation) reste possible plus tard.

---

## Le fait

Tarteel **n'accorde jamais l'accès en lecture** à la galerie de l'utilisateur.

Le seul usage du média est l'**écriture** d'un fichier dans la galerie :
l'image de ta série (la capture d'écran de l'écran de célébration), via
`MediaLibrary.saveToLibraryAsync()` — appelé avec `writeOnly: true`, donc
sans aucune permission de lecture demandée à l'utilisateur
(`app/(app)/streak-celebration.tsx`).

L'autorisation `READ_MEDIA_IMAGES` était malgré tout **déclarée** dans le
manifeste : elle vient du plugin `expo-media-library`, qui ajoute par défaut
les permissions granulaires `READ_MEDIA_IMAGES/VIDEO/AUDIO` — même quand on
n'utilise que l'écriture.

Conséquence pour l'utilisateur : **aucun écran de permission n'a jamais été
affiché** pour la galerie, et l'app n'a jamais pu lire une photo.

## Le correctif (déjà fait, en attente de build)

1. `app.json` → plugin `expo-media-library` : `"granularPermissions": []`
   → le plugin ne déclare plus aucune permission de lecture ;
2. `app.json` → `android.blockedPermissions` :
   `READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO`, `READ_MEDIA_AUDIO`,
   `READ_MEDIA_VISUAL_USER_SELECTED`
   → directive `tools:node="remove"` dans le manifeste : même si une
   bibliothèque ré-ajoute la permission, le merger Android la supprime.

Vérifié sur le manifeste réellement généré (`npx expo prebuild --platform android`) :

```xml
<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" tools:node="remove"/>
<uses-permission android:name="android.permission.READ_MEDIA_VIDEO" tools:node="remove"/>
<uses-permission android:name="android.permission.READ_MEDIA_AUDIO" tools:node="remove"/>
<uses-permission android:name="android.permission.READ_MEDIA_VISUAL_USER_SELECTED" tools:node="remove"/>
```

`WRITE_EXTERNAL_STORAGE` et `READ_EXTERNAL_STORAGE` (permissions legacy,
sans effet à partir d'Android 10) restent déclarés : ils sont requis pour
l'écriture dans la galerie sur Android 9 et antérieurs.

**Attention :** le manifeste fait partie du binaire → ce correctif nécessite
un **nouveau build**, pas une mise à jour OTA.

---

## Marche à suivre (sans nouveau build)

`Play Console` → `Tarteel` → `Tests et audits` / `Policy` → l'avertissement
sur les autorisations photos → **Répondre** au questionnaire, puis
**demander une validation**.

Trois cases du formulaire à remplir :

| Case | Réponse |
|---|---|
| L'app utilise-t-elle le sélecteur de photos Android ou un autre sélecteur système ? | **Non** — l'app n'a aucune fonctionnalité de sélection/import de photo. |
| Pourquoi l'app a-t-elle besoin de `READ_MEDIA_IMAGES` ? | Voir le message court ci-dessous. |
| Une vidéo est-elle utilisée ? | **Non** — aucune vidéo n'est lue ni écrite. |

---

## Message court — pour le champ du formulaire (FR)

> Tarteel n'accorde aucun accès en lecture à vos photos. La seule opération
> liée aux médias est l'enregistrement, à votre demande, de l'image de votre
> série dans votre galerie ; aucune photo ni vidéo n'est lue, affichée ni
> analysée, et cette autorisation n'est jamais demandée à l'utilisateur
> (aucun écran de permission n'apparaît). Elle figurait dans le manifeste
> parce que la bibliothèque d'enregistrement d'image que nous utilisons
> déclare par défaut les permissions de lecture ; nous l'avons retirée et
> l'avons bloquée, elle sera donc absente de la prochaine version.

## Message court — pour le champ du formulaire (EN)

> Tarteel never requests read access to your photos. The only media-related
> operation is saving, on demand, your streak image to your gallery; no photo
> or video is read, displayed or analysed, and the permission is never
> requested from the user (no permission prompt ever appears). It was
> declared in the manifest because the image-saving library we use declares
> the read permissions by default; we have removed and blocked it, so it will
> be absent from the next release.

---

## Message long — à coller dans la conversation avec le reviewer (FR)

> Bonjour,
>
> Merci pour ce signalement, et pardon pour la confusion.
>
> Tarteel n'accorde jamais l'accès en lecture à vos photos. La seule chose que
> l'application écrit dans votre galerie est l'image de votre série (la capture
> d'écran de l'écran de célébration), enregistrée uniquement quand vous
> touchez « Enregistrer dans mes photos ». Aucune photo ni vidéo de votre
> appareil n'est lue, affichée ni analysée par l'application, et l'application
> ne comporte aucune fonction de sélection ou d'import de photo — le
> sélecteur de photos Android n'a donc rien à remplacer ici.
>
> L'autorisation `READ_MEDIA_IMAGES` figurait néanmoins dans notre
> manifeste : elle provenait de la bibliothèque que nous utilisons pour
> enregistrer une image (et non pour lire la galerie), qui ajoute par défaut
> les permissions de lecture même lorsqu'elles ne sont pas utilisées. Comme
> elle n'est jamais demandée à l'utilisateur, aucun écran de permission
> n'a jamais été affiché et l'application n'a jamais pu accéder à vos
> photos.
>
> Nous avons de toute façon corrigé le fond : l'autorisation a été retirée de
> la configuration de l'application et bloquée explicitement, de sorte
> qu'aucune bibliothèque ne puisse la réintroduire. Elle sera donc absente
> de la prochaine version.
>
> Merci de votre aide et de votre compréhension.
>
> Cordialement,
> L'équipe Tarteel

## Message long (EN)

> Hello,
>
> Thank you for flagging this, and apologies for the confusion.
>
> Tarteel never requests read access to your photos. The only thing the app
> writes to your gallery is your streak image (a screenshot of the
> celebration screen), saved only when you tap "Save to my photos". No photo
> or video from your device is read, displayed or analysed by the app, and
> the app has no photo-picking or photo-importing feature at all — so there
> is nothing for the Android Photo Picker to replace here.
>
> `READ_MEDIA_IMAGES` was nevertheless declared in our manifest: it came from
> the library we use to save an image (not to read the gallery), which adds
> the read permissions by default even when they are unused. Since it is
> never requested from the user, no permission prompt has ever been shown
> and the app has never been able to access your photos.
>
> We have fixed the underlying issue anyway: the permission has been removed
> from the app configuration and explicitly blocked, so that no library can
> re-add it. It will therefore be absent from the next release.
>
> Kind regards,
> The Tarteel team

---

## Si Google refuse quand même

- Répondre avec les **faits** (jamais demandé, jamais utilisé, retiré du
  code) et demander une validation **avant** de resoumettre.
- Le correctif (`fix/android-read-media-permission`) reste prêt : dès qu'un
  build est possible, publier `eas build --profile production --platform android`
  et l'autorisation disparaît du manifeste.
