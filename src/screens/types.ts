import { Settings } from '../storage';
import { Theme } from '../theme';
import type { ChallengeRun } from '../challenge';

export type ScreenProps = {
  st: Settings;
  t: Theme;
  update: (patch: Partial<Settings>) => Promise<void>;
  pro: boolean;
  onBuy: () => void;
  admin: boolean;
  onAdminChange: () => void;
  onPlay?: (playing: boolean) => void; // oyun başlayınca üst başlık/sekmeler gizlenir (tam ekran oyun)
  onRace?: (racing: boolean) => void; // arkadaş yarışı oynanırken alt sekmeler gizlenir (yanlışlıkla çıkılmasın)
  challenge?: ChallengeRun; // meydan okuma modunda oyunlar menüsüz, hazır sorularla açılır
};
