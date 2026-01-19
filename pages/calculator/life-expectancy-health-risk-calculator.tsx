import React, { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2 } from 'react-icons/fi';
import { useAuth } from '../../contexts/AuthContext';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import SavedCalculations from '../../components/SavedCalculations';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface HealthFactors {
  demographics: {
    age: number;
    gender: 'male' | 'female';
    height: number; // cm
    weight: number; // kg
  };
  lifestyle: {
    smokingStatus: 'never' | 'former' | 'current-light' | 'current-heavy';
    alcoholConsumption: 'none' | 'light' | 'moderate' | 'heavy';
    exerciseFrequency: number; // days per week
    exerciseIntensity: 'low' | 'moderate' | 'high';
    sleepHours: number;
    stressLevel: number; // 1-10 scale
  };
  health: {
    familyHistory: {
      heartDisease: boolean;
      cancer: boolean;
      diabetes: boolean;
      stroke: boolean;
    };
    currentConditions: {
      diabetes: boolean;
      hypertension: boolean;
      heartDisease: boolean;
      highCholesterol: boolean;
    };
    bloodPressure: {
      systolic: number;
      diastolic: number;
    };
    cholesterolLevel: number; // mg/dL
  };
  diet: {
    fruitVegServings: number; // per day
    fishConsumption: number; // times per week
    processedMeatConsumption: number; // times per week
    fastFoodFrequency: number; // times per week
    waterIntake: number; // glasses per day
  };
  environment: {
    airQuality: 'excellent' | 'good' | 'moderate' | 'poor';
    occupationalHazards: boolean;
    socialSupport: number; // 1-10 scale
    financialStress: number; // 1-10 scale
  };
}

interface HealthRiskResult {
  lifeExpectancy: number;
  healthRiskScore: number; // 0-100, lower is better
  riskLevel: 'very-low' | 'low' | 'moderate' | 'high' | 'very-high';
  yearsGainedLost: number; // compared to average
  topRiskFactors: string[];
  protectiveFactors: string[];
  recommendations: {
    immediate: string[];
    shortTerm: string[];
    longTerm: string[];
  };
  categoryScores: {
    lifestyle: number;
    genetics: number;
    currentHealth: number;
    diet: number;
    environment: number;
  };
}

interface LifeExpectancyProps {
  popularCalculators: Calculator[];
  relatedCalculators: Calculator[];
}

