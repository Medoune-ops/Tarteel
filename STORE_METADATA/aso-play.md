# ASO Google Play — Tarteel (com.tarteel.sn)

> Source de vérité des textes de la fiche Play Store.
> Limites Google Play : **Titre 30 car.** · **Courte description 80 car.** ·
> **Description complète 4000 car.** · 8 captures phone + 8 captures tablette.

---

## 1. Diagnostic — où on en est (relevé le 11/11/2026)

| Champ | Valeur actuelle | Verdict |
|---|---|---|
| Titre | `Tarteel.` | ❌ **8 caractères sur 30.** Le point final est perdu, aucun mot-clé. |
| Courte description | `Apprends le Coran autrement avec Tarteel.` | ⚠️ 41 car. sur 80 — la moitié de l'espace gâchée. |
| Description complète | 4 paragraphes FR/EN | ⚠️ Correcte mais **non structurée** (pas de listes, pas de mots-clés en tête). |
| Version publiée | **1.0.3 — mise à jour le 14 sept. 2026** | ❌ **2 mois de retard.** L'iOS est en 1.0.4 (11 nov.). |
| « Nouveautés » | `Bienvenue sur Tarteel ! Découvrez la toute première version…` | ❌ **Texte de lancement**, jamais mis à jour. |
| Note / avis | **Aucun avis, aucune note affichée** | ❌ Le signal #1 de Play est à zéro. |
| Téléchargements | `100+` | ❌ Volume anémique. |
| Catégorie | `Éducation` | ⚠️ Discutable (voir §5). |
| Traductions | FR / EN / AR / ES | ✅ Correct. Mais **« Nouveautés » n'existe qu'en FR** (la fiche EN affiche le français). |
| Confidentialité des données | « Aucune donnée partagée avec des tiers » | ⚠️ **À corriger** (voir §7) — risque de désactivation. |

### Le vrai problème n°1 : conflit de marque

Sur Play, une recherche « Tarteel » renvoie **« Tarteel: AI Quran Memorization »**
(Tarteel Inc., tarteel.ai) — **4,69 ★ / 123 936 avis**, en catégorie
`Livres et références`. Ton app s'appelle `Tarteel.` (DEXCHANGE GROUP).

Conséquence directe : **tu perds le trafic sur ton propre nom de marque**, et Play
te rattache à leur fiche dans les « apps similaires » (vérifié : ton listing affiche
déjà leur app dans le bloc « Similar apps » en EN). C'est la 1ʳᵉ cause de tes
« 100+ téléchargements » face à leurs 123 936 avis.

Deux leviers : **se différencier sur les mots-clés génériques** (§3, §4) et
**aligner la catégorie** sur la leur (§5).

### Le vrai problème n°2 : Play n'a pas de champ « mots-clés »

Contrairement à l'App Store (100 caractères de mots-clés), **Google Play n'en a
pas**. Tout le référencement passe par :

1. le **titre** (poids le plus fort),
2. la **courte description**,
3. la **description complète** (premières lignes = le plus important),
4. les **avis utilisateurs** (le champ le plus sous-estimé : Play indexe le
   texte des avis et le Displays dans la recherche).

Conséquence : il faut **répéter tes mots-clés** dans ces 4 endroits. C'est le
contraire de la logique « App Store ».

---

## 2. Titre (30 car. max)

> Le titre est le signal #1. Ne le gaspille pas sur une marque seule.
> Google autorise un mot-clé + marque, et **une seule** occurrence de la marque.

| # | Titre | Car. | Positionnement |
|---|---|---|---|
| **A** ⭐ | `Tarteel : Apprendre le Coran` | 28 | Marque + intention principale. **Recommandé.** |
| B | `Tarteel : Mémoriser le Coran` | 28 | Axe « hifz » (le concurrent utilise « Memorization »). |
| C | `Tarteel : Coran & Tajwid` | 23 | Plus court, plus de mots-clés descriptifs. |
| D | `Tarteel : Apprendre l'Islam` | 28 | Positionnement « islam » (pillage du contenu docs/hadiths). |

**EN (30 car. max)**

| # | Titre | Car. |
|---|---|---|
| **A** ⭐ | `Tarteel: Learn the Quran` | 24 |
| B | `Tarteel: Learn Quran & Tajwid` | 29 |
| C | `Tarteel: Learn Quran, Tajwid` | 29 |

**AR (30 car. max)**

```
تارتيل: تعلّم القرآن          (21)
تارتيل: القرآن والتجويد        (25)
```

> ⚠️ **Supprime le point final.** `Tarteel.` → `Tarteel`. Google tokenize
> « Tarteel. » en « tarteel » + « . » : le point est du bruit dans le titre.

