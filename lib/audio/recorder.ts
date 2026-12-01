/**
 * Enregistrement micro — helpers autour d'expo-audio (SDK 54).
 *
 * Les écrans utilisent le hook `useAudioRecorder(RecordingPresets.HIGH_QUALITY)`
 * d'expo-audio directement ; ce module centralise ce qui est partagé :
 *
 *  - la demande de permission micro (avec message si refusée) ;
 *  - la bascule du mode audio : iOS exige `allowsRecording: true` pour
 *    enregistrer, mais ce mode baisse le volume de lecture — il faut donc
 *    le désactiver dès qu'on a fini (sinon les récitations audio de l'app
 *    deviennent quasi inaudibles).
 */
import { AudioModule } from 'expo-audio';
import { applyRecordingAudioMode, restorePlaybackAudioMode } from '../../constants/audioSession';

/** Demande (si besoin) la permission micro. true si accordée. */
export async function ensureMicPermission(): Promise<boolean> {
  try {
    const status = await AudioModule.requestRecordingPermissionsAsync();
    return status.granted;
  } catch (e) {
    // Un refus utilisateur normal renvoie granted:false SANS lever — arriver
    // ici signale un vrai problème (module natif, permission mal déclarée…).
    console.error('[audio] requestRecordingPermissionsAsync a échoué :', e);
    return false;
  }
}

/** À appeler AVANT recorder.record() — active la session d'enregistrement. */
export async function enterRecordingMode(): Promise<void> {
  await applyRecordingAudioMode();
}

/** À appeler APRÈS l'enregistrement — rétablit le mode lecture normal complet. */
export async function exitRecordingMode(): Promise<void> {
  await restorePlaybackAudioMode();
}