const LifeExpectancyHealthRiskCalculator: React.FC<LifeExpectancyProps> = ({ popularCalculators, relatedCalculators }) => {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const savedCalculationsRef = useRef<any>(null);
  
  // Demographics
  const [age, setAge] = useState<string>('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [height, setHeight] = useState<string>('');
  const [weight, setWeight] = useState<string>('');
  
  // Lifestyle
  const [smokingStatus, setSmokingStatus] = useState<'never' | 'former' | 'current-light' | 'current-heavy'>('never');
  const [alcoholConsumption, setAlcoholConsumption] = useState<'none' | 'light' | 'moderate' | 'heavy'>('light');
  const [exerciseFrequency, setExerciseFrequency] = useState<number>(3);
  const [exerciseIntensity, setExerciseIntensity] = useState<'low' | 'moderate' | 'high'>('moderate');
  const [sleepHours, setSleepHours] = useState<number>(7);
  const [stressLevel, setStressLevel] = useState<number>(5);
  
  // Health
  const [familyHeartDisease, setFamilyHeartDisease] = useState<boolean>(false);
  const [familyCancer, setFamilyCancer] = useState<boolean>(false);
  const [familyDiabetes, setFamilyDiabetes] = useState<boolean>(false);
  const [familyStroke, setFamilyStroke] = useState<boolean>(false);
  
  const [currentDiabetes, setCurrentDiabetes] = useState<boolean>(false);
  const [currentHypertension, setCurrentHypertension] = useState<boolean>(false);
  const [currentHeartDisease, setCurrentHeartDisease] = useState<boolean>(false);
  const [currentHighCholesterol, setCurrentHighCholesterol] = useState<boolean>(false);
  
  const [systolicBP, setSystolicBP] = useState<string>('');
  const [diastolicBP, setDiastolicBP] = useState<string>('');
  const [cholesterolLevel, setCholesterolLevel] = useState<string>('');
  
  // Diet
  const [fruitVegServings, setFruitVegServings] = useState<number>(3);
  const [fishConsumption, setFishConsumption] = useState<number>(2);
  const [processedMeatConsumption, setProcessedMeatConsumption] = useState<number>(2);
  const [fastFoodFrequency, setFastFoodFrequency] = useState<number>(1);
  const [waterIntake, setWaterIntake] = useState<number>(6);
  
  // Environment
  const [airQuality, setAirQuality] = useState<'excellent' | 'good' | 'moderate' | 'poor'>('good');
  const [occupationalHazards, setOccupationalHazards] = useState<boolean>(false);
  const [socialSupport, setSocialSupport] = useState<number>(7);
  const [financialStress, setFinancialStress] = useState<number>(5);
  
  const [result, setResult] = useState<HealthRiskResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [healthFactors, setHealthFactors] = useState<HealthFactors | null>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  const calculateBMI = (heightCm: number, weightKg: number): number => {
    const heightM = heightCm / 100;
    return weightKg / (heightM * heightM);
  };

  const getBaseLifeExpectancy = (age: number, gender: 'male' | 'female'): number => {
    // Base life expectancy by age and gender (simplified model)
    const baseExpectancy = gender === 'male' ? 76.1 : 81.1;
    const remainingYears = baseExpectancy - age;
    return Math.max(0, remainingYears);
  };

  const calculateLifestyleScore = (lifestyle: HealthFactors['lifestyle'], bmi: number): number => {
    let score = 50; // Start with neutral score
    
    // Smoking impact
    switch (lifestyle.smokingStatus) {
      case 'never': score += 15; break;
      case 'former': score += 5; break;
      case 'current-light': score -= 10; break;
      case 'current-heavy': score -= 25; break;
    }
    
    // Alcohol impact
    switch (lifestyle.alcoholConsumption) {
      case 'none': score += 5; break;
      case 'light': score += 10; break;
      case 'moderate': score += 0; break;
      case 'heavy': score -= 15; break;
    }
    
    // Exercise impact
    const exerciseScore = (lifestyle.exerciseFrequency / 7) * 20;
    const intensityMultiplier = lifestyle.exerciseIntensity === 'high' ? 1.2 : 
                               lifestyle.exerciseIntensity === 'moderate' ? 1.0 : 0.8;
    score += exerciseScore * intensityMultiplier;
    
    // Sleep impact
    const optimalSleep = Math.abs(lifestyle.sleepHours - 7.5);
    score += Math.max(0, 10 - optimalSleep * 2);
    
    // Stress impact
    score += (10 - lifestyle.stressLevel) * 1.5;
    
    // BMI impact
    if (bmi >= 18.5 && bmi <= 24.9) score += 10;
    else if (bmi >= 25 && bmi <= 29.9) score -= 5;
    else if (bmi >= 30) score -= 15;
    else score -= 10; // underweight
    
    return Math.max(0, Math.min(100, score));
  };

  const calculateGeneticsScore = (familyHistory: HealthFactors['health']['familyHistory']): number => {
    let score = 80; // Start high, reduce for family history
    
    if (familyHistory.heartDisease) score -= 15;
    if (familyHistory.cancer) score -= 10;
    if (familyHistory.diabetes) score -= 10;
    if (familyHistory.stroke) score -= 10;
    
    return Math.max(0, Math.min(100, score));
  };

  const calculateCurrentHealthScore = (health: HealthFactors['health']): number => {
    let score = 80; // Start high, reduce for conditions
    
    if (health.currentConditions.diabetes) score -= 20;
    if (health.currentConditions.hypertension) score -= 15;
    if (health.currentConditions.heartDisease) score -= 25;
    if (health.currentConditions.highCholesterol) score -= 10;
    
    // Blood pressure impact
    if (health.bloodPressure.systolic > 0 && health.bloodPressure.diastolic > 0) {
      if (health.bloodPressure.systolic >= 140 || health.bloodPressure.diastolic >= 90) {
        score -= 15;
      } else if (health.bloodPressure.systolic >= 130 || health.bloodPressure.diastolic >= 80) {
        score -= 8;
      } else if (health.bloodPressure.systolic <= 120 && health.bloodPressure.diastolic <= 80) {
        score += 5;
      }
    }
    
    // Cholesterol impact
    if (health.cholesterolLevel > 0) {
      if (health.cholesterolLevel >= 240) score -= 15;
      else if (health.cholesterolLevel >= 200) score -= 8;
      else if (health.cholesterolLevel < 200) score += 5;
    }
    
    return Math.max(0, Math.min(100, score));
  };

  const calculateDietScore = (diet: HealthFactors['diet']): number => {
    let score = 50; // Start neutral
    
    // Fruits and vegetables
    score += Math.min(20, diet.fruitVegServings * 3);
    
    // Fish consumption
    score += Math.min(10, diet.fishConsumption * 2);
    
    // Processed meat (negative impact)
    score -= Math.min(15, diet.processedMeatConsumption * 2);
    
    // Fast food (negative impact)
    score -= Math.min(20, diet.fastFoodFrequency * 3);
    
    // Water intake
    score += Math.min(10, diet.waterIntake);
    
    return Math.max(0, Math.min(100, score));
  };

  const calculateEnvironmentScore = (environment: HealthFactors['environment']): number => {
    let score = 60; // Start neutral
    
    // Air quality
    switch (environment.airQuality) {
      case 'excellent': score += 15; break;
      case 'good': score += 10; break;
      case 'moderate': score += 0; break;
      case 'poor': score -= 15; break;
    }
    
    // Occupational hazards
    if (environment.occupationalHazards) score -= 10;
    
    // Social support
    score += (environment.socialSupport - 5) * 2;
    
    // Financial stress
    score -= (environment.financialStress - 5) * 1.5;
    
    return Math.max(0, Math.min(100, score));
  };

  const calculateHealthRisk = (): HealthRiskResult | null => {
    if (!age || !height || !weight) return null;
    
    const ageNum = parseInt(age);
    const heightNum = parseInt(height);
    const weightNum = parseInt(weight);
    const systolic = systolicBP ? parseInt(systolicBP) : 0;
    const diastolic = diastolicBP ? parseInt(diastolicBP) : 0;
    const cholesterol = cholesterolLevel ? parseInt(cholesterolLevel) : 0;
    
    const bmi = calculateBMI(heightNum, weightNum);
    
    const healthFactors: HealthFactors = {
      demographics: { age: ageNum, gender, height: heightNum, weight: weightNum },
      lifestyle: { smokingStatus, alcoholConsumption, exerciseFrequency, exerciseIntensity, sleepHours, stressLevel },
      health: {
        familyHistory: {
          heartDisease: familyHeartDisease,
          cancer: familyCancer,
          diabetes: familyDiabetes,
          stroke: familyStroke
        },
        currentConditions: {
          diabetes: currentDiabetes,
          hypertension: currentHypertension,
          heartDisease: currentHeartDisease,
          highCholesterol: currentHighCholesterol
        },
        bloodPressure: { systolic, diastolic },
        cholesterolLevel: cholesterol
      },
      diet: { fruitVegServings, fishConsumption, processedMeatConsumption, fastFoodFrequency, waterIntake },
      environment: { airQuality, occupationalHazards, socialSupport, financialStress }
    };
    
    // Calculate category scores
    const lifestyleScore = calculateLifestyleScore(healthFactors.lifestyle, bmi);
    const geneticsScore = calculateGeneticsScore(healthFactors.health.familyHistory);
    const currentHealthScore = calculateCurrentHealthScore(healthFactors.health);
    const dietScore = calculateDietScore(healthFactors.diet);
    const environmentScore = calculateEnvironmentScore(healthFactors.environment);
    
    // Calculate overall health risk score (weighted average)
    const overallScore = (
      lifestyleScore * 0.3 +
      geneticsScore * 0.15 +
      currentHealthScore * 0.25 +
      dietScore * 0.2 +
      environmentScore * 0.1
    );
    
    const healthRiskScore = 100 - overallScore; // Invert so higher = more risk
    
    // Determine risk level
    let riskLevel: 'very-low' | 'low' | 'moderate' | 'high' | 'very-high';
    if (healthRiskScore < 20) riskLevel = 'very-low';
    else if (healthRiskScore < 40) riskLevel = 'low';
    else if (healthRiskScore < 60) riskLevel = 'moderate';
    else if (healthRiskScore < 80) riskLevel = 'high';
    else riskLevel = 'very-high';
    
    // Calculate life expectancy adjustment
    const baseLifeExpectancy = getBaseLifeExpectancy(ageNum, gender);
    const adjustmentFactor = (overallScore - 50) / 50; // -1 to +1
    const yearsAdjustment = adjustmentFactor * 15; // Up to ±15 years
    const adjustedLifeExpectancy = Math.max(0, baseLifeExpectancy + yearsAdjustment);
    
    // Identify risk factors and protective factors
    const topRiskFactors: string[] = [];
    const protectiveFactors: string[] = [];
    
    if (smokingStatus === 'current-heavy') topRiskFactors.push('Heavy smoking');
    else if (smokingStatus === 'current-light') topRiskFactors.push('Smoking');
    else if (smokingStatus === 'never') protectiveFactors.push('Non-smoker');
    
    if (alcoholConsumption === 'heavy') topRiskFactors.push('Heavy alcohol consumption');
    else if (alcoholConsumption === 'light') protectiveFactors.push('Moderate alcohol consumption');
    
    if (exerciseFrequency >= 5) protectiveFactors.push('Regular exercise');
    else if (exerciseFrequency <= 1) topRiskFactors.push('Sedentary lifestyle');
    
    if (bmi >= 30) topRiskFactors.push('Obesity');
    else if (bmi >= 25) topRiskFactors.push('Overweight');
    else if (bmi >= 18.5 && bmi <= 24.9) protectiveFactors.push('Healthy weight');
    
    if (currentDiabetes) topRiskFactors.push('Diabetes');
    if (currentHeartDisease) topRiskFactors.push('Heart disease');
    if (currentHypertension) topRiskFactors.push('High blood pressure');
    
    if (fruitVegServings >= 5) protectiveFactors.push('High fruit/vegetable intake');
    else if (fruitVegServings <= 2) topRiskFactors.push('Low fruit/vegetable intake');
    
    if (stressLevel >= 8) topRiskFactors.push('High stress levels');
    else if (stressLevel <= 3) protectiveFactors.push('Low stress levels');
    
    if (socialSupport >= 8) protectiveFactors.push('Strong social support');
    else if (socialSupport <= 3) topRiskFactors.push('Poor social support');
    
    // Generate recommendations
    const immediate: string[] = [];
    const shortTerm: string[] = [];
    const longTerm: string[] = [];
    
    if (smokingStatus.includes('current')) {
      immediate.push('Consider smoking cessation resources');
      shortTerm.push('Develop a quit smoking plan');
      longTerm.push('Maintain smoke-free lifestyle');
    }
    
    if (exerciseFrequency < 3) {
      immediate.push('Start with 10-15 minutes of daily walking');
      shortTerm.push('Gradually increase to 150 minutes of moderate exercise per week');
      longTerm.push('Maintain regular exercise routine');
    }
    
    if (bmi >= 25) {
      shortTerm.push('Develop a healthy weight loss plan');
      longTerm.push('Maintain healthy weight through diet and exercise');
    }
    
    if (fruitVegServings < 5) {
      immediate.push('Add one extra serving of fruits or vegetables today');
      shortTerm.push('Aim for 5-9 servings of fruits and vegetables daily');
    }
    
    if (stressLevel >= 7) {
      immediate.push('Practice stress reduction techniques (deep breathing, meditation)');
      shortTerm.push('Develop regular stress management practices');
    }
    
    if (sleepHours < 7 || sleepHours > 9) {
      shortTerm.push('Establish a consistent sleep schedule for 7-9 hours nightly');
    }
    
    // Always include preventive care
    longTerm.push('Schedule regular health checkups and screenings');
    longTerm.push('Stay up to date with vaccinations');
    
    return {
      lifeExpectancy: Math.round(adjustedLifeExpectancy + ageNum),
      healthRiskScore: Math.round(healthRiskScore),
      riskLevel,
      yearsGainedLost: Math.round(yearsAdjustment),
      topRiskFactors: topRiskFactors.slice(0, 5),
      protectiveFactors: protectiveFactors.slice(0, 5),
      recommendations: { immediate, shortTerm, longTerm },
      categoryScores: {
        lifestyle: Math.round(lifestyleScore),
        genetics: Math.round(geneticsScore),
        currentHealth: Math.round(currentHealthScore),
        diet: Math.round(dietScore),
        environment: Math.round(environmentScore)
      }
    };
  };

  const handleCalculate = async () => {
    setIsLoading(true);
    
    const calculationResult = calculateHealthRisk();
    setResult(calculationResult);

    if (isAuthenticated && user && calculationResult) {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
        await fetch('/api/calculations/save', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          },
          body: JSON.stringify({
            calculatorType: 'life-expectancy-health-risk',
            calculationData: {
              demographics: { age, gender, height, weight },
              lifestyle: { smokingStatus, alcoholConsumption, exerciseFrequency, exerciseIntensity, sleepHours, stressLevel },
              health: {
                familyHistory: { familyHeartDisease, familyCancer, familyDiabetes, familyStroke },
                currentConditions: { currentDiabetes, currentHypertension, currentHeartDisease, currentHighCholesterol },
                bloodPressure: { systolicBP, diastolicBP },
                cholesterolLevel
              },
              diet: { fruitVegServings, fishConsumption, processedMeatConsumption, fastFoodFrequency, waterIntake },
              environment: { airQuality, occupationalHazards, socialSupport, financialStress }
            },
            title: `Health Risk: ${calculationResult.healthRiskScore} (${calculationResult.riskLevel})`,
            result: calculationResult
          }),
        });
      } catch (error) {
        console.error('Error saving calculation:', error);
      }
    }

    setIsLoading(false);
  };

  const handleSaveCalculation = async () => {
    if (!result || !user) return;

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          calculatorType: 'life-expectancy-health-risk',
          calculationData: {
            demographics: { age, gender, height, weight },
            lifestyle: { smokingStatus, alcoholConsumption, exerciseFrequency, exerciseIntensity, sleepHours, stressLevel },
            health: {
              familyHistory: { familyHeartDisease, familyCancer, familyDiabetes, familyStroke },
              currentConditions: { currentDiabetes, currentHypertension, currentHeartDisease, currentHighCholesterol },
              bloodPressure: { systolicBP, diastolicBP },
              cholesterolLevel
            },
            diet: { fruitVegServings, fishConsumption, processedMeatConsumption, fastFoodFrequency, waterIntake },
            environment: { airQuality, occupationalHazards, socialSupport, financialStress }
          },
          title: `Health Risk: ${result.healthRiskScore} (${result.riskLevel})`,
          result: result
        }),
      });

      if (response.ok) {
        alert('Calculation saved successfully!');
        if (savedCalculationsRef.current) {
          savedCalculationsRef.current.refresh();
        }
      } else {
        throw new Error('Failed to save calculation');
      }
    } catch (error) {
      console.error('Error saving calculation:', error);
      alert('Failed to save calculation. Please try again.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    if (navigator.share && result) {
      navigator.share({
        title: 'Life Expectancy & Health Risk Calculator Results',
        text: `My health risk score is ${result.healthRiskScore} with an estimated life expectancy of ${result.lifeExpectancy} years.`,
        url: window.location.href,
      });
    } else {
      // Fallback: copy to clipboard
      const shareText = `Life Expectancy & Health Risk Calculator Results:\nHealth Risk Score: ${result?.healthRiskScore}\nEstimated Life Expectancy: ${result?.lifeExpectancy} years\n\nCalculate yours: ${window.location.href}`;
      navigator.clipboard.writeText(shareText).then(() => {
        alert('Results copied to clipboard for sharing!');
      });
    }
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'very-low': return 'text-green-600';
      case 'low': return 'text-blue-600';
      case 'moderate': return 'text-yellow-600';
      case 'high': return 'text-orange-600';
      case 'very-high': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getRiskBgColor = (level: string) => {
    switch (level) {
      case 'very-low': return 'bg-green-50 border-green-200';
      case 'low': return 'bg-blue-50 border-blue-200';
      case 'moderate': return 'bg-yellow-50 border-yellow-200';
      case 'high': return 'bg-orange-50 border-orange-200';
      case 'very-high': return 'bg-red-50 border-red-200';
      default: return 'bg-gray-50 border-gray-200';
    }
  };

  return (
    <>
      <Head>
        <title>Life Expectancy & Health Risk Calculator - Assess Your Longevity</title>
        <meta name="description" content="Calculate your life expectancy and health risk score based on lifestyle, genetics, and health factors. Get personalized recommendations for healthier living." />
        <meta name="keywords" content="life expectancy calculator, health risk assessment, longevity calculator, health score, lifestyle assessment" />
      </Head>

      <div className="min-h-screen flex flex-col bg-background">
        <Header calculators={calculatorsData as Calculator[]} />
        <main className="flex-grow pt-24 pb-16">
          <div className="container-custom">
            {/* Breadcrumb */}
            <Breadcrumb items={getCalculatorBreadcrumbs('life-expectancy-health-risk-calculator')} />

            <h1 className="text-3xl md:text-4xl font-bold mb-6">Life Expectancy & Health Risk Calculator</h1>

            {/* Main Layout with Sidebar */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Main Content */}
              <div className="lg:col-span-3">
                {/* Calculator Card */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  {/* Save Button */}
                  {user && (
                    <div className="flex justify-end mb-4">
                      <button
                        onClick={handleSaveCalculation}
                        disabled={!result}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors text-sm"
                      >
                        Save Calculation
                      </button>
                    </div>
                  )}

                  <div className="space-y-8">
                    {/* Demographics Section */}
                    <div className="border-b pb-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Demographics</h3>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <label htmlFor="age" className="block text-sm font-medium text-gray-700 mb-2">
                            Age (years) *
                          </label>
                          <input
                            type="number"
                            id="age"
                            value={age}
                            onChange={(e) => setAge(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="e.g., 35"
                            required
                          />
                        </div>
                        <div>
                          <label htmlFor="gender" className="block text-sm font-medium text-gray-700 mb-2">
                            Gender *
                          </label>
                          <select
                            id="gender"
                            value={gender}
                            onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="height" className="block text-sm font-medium text-gray-700 mb-2">
                            Height (cm) *
                          </label>
                          <input
                            type="number"
                            id="height"
                            value={height}
                            onChange={(e) => setHeight(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="e.g., 175"
                            required
                          />
                        </div>
                        <div>
                          <label htmlFor="weight" className="block text-sm font-medium text-gray-700 mb-2">
                            Weight (kg) *
                          </label>
                          <input
                            type="number"
                            id="weight"
                            value={weight}
                            onChange={(e) => setWeight(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="e.g., 70"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    {/* Lifestyle Section */}
                    <div className="border-b pb-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Lifestyle Factors</h3>
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Smoking Status</label>
                            <select
                              value={smokingStatus}
                              onChange={(e) => setSmokingStatus(e.target.value as any)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="never">Never smoked</option>
                              <option value="former">Former smoker</option>
                              <option value="current-light">Current smoker (light)</option>
                              <option value="current-heavy">Current smoker (heavy)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Alcohol Consumption</label>
                            <select
                              value={alcoholConsumption}
                              onChange={(e) => setAlcoholConsumption(e.target.value as any)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="none">None</option>
                              <option value="light">Light (1-2 drinks/week)</option>
                              <option value="moderate">Moderate (3-7 drinks/week)</option>
                              <option value="heavy">Heavy (8+ drinks/week)</option>
                            </select>
                          </div>
                        </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Exercise Frequency (days/week): {exerciseFrequency}
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="7"
                          value={exerciseFrequency}
                          onChange={(e) => setExerciseFrequency(parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Exercise Intensity</label>
                        <select
                          value={exerciseIntensity}
                          onChange={(e) => setExerciseIntensity(e.target.value as any)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="low">Low (walking, light yoga)</option>
                          <option value="moderate">Moderate (brisk walking, cycling)</option>
                          <option value="high">High (running, intense sports)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Sleep Hours/Night: {sleepHours}
                        </label>
                        <input
                          type="range"
                          min="4"
                          max="12"
                          value={sleepHours}
                          onChange={(e) => setSleepHours(parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Stress Level (1 = Very Low, 10 = Very High): {stressLevel}
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={stressLevel}
                        onChange={(e) => setStressLevel(parseInt(e.target.value))}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Health History Section */}
                <div className="border-b pb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Health History</h3>
                  
                  <div className="mb-4">
                    <h4 className="font-medium text-gray-800 mb-2">Family History</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={familyHeartDisease}
                          onChange={(e) => setFamilyHeartDisease(e.target.checked)}
                          className="mr-2"
                        />
                        Heart Disease
                      </label>
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={familyCancer}
                          onChange={(e) => setFamilyCancer(e.target.checked)}
                          className="mr-2"
                        />
                        Cancer
                      </label>
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={familyDiabetes}
                          onChange={(e) => setFamilyDiabetes(e.target.checked)}
                          className="mr-2"
                        />
                        Diabetes
                      </label>
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={familyStroke}
                          onChange={(e) => setFamilyStroke(e.target.checked)}
                          className="mr-2"
                        />
                        Stroke
                      </label>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <h4 className="font-medium text-gray-800 mb-2">Current Conditions</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={currentDiabetes}
                          onChange={(e) => setCurrentDiabetes(e.target.checked)}
                          className="mr-2"
                        />
                        Diabetes
                      </label>
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={currentHypertension}
                          onChange={(e) => setCurrentHypertension(e.target.checked)}
                          className="mr-2"
                        />
                        Hypertension
                      </label>
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={currentHeartDisease}
                          onChange={(e) => setCurrentHeartDisease(e.target.checked)}
                          className="mr-2"
                        />
                        Heart Disease
                      </label>
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={currentHighCholesterol}
                          onChange={(e) => setCurrentHighCholesterol(e.target.checked)}
                          className="mr-2"
                        />
                        High Cholesterol
                      </label>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Systolic BP (mmHg)
                      </label>
                      <input
                        type="number"
                        value={systolicBP}
                        onChange={(e) => setSystolicBP(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., 120"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Diastolic BP (mmHg)
                      </label>
                      <input
                        type="number"
                        value={diastolicBP}
                        onChange={(e) => setDiastolicBP(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., 80"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Cholesterol (mg/dL)
                      </label>
                      <input
                        type="number"
                        value={cholesterolLevel}
                        onChange={(e) => setCholesterolLevel(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., 180"
                      />
                    </div>
                  </div>
                </div>

                {/* Diet Section */}
                <div className="border-b pb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Diet & Nutrition</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Fruit/Vegetable Servings/Day: {fruitVegServings}
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="10"
                          value={fruitVegServings}
                          onChange={(e) => setFruitVegServings(parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Fish Consumption/Week: {fishConsumption}
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="7"
                          value={fishConsumption}
                          onChange={(e) => setFishConsumption(parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Processed Meat/Week: {processedMeatConsumption}
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="7"
                          value={processedMeatConsumption}
                          onChange={(e) => setProcessedMeatConsumption(parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Fast Food/Week: {fastFoodFrequency}
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="7"
                          value={fastFoodFrequency}
                          onChange={(e) => setFastFoodFrequency(parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Water Glasses/Day: {waterIntake}
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="15"
                          value={waterIntake}
                          onChange={(e) => setWaterIntake(parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Environment Section */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Environmental & Social Factors</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Air Quality</label>
                        <select
                          value={airQuality}
                          onChange={(e) => setAirQuality(e.target.value as any)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="excellent">Excellent</option>
                          <option value="good">Good</option>
                          <option value="moderate">Moderate</option>
                          <option value="poor">Poor</option>
                        </select>
                      </div>
                      <div className="flex items-center">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={occupationalHazards}
                            onChange={(e) => setOccupationalHazards(e.target.checked)}
                            className="mr-2"
                          />
                          Occupational Hazards (chemicals, radiation, etc.)
                        </label>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Social Support (1 = Poor, 10 = Excellent): {socialSupport}
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={socialSupport}
                          onChange={(e) => setSocialSupport(parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Financial Stress (1 = Low, 10 = High): {financialStress}
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={financialStress}
                          onChange={(e) => setFinancialStress(parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Calculate Button */}
                <button
                  onClick={handleCalculate}
                  disabled={isLoading || !age || !height || !weight}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {isLoading ? 'Calculating...' : 'Calculate Life Expectancy & Health Risk'}
                </button>
              </div>
            </div>

            {/* Results */}
            {result && (
              <div className="space-y-6">
                {/* Main Results */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Life Expectancy */}
                  <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-blue-500">
                    <h3 className="text-xl font-semibold text-gray-900 mb-3">Estimated Life Expectancy</h3>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-blue-600 mb-2">
                        {result.lifeExpectancy} years
                      </div>
                      <div className={`text-lg font-semibold ${result.yearsGainedLost >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {result.yearsGainedLost >= 0 ? '+' : ''}{result.yearsGainedLost} years vs. average
                      </div>
                    </div>
                  </div>

                  {/* Health Risk Score */}
                  <div className={`bg-white rounded-lg shadow-lg p-6 border-l-4 ${getRiskBgColor(result.riskLevel)}`}>
                    <h3 className="text-xl font-semibold text-gray-900 mb-3">Health Risk Score</h3>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-gray-900 mb-2">
                        {result.healthRiskScore}/100
                      </div>
                      <div className={`text-lg font-semibold capitalize ${getRiskColor(result.riskLevel)}`}>
                        {result.riskLevel.replace('-', ' ')} Risk
                      </div>
                    </div>
                  </div>
                </div>

                {/* Category Breakdown */}
                <div className="bg-white rounded-lg shadow-lg p-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Health Category Scores</h3>
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{result.categoryScores.lifestyle}</div>
                      <div className="text-sm text-gray-600">Lifestyle</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">{result.categoryScores.genetics}</div>
                      <div className="text-sm text-gray-600">Genetics</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-red-600">{result.categoryScores.currentHealth}</div>
                      <div className="text-sm text-gray-600">Current Health</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">{result.categoryScores.diet}</div>
                      <div className="text-sm text-gray-600">Diet</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-orange-600">{result.categoryScores.environment}</div>
                      <div className="text-sm text-gray-600">Environment</div>
                    </div>
                  </div>
                </div>

                {/* Risk Factors and Protective Factors */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {result.topRiskFactors.length > 0 && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                      <h4 className="font-semibold text-red-800 mb-3">Top Risk Factors</h4>
                      <ul className="space-y-1">
                        {result.topRiskFactors.map((factor, index) => (
                          <li key={index} className="flex items-start">
                            <span className="text-red-600 mr-2">⚠</span>
                            <span className="text-red-700">{factor}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.protectiveFactors.length > 0 && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                      <h4 className="font-semibold text-green-800 mb-3">Protective Factors</h4>
                      <ul className="space-y-1">
                        {result.protectiveFactors.map((factor, index) => (
                          <li key={index} className="flex items-start">
                            <span className="text-green-600 mr-2">✓</span>
                            <span className="text-green-700">{factor}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Recommendations */}
                <div className="bg-white rounded-lg shadow-lg p-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Personalized Recommendations</h3>
                  
                  {result.recommendations.immediate.length > 0 && (
                    <div className="mb-6">
                      <h4 className="font-semibold text-red-600 mb-2">Immediate Actions (Today)</h4>
                      <ul className="space-y-1">
                        {result.recommendations.immediate.map((rec, index) => (
                          <li key={index} className="flex items-start">
                            <span className="text-red-600 mr-2">•</span>
                            <span className="text-gray-700">{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.recommendations.shortTerm.length > 0 && (
                    <div className="mb-6">
                      <h4 className="font-semibold text-orange-600 mb-2">Short-term Goals (This Month)</h4>
                      <ul className="space-y-1">
                        {result.recommendations.shortTerm.map((rec, index) => (
                          <li key={index} className="flex items-start">
                            <span className="text-orange-600 mr-2">•</span>
                            <span className="text-gray-700">{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.recommendations.longTerm.length > 0 && (
                    <div>
                      <h4 className="font-semibold text-blue-600 mb-2">Long-term Strategies (This Year)</h4>
                      <ul className="space-y-1">
                        {result.recommendations.longTerm.map((rec, index) => (
                          <li key={index} className="flex items-start">
                            <span className="text-blue-600 mr-2">•</span>
                            <span className="text-gray-700">{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Disclaimer */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                  <p className="text-sm text-yellow-800">
                    <strong>Important Disclaimer:</strong> This calculator provides estimates based on statistical models and should not replace professional medical advice. 
                    Life expectancy is influenced by many factors, including genetics, environment, and unforeseen circumstances. 
                    Please consult with healthcare professionals for personalized health assessments and recommendations.
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-4 mt-4">
                  <button
                    onClick={handlePrint}
                    className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                  >
                    <FiPrinter className="mr-1" /> Print
                  </button>
                  <button
                    onClick={handleSaveCalculation}
                    className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                  >
                    <FiSave className="mr-1" /> Save
                  </button>
                  <button
                    onClick={handleShare}
                    className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                  >
                    <FiShare2 className="mr-1" /> Share
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-24">
              {/* Related Calculators */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                <RelatedCalculators 
                  calculators={relatedCalculators} 
                  currentCalculatorId="life-expectancy-health-risk-calculator" 
                />
              </div>

              {/* Saved Calculations */}
              <SavedCalculations 
                className="mb-6"
                onLoad={(data) => {
                  // Handle loading saved calculation data
                  if (data.healthFactors) {
                    setHealthFactors(data.healthFactors);
                    setResult(data.result);
                    setIsCalculated(true);
                  }
                }}
              />

              {/* Health Tips */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                <h3 className="text-lg font-semibold mb-2">Health Tips</h3>
                <p className="text-sm text-neutral-600">
                  Regular health assessments help you understand your risk factors and make informed decisions about your lifestyle. 
                  Consider consulting with healthcare professionals for personalized advice.
                </p>
              </div>

              {/* Ad Placeholder */}
              <div className="bg-neutral-100 rounded-lg p-6 border border-dashed border-neutral-300 flex items-center justify-center">
                <p className="text-neutral-500 text-center">Advertisement Placeholder</p>
              </div>
            </div>
          </div>
        </div>
        </div>
        </main>

        <Footer 
          categories={getCategoriesWithCounts(calculatorsData as Calculator[])} 
          popularCalculators={popularCalculators.map(calc => ({ title: calc.title, slug: calc.slug }))} 
        />
      </div>
    </>
  );
};

export default LifeExpectancyHealthRiskCalculator;

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  const popularCalculators = getPopularCalculators(calculators, 5);
  
  // Get related health calculators
  const relatedCalculatorSlugs = [
    'bmi-calculator',
    'bmr-calculator',
    'body-fat-percentage-calculator',
    'health-age-biological-age-calculator',
    'heart-rate-zone-calculator',
    'stress-level-recovery-calculator',
    'calorie-calculator',
    'water-intake-calculator'
  ];
  
  const relatedCalculators = calculators.filter(calc =>
    relatedCalculatorSlugs.includes(calc.slug)
  );
  
  return {
    props: {
      popularCalculators,
      relatedCalculators,
    },
  };
};
