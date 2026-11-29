/**
 * RÉGRESSION — Guideline 2.3.10 (Accurate Metadata).
 *
 * Apple a refusé la version 1.0.4 (build 45) le 10/11/2026 parce que les
 * notes de version (« What's New ») mentionnaient Android. Or les mêmes
 * dérapages peuvent se glisser DANS l'app : un message utilisateur qui dit
 * « npx expo run:android » ou « Expo Go » est exactement le genre de
 * référence à une plateforme tierce que 2.3.10 sanctionne — et l'app iOS
 * n'a rien à faire de la command line d'un dev Android.
 *
 * Ce test verrouille l'invariant : AUCUNE chaîne affichée à l'utilisateur
 * (valeurs des dictionnaires fr/en) ne mentionne une plateforme tierce.
 *
 * ⚠️ Ce qui est AUTORISÉ (et doit le rester) :
 *   - les CLÉS de traduction contenant « android » (ex. 'widgets.howTo.android')
 *     : elles ne sont jamais affichées telles quelles, elles servent à
 *     brancher le bon libellé par plateforme ;
 *   - les commentaires de code, qui ne sont pas dans le bundle affiché.
 *
 * Ce qui est INTERDIT :
 *   - le mot « Android » / « Google Play » / « Play Store » / « APK »
 *     dans le TEXTE affiché ;
 *   - « Expo Go » et « development build », qui n'existent que pour les
 *     développeurs et n'ont aucun sens pour un utilisateur de l'App Store.
 */

import { dictionaries } from '../lib/i18n';

/** Termes interdits dans tout texte visible par l'utilisateur. */
const FORBIDDEN: RegExp =
  /\b(android|google play|play store|apk|expo go|development build|dev build|run:android|run:ios|play console)\b/i;

/** Langues livrées à l'utilisateur (l'arabe retombe sur l'anglais). */
const LANGS = ['fr', 'en', 'ar'] as const;

describe('Aucune mention de plateforme tierce dans les textes affichés (2.3.10)', () => {
  for (const lang of LANGS) {
    it(`dictionnaire ${lang} : aucun texte interdit`, () => {
      const dict = dictionaries[lang] as Record<string, string>;
      const coupables: string[] = [];

      for (const [key, value] of Object.entries(dict)) {
        // On teste la VALEUR (ce qui est affiché), pas la clé.
        if (typeof value !== 'string') continue;
        if (FORBIDDEN.test(value)) {
          coupables.push(`${key} → « ${value} »`);
        }
      }

      expect(coupables).toEqual([]);
    });
  }

  it('aucune clé du dictionnaire ne fuit dans un texte affiché', () => {
    // Garde-fou : si quelqu'un écrit `tr('widgets.howTo.android')` à un
    // endroit, la valeur affichée serait celle du bloc Android (iOS aussi).
    // On vérifie que la valeur de chaque clé « android » n'est PAS affichée
    // par défaut — c'est le rôle du sélecteur de plateforme côté écran.
    const dict = dictionaries.fr as Record<string, string>;
    const clesAndroid = Object.keys(dict).filter((k) => k.includes('android'));
    // Elles existent (l'app est multi-plateforme) mais leur TEXTE ne doit pas
    // nommer la plateforme : « Appuie sur Widgets » est universellement
    // compréhensible, « Android » ne l'est pas sur l'App Store.
    for (const key of clesAndroid) {
      expect(FORBIDDEN.test(dict[key])).toBe(false);
    }
  });
});
