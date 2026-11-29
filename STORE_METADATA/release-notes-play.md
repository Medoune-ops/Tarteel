# Notes de version — Google Play Console

> Pour la fiche **Play Store** (Android). Limite Google Play : **500 caractères par
> langue** dans le champ « Notes de version ».
>
> **Règle Play (différente de l'App Store) :** Google interdit de mentionner une
> **autre plateforme** dans la fiche. Donc ici :
> - ✅ on peut (et on doit) parler de ce qui est propre à Android :
>   widgets sur l'écran d'accueil, notifications,Ecran verrouillé ;
> - ❌ on ne dit **jamais** « iOS », « iPhone », « App Store », « aussi sur iPhone ».
>
> Ne reprends surtout pas le texte de la fiche App Store tel quel : ce sont deux
> fiches indépendantes, pour deux plateformes.

---

## Texte 1 — FR (détaillé, ~394 car.)

```
• Nouveau lecteur Coran en plein écran, avec reprise de lecture.
• Widgets : série, semaine, rappel, mot du jour et heures de prière.
• Nouvelle section Hadiths : lecture par ressenti, recueils et favoris.
• Apprendre, Réviser et Ligues refaits, avec mode hors-ligne.
• Rappels de prière avec son et notifications poussées.
• Créateur d'avatar, nouveaux sons et Boussole de la Qibla stabilisée.
```

**English (matching, ~364 car.)**

```
• New full-screen Quran player with playback resume.
• Widgets: streak, week, reminder, word of the day and prayer times.
• New Hadiths section: reading by feeling, collections and favourites.
• Learn, Review and Leagues redesigned, with offline mode.
• Prayer reminders with sound and push notifications.
• Avatar creator, new sounds and a steadier Qibla compass.
```

---

## Texte 2 — FR (compact, ~350 car.)

```
• Nouveau lecteur Coran plein écran avec reprise de lecture.
• Widgets série, semaine, rappel, mot du jour et heures de prière.
• Section Hadiths : ressentiment, recueils et favoris.
• Apprendre, Réviser et Ligues refaits, mode hors-ligne.
• Rappels de prière sonorisés et notifications poussées.
• Créateur d'avatar, nouveaux sons, Qibla stabilisée.
```

**English (matching, ~328 car.)**

```
• New full-screen Quran player with playback resume.
• Streak, week, reminder, word of the day and prayer widgets.
• Hadiths section: feelings, collections and favourites.
• Learn, Review and Leagues redesigned, offline mode.
• Sound prayer reminders and push notifications.
• Avatar creator, new sounds, steadier Qibla compass.
```

---

## Variante « widgets » encore plus mise en avant (si tu veux pousser l'adoption des widgets)

> Les widgets sont le différenciateur Android de cette version : ils tournent
> sur l'écran d'accueil, sans ouvrir l'app.

**FR (~300 car.)**
```
• Widgets sur l'écran d'accueil : série, semaine, rappel, mot du jour et heures de prière.
• Nouveau lecteur Coran plein écran avec reprise de lecture.
• Section Hadiths : ressentiment, recueils et favoris.
• Écrans Apprendre, Réviser et Ligues refaits, mode hors-ligne.
• Rappels de prière sonorisés et notifications poussées.
```

**EN (~300 car.)**
```
• Home screen widgets: streak, week, reminder, word of the day and prayer times.
• New full-screen Quran player with playback resume.
• Hadiths section: feelings, collections and favourites.
• Learn, Review and Leagues redesigned, offline mode.
• Sound prayer reminders and push notifications.
```

---

## Ce qu'il ne faut pas écrire sur Play

| À éviter | Pourquoi |
|---|---|
| « iOS », « iPhone », « App Store » | Google interdit de référencer une autre plateforme dans la fiche |
| « Également disponible sur iPhone » | idem |
| « Version Android de Tarteel » | inutile et redondant : tout le monde est sur Android ici |
| Les noms de widgets internes (`w_streak_info`, `PrayerNextWidgetProvider`) | jargon technique, rien pour l'utilisateur |

## À noter

- Les **paiements** (Mobile Money) sont volontairement absents des notes : les
  mentionner attire l'attention de la revue Play sur les paiements hors Google
  Play Billing, sans nécessité. La fiche s'en charge si besoin.
- Si tu publies une **1.0.5** côté Play en même temps que tu resoumets
  l'iOS, ces notes peuvent servir aux deux — mais la fiche iOS doit rester
  sans mention d'Android (voir `whats-new-1.0.4.md`).
