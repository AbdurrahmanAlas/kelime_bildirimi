import { Settings } from '../storage';
import { Theme } from '../theme';

export type ScreenProps = {
  st: Settings;
  t: Theme;
  update: (patch: Partial<Settings>) => Promise<void>;
  pro: boolean;
  onBuy: () => void;
  admin: boolean;
  onAdminChange: () => void;
};
