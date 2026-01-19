export interface Calculator {
  id: number;
  slug: string;
  title: string;
  category: 'financial' | 'fitness' | 'health' | 'math' | 'other';
  shortDescription: string;
  popularityScore: number;
  tags: string[];
}

export interface BloodPressureReading {
  systolic: number;
  diastolic: number;
  category: 'normal' | 'elevated' | 'stage1' | 'stage2' | 'crisis';
  description: string;
  recommendations: string[];
}

export interface TemperatureReading {
  value: number;
  unit: string;
  status: 'low' | 'normal' | 'elevated' | 'fever' | 'high-fever';
  description: string;
}

export interface PulseReading {
  value: number;
  status: 'low' | 'normal' | 'elevated';
  description: string;
}