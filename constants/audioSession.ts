/**
 * Modes audio partagés — source unique pour éviter les resets partiels.
 *
 * IMPORTANT: toujours passer un objet COMPLET à setAudioModeAsync.
 * expo-audio 1.1.1 (iOS) décode AudioMode avec des defaults Record Swift:
 *   playsInSilentMode=false, interruptionMode=.mixWithOthers,
 *   allowsRecording=false, shouldPlayInBackground=false.
 * Un appel partiel écrase donc silencieusement le mode lecture/corant.
 */
import { setAudioModeAsync, setIsAudioActiveAsync } from 'expo-audio';
import { audioLog, audioWarn } from '../lib/audio/audioDebug';

export const PLAYBACK_AUDIO_MODE = {
  playsInSilentMode: true,
  shouldPlayInBackground: true,
  interruptionMode: 'duckOthers' as const,
  allowsRecording: false,
  shouldRouteThroughEarpiece: false,
};

export const RECORDING_AUDIO_MODE = {
  playsInSilentMode: true,
  shouldPlayInBackground: false,
  interruptionMode: 'doNotMix' as const,
  allowsRecording: true,
  shouldRouteThroughEarpiece: false,
};

let playbackModeApplied = false;

/** Applique le mode lecture complet. Idempotent sauf force=true. */
export async function applyPlaybackAudioMode(force = false): Promise<void> {
  if (playbackModeApplied && !force) {
    audioLog('[audio] applyPlaybackAudioMode: skip (déjà appliqué)');
    return;
  }
  try {
    await setAudioModeAsync(PLAYBACK_AUDIO_MODE);
    playbackModeApplied = true;
    audioLog('[audio] applyPlaybackAudioMode: OK', PLAYBACK_AUDIO_MODE);
  } catch (e) {
    playbackModeApplied = false;
    audioWarn('[audio] setAudioModeAsync (playback) a échoué :', e);
  }
  try {
    await setIsAudioActiveAsync(true);
    audioLog('[audio] setIsAudioActiveAsync(true): OK');
  } catch (e) {
    audioWarn('[audio] setIsAudioActiveAsync(true) a échoué :', e);
  }
}

/** Applique le mode enregistrement complet. */
export async function applyRecordingAudioMode(): Promise<void> {
  playbackModeApplied = false;
  try {
    await setAudioModeAsync(RECORDING_AUDIO_MODE);
  } catch (e) {
    console.warn('[audio] setAudioModeAsync (recording) a échoué :', e);
  }
}

/** Après enregistrement, restaure le mode lecture complet. */
export async function restorePlaybackAudioMode(): Promise<void> {
  playbackModeApplied = false;
  await applyPlaybackAudioMode(true);
}

/** Invalide le cache local (utile si un autre module a changé le mode). */
export function invalidatePlaybackAudioMode(): void {
  playbackModeApplied = false;
}
