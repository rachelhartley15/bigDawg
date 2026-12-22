export type SportTag =
  | 'Bike'
  | 'Run'
  | 'Swim'
  | 'Erg'
  | 'Weight Lifting'
  | 'HIIT'
  | 'Low-Load Strength'
  | 'Mobility';

export type ActivityGroup = 'Endurance' | 'Strength & HIIT' | 'Recovery & Mobility';

export type IntensityTier = 'easy' | 'moderate' | 'hard' | 'race';

export interface FuelingTargets {
  duringCaloriesTarget?: number;
  duringCarbsGramsTarget?: number;
  duringHydrationMlTarget?: number;
  manualOverride?: boolean;
}

export interface BikeMetrics {
  environment: 'indoor' | 'outdoor';
  distanceKm?: number;
  avgSpeedKmh?: number;
  avgPowerWatts?: number;
  elevationGainM?: number;
  avgHrBpm?: number;
}

export interface RunMetrics {
  environment: 'treadmill' | 'outdoor' | 'track';
  distanceKm?: number;
  avgPaceSecPerKm?: number;
  elevationGainM?: number;
  avgHrBpm?: number;
}

export interface SwimMetrics {
  environment: 'pool' | 'open_water';
  distanceM?: number;
  avgPaceSecPer100m?: number;
  avgHrBpm?: number;
}

export interface ErgMetrics {
  modality: 'SkiErg' | 'RowErg' | 'Other';
  distanceM?: number;
  avgPaceSecPer500m?: number;
  avgHrBpm?: number;
}

export interface StrengthExerciseSet {
  exercise: string;
  sets: number;
  reps?: number;
  durationSec?: number;
  loadKg?: number;
  restSec?: number;
}

export interface StrengthMetrics {
  exercises: StrengthExerciseSet[];
  avgHrBpm?: number;
}

export interface RecoveryMetrics {
  focus?: string;
  exercises?: StrengthExerciseSet[];
  avgHrBpm?: number;
}

export type SessionMetrics =
  | { group: 'Endurance'; bike?: BikeMetrics; run?: RunMetrics; swim?: SwimMetrics; erg?: ErgMetrics }
  | { group: 'Strength & HIIT'; strength: StrengthMetrics }
  | { group: 'Recovery & Mobility'; recovery: RecoveryMetrics };

export interface WorkoutSession {
  id: string;
  dateISO: string; // YYYY-MM-DD
  name: string;
  sportTag: SportTag;
  routineTemplateID?: string;
  durationMinutes: number;
  intensity: IntensityTier;
  fueling?: FuelingTargets;
  metrics: SessionMetrics;
  notes?: string;
  garminActivityId?: string;
  calendarUid?: string;
}

export interface RoutineTemplate {
  id: string; // Used as routineTemplateID for historical benchmarking
  name: string;
  sportTag: SportTag;
  defaultDurationMinutes: number;
  defaultIntensity: IntensityTier;
  isBenchmarkAnchor?: boolean;
  notes?: string;
}

export interface NutritionEntry {
  id: string;
  dateISO: string;
  calories: number;
  carbsGrams: number;
  hydrationMl: number;
  source: 'meal' | 'during_workout' | 'quick_add';
  sessionId?: string;
}

export interface TrainingGoal {
  id: string;
  title: string;
  category: 'race' | 'lifting' | 'benchmark';
  targetDateISO?: string;
  targetValue?: string;
  currentValue?: string;
  taperOrDeloadFlag?: boolean;
}

export const SPORT_TAG_TO_GROUP: Record<SportTag, ActivityGroup> = {
  Bike: 'Endurance',
  Run: 'Endurance',
  Swim: 'Endurance',
  Erg: 'Endurance',
  'Weight Lifting': 'Strength & HIIT',
  HIIT: 'Strength & HIIT',
  'Low-Load Strength': 'Recovery & Mobility',
  Mobility: 'Recovery & Mobility',
};

/**
 * Resolves the like-for-like comparison key for a workout session.
 * Prefers `routineTemplateID` and falls back to `sportTag` + normalized `name`.
 */
export function getComparisonKey(session: Pick<WorkoutSession, 'routineTemplateID' | 'sportTag' | 'name'>): string {
  if (session.routineTemplateID && session.routineTemplateID.trim().length > 0) {
    return `tpl:${session.routineTemplateID.trim()}`;
  }
  return `fallback:${session.sportTag}:${session.name.trim().toLowerCase()}`;
}