---

## 3. Courte description (80 car. max)

C'est le **2ᵉ champ le plus fort** en référencement Play, et celui que tout le
monde oublie. Il s'affiche sous le titre dans les résultats de recherche.

**FR — A (74 car.)**
```
Apprends le Coran : tajwid par IA, sourates, prières, Qibla et hors-ligne.
```

**FR — B (81 car.) ⚠️ trop long, à tronquer**
```
Apprends le Coran en s'amusant : parcours guidé, tajwid par IA, Qibla et rappels.
```
→ Tronque à : `Apprends le Coran : parcours guidé, tajwid par IA, Qibla et rappels.` (74)

**EN — A (73 car.)**
```
Learn the Quran: AI tajwid, surahs, prayer times, Qibla and offline mode.
```

**EN — B (76 car.)**
```
Learn the Quran the fun way: guided lessons, AI tajwid, prayer times, Qibla.
```

**AR (74 car.)**
```
تعلّم القرآن مع تارتيل: دروس ذكية، تجويد بالذكاء الاصطناعي، مواقيت الصلاة.
```

### Mots-clés à placer (dans l'ordre de priorité)

| # | Mot-clé FR | EN | AR | Où |
|---|---|---|---|---|
| 1 | apprendre le coran | learn quran | تعلم القرآن | titre + courte desc |
| 2 | mémoriser le coran | quran memorization | حفظ القرآن | description |
| 3 | tajwid | tajwid | تجويد | courte desc |
| 4 | sourates / récitation | surah / recitation | سور / تلاوة | description |
| 5 | heures de prière / prières | prayer times | مواقيت الصلاة | courte desc |
| 6 | qibla | qibla | قبله | courte desc |
| 7 | coran hors-ligne | offline quran | قران بدون إنترنت | description |
| 8 | alphabet arabe | learn arabic alphabet | alphabet عربي | description |
| 9 | réviser / répétition espacée | flashcard / spaced repetition | مراجعة | description |
| 10 | hijab / hijab ? | — | — | non pertinent ici |

> ⚠️ Ne pas mettre « app Coran gratuit », « Quran offline PDF », « tasbeeh » :
> hors périmètre, et le mot-clé « tasbeeh » est revendiqué par d'autres éditeurs.

---

## 4. Description complète (4000 car. max)

**Structure qui classe** : première phrase = réponse à la requête, puis listes
à puces (Play indexe les puces), puis les mots-clés dans le corps.

### FR — Version recommandée

```
Apprends le Coran en s'amusant : parcours guidé, tajwid corrigé par IA, sourates entières, heures de prière, Qibla et révision espacée.

▸ APPRENDRE, SOURATE APRÈS SOURATE
Un parcours progressif : l'alphabet arabe d'abord, puis les sourates courtes du Juz Amma, en remontant vers Al-Baqara. Chaque étape combine écoute, répétition, test écrit et récitation notée.

▸ TAJVID CORRIGÉ PAR IA
Récite dans le micro, l'intelligence artificielle transcrit et compare mot à mot avec le verset attendu. Écoute la bonne prononciation à côté de la tienne.

▸ RÉPÉTITION ESPACÉE INTELLIGENTE
Le système SM-2 programme le moment exact où chaque verset revient. Tu révises ce que tu vas oublier, pas ce que tu sais déjà.

▸ CORAN ENTIER, HORS-LIGNE
Les 114 sourates avec les récitations de Sheikh Sudais, téléchargeables pour écouter sans connexion. Progresse hors ligne, où que tu sois.

▸ HEURES DE PRIÈRE ET QIBLA
Les horaires de prière calculés sur ton téléphone, le rappel sonore à l'heure exacte, et la boussole de la Qibla pour l'angle de prière.

▸ LES PILIERS DE L'ISLAM
Les cinq piliers, les ablutions, les invocations, les 99 noms d'Allah et les prophètes, expliqués simplement.

▸ UNE HABITUDE QUI TIENT
La série quotidienne, les ligues entre apprenants, les badges, les trophées. Ton écran de verrouillage affiche ton nom du jour.

▸ WIDGETS ET ÉCRAN VERROUILLÉ
Série, semaine, rappel, mot du jour et heures de prière directement sur ton écran d'accueil. L'application se met à jour toute seule, sans l'ouvrir.
```

### EN — Version recommandée

