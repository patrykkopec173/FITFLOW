/** Guest-first, device-local preferences. No profile details are uploaded. */
export const PROFILE_STORAGE_KEY = '@fitflow/profile/v1';

export const goalChoices = ['Build muscle', 'Get stronger', 'Improve fitness', 'Manage weight', 'Build consistency'] as const;
export const equipmentChoices = ['Full gym', 'Limited gym', 'Home equipment', 'Varies by location'] as const;
export const activityChoices = ['Mostly seated', 'Some daily movement', 'Active most days', 'Physically demanding work'] as const;
export type FitnessGoal = typeof goalChoices[number] | null;
export type EquipmentAccess = typeof equipmentChoices[number] | null;
export type ActivityLevel = typeof activityChoices[number] | null;

export type FitFlowProfile = {
  name: string;
  ageYears: number | null;
  heightCm: number | null;
  activityLevel: ActivityLevel;
  goal: FitnessGoal;
  goalDetail: string;
  trainingDays: number | null;
  sessionMinutes: number | null;
  preferredGym: string;
  equipment: EquipmentAccess;
  exercisePreferences: string;
  dietaryRestrictions: string;
  foodPreferences: string;
  weeklyFoodBudgetEuros: number | null;
};

export const defaultProfile: FitFlowProfile = {
  name: '', ageYears: null, heightCm: null, activityLevel: null, goal: null, goalDetail: '', trainingDays: null,
  sessionMinutes: null, preferredGym: '', equipment: null, exercisePreferences: '',
  dietaryRestrictions: '', foodPreferences: '', weeklyFoodBudgetEuros: null,
};

export function hasProfileContext(profile: FitFlowProfile): boolean {
  return Object.values(profile).some((value) => value !== null && value !== '');
}

const text = (value: unknown, limit: number) => typeof value === 'string' && value.length <= limit ? value : null;
const optionalNumber = (value: unknown, min: number, max: number) =>
  value === null || (typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max);

export function isValidProfile(value: unknown): value is FitFlowProfile {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  return text(p.name, 64) !== null && optionalNumber(p.ageYears, 16, 100) &&
    optionalNumber(p.heightCm, 100, 250) &&
    (p.activityLevel === null || activityChoices.includes(p.activityLevel as typeof activityChoices[number])) &&
    (p.goal === null || goalChoices.includes(p.goal as typeof goalChoices[number])) &&
    text(p.goalDetail, 240) !== null && optionalNumber(p.trainingDays, 1, 7) &&
    optionalNumber(p.sessionMinutes, 15, 180) && text(p.preferredGym, 80) !== null &&
    (p.equipment === null || equipmentChoices.includes(p.equipment as typeof equipmentChoices[number])) &&
    text(p.exercisePreferences, 240) !== null && text(p.dietaryRestrictions, 240) !== null &&
    text(p.foodPreferences, 240) !== null && optionalNumber(p.weeklyFoodBudgetEuros, 10, 1000);
}

export function encodeProfile(profile: FitFlowProfile) {
  if (!isValidProfile(profile)) throw new Error('Invalid profile');
  return JSON.stringify({ version: 2, profile });
}

export function decodeProfile(raw: string | null): FitFlowProfile {
  if (raw === null) return { ...defaultProfile };
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') throw new Error('Unrecognised saved profile');
  const envelope = parsed as { version?: unknown; profile?: unknown };
  if (envelope.version === 2 && isValidProfile(envelope.profile)) return envelope.profile;
  // Existing guest profiles from the first release must survive the schema update.
  if (envelope.version === 1 && envelope.profile && typeof envelope.profile === 'object' && !Array.isArray(envelope.profile)) {
    const old = envelope.profile as Record<string, unknown>;
    const migrated = { ...defaultProfile, ...old };
    if (isValidProfile(migrated)) return migrated;
  }
  throw new Error('Unrecognised saved profile');
}
