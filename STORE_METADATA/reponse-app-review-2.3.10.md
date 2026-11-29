# Réponse à Apple — Guideline 2.3.10 (rejet du 10 novembre 2026)

**Submission ID :** 2228c358-1db2-4ce3-8f10-4ae9cb41da96
**Version :** 1.0.4 (build 45)
**Motif :** 2.3.10 — Accurate Metadata → le texte « Nouveautés » mentionnait Android.

---

## Étape 1 — Corriger la fiche (App Store Connect)

`App Store Connect` → `Mes apps` → `Tarteel` → `Version 1.0.4` → `Informations sur la version`
→ champ **« Nouveautés / What's This Version About? »** (par langue : fr-FR, en-US, …).

1. Remplacer par le texte de `whats-new-1.0.4.md` (section « Français » et « English »).
2. **Enregistrer** puis **« Soumettre à l'examen »** en conservant le build 45.
   → *Aucun nouveau build n'est nécessaire* : le rejet porte sur la metadata, pas sur le binaire.
3. Vérifier aussi, dans la même fiche, qu'aucun autre champ ne mentionne Android :
   - Description (par langue)
   - Texte promotionnel
   - Mots-clés
   - Notes de version / « Nouveautés » des **autres** langues
   - Informations de révision (démo, notes)
   - Nom de l'app, sous-titre, URL de support, URL marketing
4. Passer en **Version 1.0.5** uniquement si tu as d'autres changements à publier.

## Étape 2 — Répondre à App Review

Coller ce message dans la conversation de refus, puis **« Résoudre » / « Resubmit »**.

---

## Message à envoyer (FR)

> Bonjour,
>
> Merci pour ce retour, et désolé pour la confusion.
>
> Vous avez raison : le texte « Nouveautés » de la version 1.0.4 mentionnait Android. C'était une erreur de rédaction de notre part — nous avons publié des notes de version communes à plusieurs plateformes, alors que cette fiche concerne uniquement l'app iOS.
>
> Nous avons corrigé la fiche App Store Connect : le champ « Nouveautés » a été réécrit en français et en anglais, sans aucune référence à Android, au Google Play ou à une autre plateforme tierce. Les notes décrivent désormais uniquement les fonctionnalités disponibles dans l'app sur iPhone : refonte des écrans Apprendre / Réviser / Ligues, nouveau lecteur Coran en plein écran, section Hadiths, rappels de prière sonores, widgets (Série, Semaine, Rappel, Mot du jour, Heures de prière), créateur d'avatar, nouveaux sons et Boussole de la Qibla stabilisée.
>
> Nous avons également passé en revue les autres champs de la fiche (description, texte promotionnel, mots-clés et toutes les langues) pour vérifier qu'aucune mention d'Android n'y figurait plus.
>
> Aucun changement de code n'est nécessaire : le binaire soumis (build 45) est inchangé, seule la metadata a été mise à jour. Nous resoumettons la version 1.0.4 (build 45) avec la fiche corrigée.
>
> Pour information : cette fiche concerne uniquement l'app iOS, et les notes de version ont été rédigées à partir des fonctionnalités réellement disponibles dans l'app sur iPhone.
>
> Merci de votre aide et de votre compréhension.
>
> Cordialement,
> L'équipe Tarteel

---

## Message court (EN, si le reviewer préfère l'anglais)

> Hello,
>
> Thank you for the feedback — you are right, the 1.0.4 release notes mentioned Android. This was a writing mistake on our side: we reused release notes written for multiple platforms, while this listing only covers the iOS app.
>
> We have updated the App Store Connect metadata. The "What's New" text has been rewritten in French and English with all Android, Google Play and third-party platform references removed. The notes now only describe features available in the iOS app: redesigned Learn / Review / Leagues screens, the new full-screen Quran player, the Hadiths section, audio prayer reminders, widgets (Streak, My Week, Reminder, Word of the Day, Prayer Times), the avatar creator, new sounds and a steadier Qibla compass.
>
> We also reviewed the remaining listing fields (description, promotional text, keywords and every localisation) and confirmed no Android references remain.
>
> No code change is required: the submitted binary (build 45) is unchanged, only the metadata was corrected. We are resubmitting version 1.0.4 (build 45) with the updated listing.
>
> Kind regards,
> The Tarteel team

---

## Si Apple refuse quand même (2e tour)

Ne pas contester. Répondre en faits, court, et demander une validation **avant** de resoumettre :

> Nous comprenons la règle et l'appliquons : aucune plateforme tierce ne sera mentionnée dans les notes de version.
>
> Avant de resoumettre, nous vous demandons de bien vouloir nous confirmer que le texte suivant convient. Nous ne le publierons pas tant que vous ne l'aurez pas validé :
>
> « Apprendre, Réviser et Ligues refaits · nouvelle Écoute du Coran en plein écran · section Hadiths · rappels de prière sonores · widgets Série, Semaine, Rappel, Mot du jour et Prières · créateur d'avatar · nouveaux sons · Qibla stabilisée · mode hors-ligne. »
>
> Merci d'avance.

Si le 2e tour échoue encore : notes **extrêmement minimales** (3–5 fonctionnalités, aucune plateforme, aucun détail technique) et nouvelle version (`1.0.5`) pour repartir d'une fiche propre.
