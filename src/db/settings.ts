import type { Skill } from '@/content/types';
import type { DateStr } from '@/lib/dates';

export type ThemePref = 'system' | 'light' | 'dark';
export type SpeechSpeed = 'normal' | 'slow';

export interface PlacementResult {
  date: DateStr;
  score: number;
  /** Estimated level label shown to the user. */
  level: string;
  skills: Partial<Record<Skill, number>>;
  /** Topic → weakness weight 0..1 (used to boost early support content). */
  weak: Record<string, number>;
}

export interface Settings {
  onboarded: boolean;
  name: string;
  startDate: DateStr | null;
  dailyGoalMin: number;
  reminderHour: number;
  reminderMinute: number;
  eveningHour: number;
  notifyDaily: boolean;
  notifyStreak: boolean;
  notifyWeekly: boolean;
  theme: ThemePref;
  speechSpeed: SpeechSpeed;
  voiceId: string | null;
  haptics: boolean;
  placement: PlacementResult | null;
  /** Floating "Geri bildirim" note button on every screen (off by default). */
  feedbackButton: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  name: '',
  startDate: null,
  dailyGoalMin: 90,
  reminderHour: 19,
  reminderMinute: 0,
  eveningHour: 21,
  notifyDaily: true,
  notifyStreak: true,
  notifyWeekly: true,
  theme: 'system',
  speechSpeed: 'normal',
  voiceId: null,
  haptics: true,
  placement: null,
  feedbackButton: false,
};

export const SPEECH_RATE: Record<SpeechSpeed, number> = { normal: 0.95, slow: 0.65 };
