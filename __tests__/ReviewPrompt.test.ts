/**
 * Garde-fous de la demande de note sur les stores.
 *
 * Cette logique mérite des tests parce qu'elle est impossible à vérifier à la
 * main : la popup native ne s'affiche ni en Expo Go, ni sur simulateur, ni sur
 * TestFlight, ne renvoie aucun retour, et les quotas des stores (Apple ~3 par
 * an et par utilisateur) se comptent en MOIS. Une régression ici ne se verrait
 * donc qu'en production, sous la forme d'utilisateurs sollicités trop tôt ou
 * trop souvent — et d'occasions de notation gaspillées.
 */
import {
  useReviewPromptStore,
  MIN_APP_OPENS_BEFORE_PROMPT,
  RETRY_AFTER_DECLINE_MS,
} from '../store/reviewPromptStore';

/** Remet le store dans l'état d'une installation neuve. */
function resetStore() {
  useReviewPromptStore.setState({
    firstSeenAt: null,
    appOpens: 0,
    lastPromptedAt: null,
    hasRated: false,
    visible: false,
  });
}

/** Place le store dans l'état « tous les garde-fous sont franchis ». */
function makeEligible() {
  useReviewPromptStore.setState({
    appOpens: MIN_APP_OPENS_BEFORE_PROMPT,
    lastPromptedAt: null,
    hasRated: false,
  });
}

beforeEach(resetStore);

describe('canPrompt (garde-fous avant de demander une note)', () => {
  it("accepte dès que l'utilisateur a ouvert l'app au moins 2 fois", () => {
    makeEligible();
    expect(useReviewPromptStore.getState().canPrompt()).toBe(true);
  });

  it("refuse si l'utilisateur n'a ouvert l'app qu'une seule fois", () => {
    makeEligible();
    useReviewPromptStore.setState({ appOpens: MIN_APP_OPENS_BEFORE_PROMPT - 1 });
    expect(useReviewPromptStore.getState().canPrompt()).toBe(false);
  });

  it('ne redemande JAMAIS à quelqu’un qui a déjà noté', () => {
    makeEligible();
    useReviewPromptStore.getState().markRated();
    // Même très longtemps après, et quel que soit le nombre d'ouvertures.
    useReviewPromptStore.setState({
      appOpens: 500,
      lastPromptedAt: Date.now() - 10 * RETRY_AFTER_DECLINE_MS,
    });
    expect(useReviewPromptStore.getState().canPrompt()).toBe(false);
  });

  it('attend 30 jours avant de re-proposer après un refus', () => {
    makeEligible();
    useReviewPromptStore.getState().markDeclined();
    expect(useReviewPromptStore.getState().canPrompt()).toBe(false);

    // Un jour avant l'échéance : toujours non.
    useReviewPromptStore.setState({ lastPromptedAt: Date.now() - RETRY_AFTER_DECLINE_MS + 24 * 60 * 60 * 1000 });
    expect(useReviewPromptStore.getState().canPrompt()).toBe(false);

    // Passé le délai : on peut redemander.
    useReviewPromptStore.setState({ lastPromptedAt: Date.now() - RETRY_AFTER_DECLINE_MS - 1000 });
    expect(useReviewPromptStore.getState().canPrompt()).toBe(true);
  });

  it('bloque une 2e demande juste après une 1re restée sans réponse', () => {
    makeEligible();
    // show() horodate la demande : un dismiss sans répondre ne doit pas
    // permettre de reproposer la modale à la leçon suivante.
    useReviewPromptStore.getState().show();
    useReviewPromptStore.getState().hide();
    expect(useReviewPromptStore.getState().canPrompt()).toBe(false);
  });
});

describe('recordAppOpen', () => {
  it("compte les ouvertures d'app cumulativement", () => {
    const { recordAppOpen } = useReviewPromptStore.getState();
    recordAppOpen();
    recordAppOpen();
    expect(useReviewPromptStore.getState().appOpens).toBe(2);
  });

  it('amorce firstSeenAt à la première ouverture sans la repousser ensuite', () => {
    const { recordAppOpen } = useReviewPromptStore.getState();
    recordAppOpen();
    const first = useReviewPromptStore.getState().firstSeenAt;
    expect(first).not.toBeNull();

    recordAppOpen();
    expect(useReviewPromptStore.getState().firstSeenAt).toBe(first);
    expect(useReviewPromptStore.getState().appOpens).toBe(2);
  });
});

describe('réponses de la pré-question', () => {
  it('« oui » ferme la modale et marque comme noté', () => {
    makeEligible();
    useReviewPromptStore.getState().show();
    useReviewPromptStore.getState().markRated();
    const s = useReviewPromptStore.getState();
    expect(s.visible).toBe(false);
    expect(s.hasRated).toBe(true);
  });

  it('« pas trop » ferme la modale sans marquer comme noté', () => {
    makeEligible();
    useReviewPromptStore.getState().show();
    useReviewPromptStore.getState().markDeclined();
    const s = useReviewPromptStore.getState();
    expect(s.visible).toBe(false);
    expect(s.hasRated).toBe(false);
  });
});
