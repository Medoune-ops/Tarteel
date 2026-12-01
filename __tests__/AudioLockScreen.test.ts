/**
 * Contrat de la carte média de l'écran verrouillé (constants/audioPlayer.ts).
 *
 * iOS: la session lock screen est réactivée à chaque publication (resync
 *      Now Playing / Control Center si le système la perd).
 * Android: activation une fois, puis updateLockScreenMetadata pour éviter
 *      le clignotement MediaSession.
 */

// audioDownload tire toute la couche API (donc expo-router) : hors sujet ici.
jest.mock('../constants/audioDownload', () => ({
  localSudaisPath: (n: number) => `/tmp/${n}.mp3`,
}));

const SOURATES = [
  { numero: 1, nom: 'Al-Fatiha', nomArabe: 'الفاتحة' },
  { numero: 2, nom: 'Al-Baqara', nomArabe: 'البقرة' },
];
const RECITER = { id: 'basit', nom: 'Abdul Basit', baseUrl: 'https://example.test/basit/' };

function setPlatform(os: 'ios' | 'android') {
  const { Platform } = require('react-native');
  Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
}

function setup(os: 'ios' | 'android' = 'ios') {
  jest.resetModules();
  setPlatform(os);
  const expoAudio = require('expo-audio') as {
    createAudioPlayer: jest.Mock;
    setIsAudioActiveAsync: jest.Mock;
  };
  const audio = require('../constants/audioPlayer') as typeof import('../constants/audioPlayer');
  return {
    audio,
    expoAudio,
    player: () => expoAudio.createAudioPlayer.mock.results[0]!.value,
  };
}

describe('écran verrouillé — publication de la session média', () => {
  it('Android: active la session UNE fois, puis ne met à jour que les métadonnées', async () => {
    const { audio, player } = setup('android');

    await audio.playSurates(SOURATES, RECITER, 0);
    const p = player();

    expect(p.setActiveForLockScreen).toHaveBeenCalledTimes(1);
    expect(p.setActiveForLockScreen).toHaveBeenCalledWith(
      true,
      { title: '1. Al-Fatiha', artist: 'Abdul Basit', albumTitle: 'Coran' },
      { showSeekForward: true, showSeekBackward: true },
    );

    audio.audioControls.skipToNext();

    expect(p.setActiveForLockScreen).toHaveBeenCalledTimes(1);
    expect(p.updateLockScreenMetadata).toHaveBeenCalledWith({
      title: '2. Al-Baqara',
      artist: 'Abdul Basit',
      albumTitle: 'Coran',
    });
  });

  it('iOS: réactive la session à chaque publication de piste', async () => {
    const { audio, player } = setup('ios');

    await audio.playSurates(SOURATES, RECITER, 0);
    const p = player();
    expect(p.setActiveForLockScreen).toHaveBeenCalledTimes(1);

    audio.audioControls.skipToNext();
    expect(p.setActiveForLockScreen).toHaveBeenCalledTimes(2);
    expect(p.setActiveForLockScreen).toHaveBeenLastCalledWith(
      true,
      { title: '2. Al-Baqara', artist: 'Abdul Basit', albumTitle: 'Coran' },
      { showSeekForward: true, showSeekBackward: true },
    );
  });

  it('réactive la session après un arrêt complet', async () => {
    const { audio, player } = setup('android');

    await audio.playSurates(SOURATES, RECITER, 0);
    const p = player();

    audio.audioControls.stop();
    expect(p.clearLockScreenControls).toHaveBeenCalledTimes(1);

    await audio.playSurates(SOURATES, RECITER, 1);
    expect(p.setActiveForLockScreen).toHaveBeenCalledTimes(2);
  });

  it('active la session audio et configure keepAudioSessionActive', async () => {
    const { audio, expoAudio } = setup('ios');
    await audio.playSurates(SOURATES, RECITER, 0);

    expect(expoAudio.createAudioPlayer).toHaveBeenCalledWith(
      null,
      expect.objectContaining({ updateInterval: 500, keepAudioSessionActive: true }),
    );
    expect(expoAudio.setIsAudioActiveAsync).toHaveBeenCalledWith(true);
  });
});