```
Learn the Quran the fun way: guided lessons, AI-corrected tajwid, full surahs, prayer times, Qibla and spaced repetition.

▸ LEARN, SURAH BY SURAH
A progressive path: the Arabic alphabet first, then the short surahs of Juz Amma, working your way back to Al-Baqarah. Every step mixes listening, repetition, written tests and scored recitation.

▸ AI-CORRECTED TAJWID
Recite into the microphone and the AI transcribes you, comparing word by word with the expected verse. Hear the correct pronunciation next to your own.

▸ SMART SPACED REPETITION
The SM-2 system schedules each verse for the exact moment you would forget it. You review what you're about to lose, not what you already know.

▸ THE WHOLE QURAN, OFFLINE
All 114 surahs with Sheikh Sudais recitations, downloadable to listen without a connection. Keep learning wherever you are.

▸ PRAYER TIMES AND QIBLA
Prayer times calculated on your phone, an audio reminder at the exact hour, and the Qibla compass for your prayer direction.

▸ THE PILLARS OF ISLAM
The five pillars, wudu, duas, the 99 names of Allah and the prophets, explained simply.

▸ A HABIT THAT STICKS
Your daily streak, leagues with other learners, badges, and the name of the day on your lock screen.

▸ WIDGETS AND LOCK SCREEN
Streak, week, reminder, word of the day and prayer times right on your home screen. It updates on its own, without opening the app.
```

### AR — Version recommandée

```
تعلّم القرآن مع تارتيل: دروس ذكية، تجويد مصحّح بالذكاء الاصطناعي، سور كاملة، مواقيت الصلاة، القبلة، ومراجعة موزّعة على الوقت.

▸ تعلّم سورة بعد سورة
مسار تدريجي: أولًا الأبجدية العربية، ثم سور جزء عمّ القصيرة، ثم سور أطول. كل خطوة تجمع الاستماع والتكرار والاختبار الكتابي والتلاوة المصحّحة.

▸ تجويد مصحّح بالذكاء الاصطناعي
تنطق في الميكروفون، فيقوم الذكاء الاصطناعي بنقل كلامك ومقارنته كلمة بكلمة بالآية المطلوبة. استمع للنطق الصحيح بجانب صوتك.

▸ مراجعة موزّعة على الوقت
نظام SM-2 يبرمج موعد عودة كل آية بالضبط في اللحظة التي ستنساها فيها. تراجع ما ستنسى، لا ما تعرفه.

▸ القرآن كاملًا، بدون إنترنت
السور الـ114 مع تلاوات الشيخ سُديس، قابلة للتحميل للاستماع بدون اتصال. تعلّم في أي مكان.

▸ مواقيت الصلاة والقبلة
مواقيت الصلاة محسوبة على هاتفك، وتنبيه صوتي في الوقت المحدد، وبوصلة القبلة لتعرف اتجاه صلاتك.

▸ أركان الإسلام
الأركان الخمسة، والوضوء، والأدعية، وأسماء الله الحسنى، والأنبياء، مشروحة ببساطة.

▸ Widgets وشاشة القفل
سلسلة الأيام، والأسبوع، والتذكير، واسم اليوم، ومواقيت الصلاة على شاشتك الرئيسية.
```
*(la version arabe doit être relue par un locuteur natif avant publication — les termes coraniques exigent un niveau de langue précis)*

---

## 5. Catégorie — le levier le plus sous-estimé

Tu es en `Éducation`. Le concurrent **Tarteel Inc.** est en
**`Livres et références`** (`BOOKS_AND_REFERENCE`), avec 123 936 avis.

