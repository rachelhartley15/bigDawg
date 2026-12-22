import type { FuelingTargets, IntensityTier, SportTag } from './models';
import { SPORT_TAG_TO_GROUP } from './models';

export interface FuelingCalculationInput {
  sportTag: SportTag;
  durationMinutes: number;
  intensity: IntensityTier;
  manualOverride?: FuelingTargets;
}

export interface ComputedFuelingTargets {
  duringCaloriesTarget: number;
  duringCarbsGramsTarget: number;
  duringHydrationMlTarget: number;
  isManualOverride: boolean;
}

const INTENSITY_MULTIPLIER: Record<IntensityTier, number> = {
  easy: 0.7,
  moderate: 1.0,
  hard: 1.2,
  race: 1.3,
};

/**
 * Computes stepped during-workout targets by duration brackets and intensity.
 * Sessions under 45 minutes default to 0 intra-workout fueling unless overridden.
 */
export function calculateDuringWorkoutFueling(
  input: FuelingCalculationInput
): ComputedFuelingTargets {
  if (input.manualOverride?.manualOverride) {
    return {
      duringCaloriesTarget: input.manualOverride.duringCaloriesTarget ?? 0,
      duringCarbsGramsTarget: input.manualOverride.duringCarbsGramsTarget ?? 0,
      duringHydrationMlTarget: input.manualOverride.duringHydrationMlTarget ?? 0,
      isManualOverride: true,
    };
  }

  const group = SPORT_TAG_TO_GROUP[input.sportTag];
  const mins = Math.max(0, input.durationMinutes);
  const hours = mins / 60;

  if (group !== 'Endurance' || mins < 45) {
    const baseHydration = mins >= 30 ? Math.round(mins * 6) : 0;
    return {
      duringCaloriesTarget: 0,
      duringCarbsGramsTarget: 0,
      duringHydrationMlTarget: baseHydration,
      isManualOverride: false,
    };
  }

  // Duration brackets: 45-75m, 75-150m, 150m+
  let carbsPerHour = 30;
  let hydrationMlPerHour = 500;
  if (mins >= 150) {
    carbsPerHour = 75;
    hydrationMlPerHour = 750;
  } else if (mins >= 75) {
    carbsPerHour = 55;
    hydrationMlPerHour = 650;
  }

  const mult = INTENSITY_MULTIPLIER[input.intensity];
  const carbsGrams = Math.round(carbsPerHour * hours * mult);
  const calories = carbsGrams * 4;
  const hydrationMl = Math.round(hydrationMlPerHour * hours * (0.85 + 0.15 * mult));

  return {
    duringCaloriesTarget: input.manualOverride?.duringCaloriesTarget ?? calories,
    duringCarbsGramsTarget: input.manualOverride?.duringCarbsGramsTarget ?? carbsGrams,
    duringHydrationMlTarget: input.manualOverride?.duringHydrationMlTarget ?? hydrationMl,
    isManualOverride: false,
  };
}