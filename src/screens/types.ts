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
  challenge?: ChallengeRun; // meydan okuma modunda oyunlar menüsüz, hazır sorularla açılır
};
