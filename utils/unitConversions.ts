/**
 * Utility functions for unit conversions used in calculators
 */

/**
 * Convert height from feet and inches to centimeters
 * @param feet Height in feet
 * @param inches Height in inches
 * @returns Height in centimeters
 */
export const feetInchesToCm = (feet: number, inches: number): number => {
  const totalInches = feet * 12 + inches;
  return Math.round(totalInches * 2.54);
};

/**
 * Convert height from centimeters to feet and inches
 * @param cm Height in centimeters
 * @returns Object with feet and inches
 */
export const cmToFeetInches = (cm: number): { feet: number; inches: number } => {
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  return { feet, inches };
};

/**
 * Convert weight from pounds to kilograms
 * @param lbs Weight in pounds
 * @returns Weight in kilograms
 */
export const lbsToKg = (lbs: number): number => {
  return parseFloat((lbs * 0.453592).toFixed(1));
};

/**
 * Convert weight from kilograms to pounds
 * @param kg Weight in kilograms
 * @returns Weight in pounds
 */
export const kgToLbs = (kg: number): number => {
  return Math.round(kg / 0.453592);
};

/**
 * Calculate BMI using metric units
 * @param weightKg Weight in kilograms
 * @param heightCm Height in centimeters
 * @returns BMI value
 */
export const calculateBMI = (weightKg: number, heightCm: number): number => {
  const heightM = heightCm / 100;
  return parseFloat((weightKg / (heightM * heightM)).toFixed(1));
};

/**
 * Get BMI category based on BMI value
 * @param bmi BMI value
 * @returns BMI category string
 */
export const getBMICategory = (bmi: number): string => {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal weight';
  if (bmi < 30) return 'Overweight';
  if (bmi < 35) return 'Obesity Class I';
  if (bmi < 40) return 'Obesity Class II';
  return 'Obesity Class III';
};