Pourquoi c'est important : le trafic d'une app Coran vient majoritairement de
recherches **de contenu** (« coran », « sourate al-kahf », « quran offline »),
pas de recherches **d'apprentissage** (« learn quran »). Or `Livres et
références` capte le premier trafic, `Éducation` le second — et `Éducation`
est la catégorie la plus saturée de Play Store.

**Recommandation : passer en `Livres et références`.**
Play permet de changer de catégorie (mais **une seule fois par an** environ, et
le changement est définitif sur l'ASO) : décide avant la prochaine mise à jour
majeure.

> Alternative conservatrice : rester en Éducation mais **rajouter** `Livres et
> références` comme catégorie secondaire (Play ne l'autorise que pour les apps
> de jeux, pas pour l'Éducation — donc dans ton cas, c'est l'un ou l'autre).

---

## 6. Avis et notes — le signal #1 sur Play

**Tu n'as aujourd'hui aucun avis sur Play.** C'est le blocage principal : sans
note, Play ne te classe pas, et l'utilisateur ne télécharge pas.

Le code contient déjà le mécanisme (`store/reviewPromptStore.ts`) :
- garde-fou : **5 leçons terminées** + **48 h** depuis la 1ʳᵉ ouverture,
- 120 jours avant de re-demander après un refus,
- popup native (`expo-store-review`) après une pré-question à nous.

**Ce qui est déjà bon.** Ce qu'il faut faire :

1. **Publier la popup native sur Play.** `expo-store-review` appelle l'API
   Google Play In-App Review, qui est **distincte** de l'API Apple et **ne
   dépend pas** de la version de l'app installée. Elle fonctionne dès le
   premier jour d'installation, sans passer par la popup manuelle.
2. **Baisser le délai de 48 h → 24 h** et **5 leçons → 3 leçons.** La popup
   native a un budget d'affichage bien plus large que la popup manuelle ; 48 h
   + 5 leçons filtre trop.
3. **Répondre à 100 % des avis** (Play bonus les répondus, et la réponse
   remonte dans le résultat de recherche).
4. **Objectif : 50 avis en 3 mois.** C'est le seuil où Play commence à afficher
   la note et à classer l'app.

### Mots-clés dans les avis (astuce Play)

Play indexe **le texte des avis**. Demander à tes utilisateurs d'écrire des
avis contenant tes mots-clés est **explicitement autorisé** par Google (c'est
la seule surface où tu peux contrôler le texte) — mais Google interdit de
demander un avis 5 étoiles ou d'impliquer un incentive. Formulation sûre :

> « Si tu aimes Tarteel, un avis qui mentionne une sourate ou une fonctionnalité
> que tu utilises nous aide énormément. »

### Le levier « Landes » (only) à activer côté Play Console

`Play Console → Paramètres de l'application → Boutique Play → Pays et
profils → Gérer les notes et les avis → **Demander des notes et des avis**`.
Activer « **Envoyer automatiquement une demande** ». C'est le canal le plus
efficace et il ne coûte rien.

---

## 7. Confidentialité des données — risque de suppression

Ta fiche déclare : **« Aucune donnée partagée avec des tiers »** tout en
collectant « Informations personnelles, Messages et Activité dans l'application ».

Or l'app partage effectivement des données avec des tiers :
- **DexPay** (paiement Mobile Money) et **Stripe** (carte bancaire),
- **Firebase / FCM** (notifications push),
- ton **backend** (hébergement hors Google).

Google **audite** cette déclaration. Une déclaration fausse peut entraîner la
**suppression de la fiche ou le retrait de l'app**. Deux options :

- **Court terme** : corriger la déclaration pour déclarer le partage avec
  DexPay, Stripe et Firebase (et supprimer « Aucune donnée partagée avec des
  tiers »).
- **Idéal** : faire valider la déclaration par un responsable de la
  protection des données et la remplir avec précision.

⚠️ Point connexe : la fiche App Store dit « **Données non collectées** », ce qui
est manifestement faux (compte, XP, série…). Même risque côté Apple.

---

## 8. Traductions — correctif à faire

Sur Play, la fiche existe en **FR / EN / AR / ES** ✅, mais :

- Le champ **« Nouveautés » n'existe qu'en FR** → les visiteurs EN voient le
  français. À compléter en EN/AR/ES.
- L'**ES** n'existe pas sur l'App Store (alors qu'elle existe sur Play) :
  l'inverse est à corriger.
- L'App Store ne déclare qu'une langue (**EN**) alors que la fiche est en
  français → vérifier les localisations App Store Connect.

Cible prioritaire pour la croissance : **AR** (Égypte, Arabie, Maghreb,
Sénégal, Mauritanie), puis **EN**, puis **ES**, puis **PT-BR**, **TR**, **ID**.

---

## 9. Fiches « personnalisées » Play (le levier Play le plus puissant)

`Play Console → Paramètres de l'application → Boutique Play → Fiches
personnalisées`. Tu peux créer des fiches **différentes par pays** et **par
audience**. Exemples :

| Fiche | Titre | Courte description | Pays |
|---|---|---|---|
| **FR-Afrique** | `Tarteel : Apprendre le Coran` | `Le Coran, les prières et le tajwid. En français, pour le Sénégal et l'Afrique de l'Ouest.` | SN, CI, ML, BF, NE, TG, BJ, GN |
| **AR-Maghreb** | `تارتيل: تعلّم القرآن` | `القرآن والتجويد ومواقيت الصلاة. بالعربية.` | MA, DZ, TN, LY, MR |
| **EN-Diaspora** | `Tarteel: Learn the Quran` | `Quran memorization, AI tajwid and prayer times. For Muslims in the UK, US, Canada and France.` | GB, US, CA, FR |
| **AR-Golfe** | `تارتيل: تعلّم القرآن` | `تعلّم القرآن بالتجويد بالذكاء الاصطناعي. مجاني.` | SA, AE, KW, QA, BH, OM |

Tu peux aussi cibler par **audience** (non-installeurs, « visiteurs des pages
similaires », etc.).

---

## 10. Captures d'écran — ordre et contenu

Play affiche **8 captures phone** + **8 tablette**. Les 3 premières déterminent le taux
de clic. Ordre recommandé (Android = widgets + hors-ligne en tête) :

| # | Capture | Texte incrusté | Argument |
|---|---|---|---|
| 1 | Widgets série + semaine | « Ta série sur l'écran d'accueil » | différenciateur Android |
| 2 | Lecteur Coran plein écran | « 114 sourates, avec les récitations » | bibliothèque |
| 3 | Écran Qibla / prières | « Les heures de prière, la Qibla » | utilité quotidienne |
| 4 | Tajwid — micro + score | « Ton tajwid corrigé par l'IA » | différenciateur fort |
| 5 | Parcours / section | « Un parcours progressif » | pédagogie |
| 6 | Ligues / podiums | « Progresse avec d'autres » | social |
| 7 | Mode hors-ligne | « Écoute sans connexion » | argument réseau faible (Africa) |
| 8 | 99 noms / hadiths | « Les piliers et les invocations » | largeur de contenu |

> Les captures currentes datent du **14 sept.** : elles montrent l'app d'avant
> la refonte. **À refaire depuis le build actuel**, c'est aussi l'un des
> leviers de conversion les plus rapides.

---

## 11. Plan d'action — ordre d'exécution

### Semaine 1 (impact immédiat, sans build)
1. Corriger la fiche Play : **titre** (sans point), **courte description**,
   **description complète** (versions §2/§3/§4), FR + EN + AR.
2. Remplacer les **« Nouveautés »** par le texte de `release-notes-play.md`,
   et **le décliner en EN/AR/ES**.
3. Activer la **demande automatique d'avis** dans Play Console.
4. **Corriger la déclaration « Confidentialité des données »** (§7) — risque de
   désactivation.
5. Mettre à jour la **politique de confidentialité** et vérifier qu'elle est
   bien liée depuis la fiche (site `tarteel.sn`).

### Semaine 2 (nécessite un build)
6. **Publier le build Android 1.0.4** — Play est en 1.0.3 depuis septembre !
   Un update fraîche déclenche un regain d'indexation.
7. Baisser les garde-fous de la demande d'avis : 48 h → 24 h, 5 leçons → 3.
8. Refaire les **8 captures** depuis le build actuel.

### Semaine 3-4
9. Créer les **fiches personnalisées** par pays (§9).
10. Activer les **expériences sur les fiches** (Play Console → *Fiches de la
    boutique Play → Expériences sur les fiches*) : test A/B du titre et de la
    première capture contre 50 % du trafic. **Seul moyen de savoir objectivement
    quel titre convertit le mieux.**
11. Décider du **changement de catégorie** vers `Livres et références` (§5).

### Continu
12. Répondre à **100 %** des avis, avec le mot-clé dans la réponse.
13. Faire la même correction de fiche **sur l'App Store** (titre App Store =
    « Tarteel. » + sous-titre « Apprentissage du Coran » — le sous-titre peut
    porter 2 mots-clés de plus).

---

## 12. Le point que personne ne te dira : la marque

Ton nom de marque `Tarteel` est **déjà pris** sur Play par Tarteel Inc.
(`tarteel.ai`, 123 936 avis, 4,69 ★). Ce n'est pas gérable en ASO : c'est un
conflit de marque.

Options réalistes :
- **Assumer et differentiates** : ne pas lutter sur « Tarteel » seul mais sur
  « Tarteel + [mot-clé] », et gardener « Tarteel » comme marque de familiarity
  (SEO de marque est plus fort à long terme que le volume d'avis).
- **Changer de marque sur Play** : possible une seule fois, et irréversible
  pour le référencement (perte totale de l'historique d'installations et des
  avis). **À ne faire que si tu changes aussi de marque partout.**
- **Déposer la marque** (OMPIC / pays) si tu comptes aller loin — c'est long.

Consulte un juriste spécialisé en propriété intellectuelle avant de choisir : le risque de
confusion entre deux appsappelées Tarteel dans le même Rayon (Livres et
références) est réel.

---

## Fichiers liés

| Fichier | Contenu |
|---|---|
| `release-notes-play.md` | Textes « Nouveautés » pour Play (FR + EN) |
| `whats-new-1.0.4.md` | Textes « Nouveautés » pour l'App Store (sans mention d'Android) |
| `reponse-app-review-2.3.10.md` | Réponse au refus Apple du 10/11/2026 |
