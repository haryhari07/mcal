import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiHeart, FiActivity, FiUser, FiTrendingUp } from 'react-icons/fi';
import { useAuth } from '../../contexts/AuthContext';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import SavedCalculations, { SavedCalculationsRef } from '../../components/SavedCalculations';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface HealthAgeCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const HealthAgeCalculator = ({ calculator, relatedCalculators, popularCalculators }: HealthAgeCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [chronologicalAge, setChronologicalAge] = useState<number>(0);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  
  // Lifestyle factors
  const [smokingStatus, setSmokingStatus] = useState<'never' | 'former' | 'current'>('never');
  const [exerciseFrequency, setExerciseFrequency] = useState<'none' | 'light' | 'moderate' | 'heavy'>('moderate');
  const [dietQuality, setDietQuality] = useState<'poor' | 'average' | 'good' | 'excellent'>('good');
  const [sleepHours, setSleepHours] = useState<number>(7);
  const [stressLevel, setStressLevel] = useState<'low' | 'moderate' | 'high'>('moderate');
  const [alcoholConsumption, setAlcoholConsumption] = useState<'none' | 'light' | 'moderate' | 'heavy'>('light');
  
  // Health metrics
  const [bmi, setBmi] = useState<number>(0);
  const [bloodPressure, setBloodPressure] = useState<'normal' | 'elevated' | 'high'>('normal');
  const [cholesterolLevel, setCholesterolLevel] = useState<'normal' | 'borderline' | 'high'>('normal');
  const [familyHistory, setFamilyHistory] = useState<'none' | 'some' | 'significant'>('none');
  
  // Results state
  const [biologicalAge, setBiologicalAge] = useState<number | null>(null);
  const [ageDifference, setAgeDifference] = useState<number | null>(null);
  const [healthScore, setHealthScore] = useState<number | null>(null);
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Calculate biological age based on lifestyle and health factors
  const calculateBiologicalAge = () => {
    if (!chronologicalAge) return;

    let ageModifier = 0;
    let score = 100; // Start with perfect health score
    const newRecommendations: string[] = [];

    // Smoking impact
    switch (smokingStatus) {
      case 'current':
        ageModifier += 8;
        score -= 25;
        newRecommendations.push('Quit smoking to significantly improve your health age');
        break;
      case 'former':
        ageModifier += 2;
        score -= 5;
        break;
      case 'never':
        ageModifier -= 1;
        score += 5;
        break;
    }

    // Exercise impact
    switch (exerciseFrequency) {
      case 'none':
        ageModifier += 5;
        score -= 20;
        newRecommendations.push('Start regular exercise to reduce your biological age');
        break;
      case 'light':
        ageModifier += 1;
        score -= 5;
        newRecommendations.push('Increase exercise frequency for better health benefits');
        break;
      case 'moderate':
        ageModifier -= 2;
        score += 10;
        break;
      case 'heavy':
        ageModifier -= 4;
        score += 15;
        break;
    }

    // Diet quality impact
    switch (dietQuality) {
      case 'poor':
        ageModifier += 4;
        score -= 15;
        newRecommendations.push('Improve your diet with more fruits, vegetables, and whole grains');
        break;
      case 'average':
        ageModifier += 1;
        score -= 5;
        newRecommendations.push('Consider upgrading to a more nutritious diet');
        break;
      case 'good':
        ageModifier -= 1;
        score += 5;
        break;
      case 'excellent':
        ageModifier -= 3;
        score += 10;
        break;
    }

    // Sleep impact
    if (sleepHours < 6) {
      ageModifier += 3;
      score -= 15;
      newRecommendations.push('Aim for 7-9 hours of sleep per night');
    } else if (sleepHours > 9) {
      ageModifier += 1;
      score -= 5;
      newRecommendations.push('Consider if you need that much sleep or if there are underlying issues');
    } else if (sleepHours >= 7 && sleepHours <= 8) {
      ageModifier -= 1;
      score += 5;
    }

    // Stress level impact
    switch (stressLevel) {
      case 'high':
        ageModifier += 3;
        score -= 15;
        newRecommendations.push('Practice stress management techniques like meditation or yoga');
        break;
      case 'moderate':
        ageModifier += 1;
        score -= 5;
        break;
      case 'low':
        ageModifier -= 2;
        score += 10;
        break;
    }

    // Alcohol consumption impact
    switch (alcoholConsumption) {
      case 'heavy':
        ageModifier += 4;
        score -= 20;
        newRecommendations.push('Reduce alcohol consumption for better health');
        break;
      case 'moderate':
        ageModifier += 1;
        score -= 5;
        break;
      case 'light':
        ageModifier -= 1;
        score += 5;
        break;
      case 'none':
        ageModifier -= 1;
        score += 5;
        break;
    }

    // BMI impact
    if (bmi > 0) {
      if (bmi < 18.5) {
        ageModifier += 2;
        score -= 10;
        newRecommendations.push('Consider gaining weight to reach a healthy BMI range');
      } else if (bmi > 30) {
        ageModifier += 5;
        score -= 20;
        newRecommendations.push('Weight loss can significantly improve your health age');
      } else if (bmi > 25) {
        ageModifier += 2;
        score -= 10;
        newRecommendations.push('Maintain a healthy weight in the normal BMI range');
      } else if (bmi >= 18.5 && bmi <= 24.9) {
        ageModifier -= 1;
        score += 5;
      }
    }

    // Blood pressure impact
    switch (bloodPressure) {
      case 'high':
        ageModifier += 4;
        score -= 20;
        newRecommendations.push('Work with your doctor to manage high blood pressure');
        break;
      case 'elevated':
        ageModifier += 2;
        score -= 10;
        newRecommendations.push('Monitor and work to lower your blood pressure');
        break;
      case 'normal':
        ageModifier -= 1;
        score += 5;
        break;
    }

    // Cholesterol impact
    switch (cholesterolLevel) {
      case 'high':
        ageModifier += 3;
        score -= 15;
        newRecommendations.push('Work on lowering cholesterol through diet and exercise');
        break;
      case 'borderline':
        ageModifier += 1;
        score -= 5;
        newRecommendations.push('Monitor cholesterol levels and consider lifestyle changes');
        break;
      case 'normal':
        ageModifier -= 1;
        score += 5;
        break;
    }

    // Family history impact
    switch (familyHistory) {
      case 'significant':
        ageModifier += 3;
        score -= 10;
        newRecommendations.push('Regular health screenings are important given your family history');
        break;
      case 'some':
        ageModifier += 1;
        score -= 5;
        break;
      case 'none':
        ageModifier -= 1;
        score += 5;
        break;
    }

    // Gender-specific adjustments
    if (gender === 'female') {
      ageModifier -= 2; // Women generally have longer life expectancy
      score += 5;
    }

    // Calculate final biological age
    const finalBiologicalAge = Math.max(chronologicalAge + ageModifier, chronologicalAge * 0.7);
    const difference = finalBiologicalAge - chronologicalAge;
    const finalScore = Math.max(0, Math.min(100, score));

    // Add positive recommendations if doing well
    if (difference <= -3) {
      newRecommendations.unshift('Excellent! Keep up your healthy lifestyle habits');
    } else if (difference <= 0) {
      newRecommendations.unshift('Good job! Your lifestyle is keeping you young');
    }

    setBiologicalAge(finalBiologicalAge);
    setAgeDifference(difference);
    setHealthScore(finalScore);
    setRecommendations(newRecommendations);
    setIsCalculated(true);
  };

  // Refs for the result section and saved calculations
  const resultRef = useRef<HTMLDivElement>(null);
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle print, save, and share actions
  const handlePrint = () => {
    window.print();
  };

  const handleSave = async () => {
    if (!isCalculated) {
      alert('Please calculate first');
      return;
    }

    if (!isAuthenticated) {
      router.push('/signin');
      return;
    }

    try {
      const calculationData = {
        chronologicalAge,
        gender,
        smokingStatus,
        exerciseFrequency,
        dietQuality,
        sleepHours,
        stressLevel,
        alcoholConsumption,
        bmi,
        bloodPressure,
        cholesterolLevel,
        familyHistory,
        biologicalAge,
        ageDifference,
        healthScore,
        recommendations,
        calculatedAt: new Date().toISOString()
      };

      const response = await fetch('/api/calculations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          calculatorId: 'health-age-biological-age-calculator',
          data: calculationData
        })
      });

      if (response.ok) {
        alert('Calculation saved successfully!');
        savedCalculationsRef.current?.refresh();
      } else {
        alert('Failed to save calculation');
      }
    } catch (error) {
      console.error('Error saving calculation:', error);
      alert('Failed to save calculation');
    }
  };

  const handleShare = async () => {
    if (!isCalculated) {
      alert('Please calculate first');
      return;
    }

    const shareData = {
      title: 'Health Age Calculator Results',
      text: `My biological age is ${biologicalAge?.toFixed(1)} years (${ageDifference && ageDifference > 0 ? '+' : ''}${ageDifference?.toFixed(1)} years vs chronological age)`,
      url: window.location.href
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard!');
    }
  };

  const handleSaveCalculation = async () => {
    if (!biologicalAge || !user) return;

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          calculator_type: 'health-age-biological-age-calculator',
          inputs: {
            chronologicalAge,
            gender,
            smokingStatus,
            exerciseFrequency,
            dietQuality,
            sleepHours,
            stressLevel,
            alcoholConsumption,
            bmi,
            bloodPressure,
            cholesterolLevel,
            familyHistory
          },
          title: `Biological Age: ${biologicalAge.toFixed(1)} years`,
          result: {
            biologicalAge,
            ageDifference,
            healthScore,
            recommendations
          }
        }),
      });

      if (response.ok) {
        alert('Calculation saved successfully!');
        if (savedCalculationsRef.current) {
          savedCalculationsRef.current.refresh();
        }
      } else {
        alert('Failed to save calculation');
      }
    } catch (error) {
      console.error('Error saving calculation:', error);
      alert('Failed to save calculation');
    }
  };

  // Get health score color
  const getHealthScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  // Get age difference color
  const getAgeDifferenceColor = (difference: number) => {
    if (difference <= -2) return 'text-green-600';
    if (difference <= 2) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Health Age & Biological Age Calculator | Modern Calculator</title>
        <meta name="description" content="Calculate your biological age based on lifestyle factors. Compare your health age to chronological age and get personalized health recommendations." />
        <meta name="keywords" content="biological age calculator, health age, longevity calculator, lifestyle assessment, health score, aging calculator" />
        <link rel="canonical" href="https://calculatorhub.com/calculator/health-age-biological-age-calculator" />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb 
            items={getCalculatorBreadcrumbs('health-age-biological-age-calculator')} 
          />

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Main Calculator */}
            <div className="lg:col-span-3">
              <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                <div className="flex items-center mb-6">
                  <FiHeart className="text-3xl text-primary mr-3" />
                  <h1 className="text-3xl font-bold text-gray-900">Health Age & Biological Age Calculator</h1>
                </div>

                <p className="text-gray-600 mb-8">
                  Discover your biological age based on lifestyle factors and health metrics. Compare your health age to your chronological age and get personalized recommendations for healthier living.
                </p>

                {/* Input Fields */}
                <div className="space-y-8">
                  {/* Basic Information */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4 flex items-center">
                      <FiUser className="mr-2 text-primary" />
                      Basic Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Chronological Age *
                        </label>
                        <input
                          type="number"
                          min="18"
                          max="100"
                          value={chronologicalAge || ''}
                          onChange={(e) => setChronologicalAge(Number(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                          placeholder="Your actual age"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Gender
                        </label>
                        <select
                          value={gender}
                          onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Lifestyle Factors */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4 flex items-center">
                      <FiActivity className="mr-2 text-primary" />
                      Lifestyle Factors
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Smoking Status
                        </label>
                        <select
                          value={smokingStatus}
                          onChange={(e) => setSmokingStatus(e.target.value as 'never' | 'former' | 'current')}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <option value="never">Never smoked</option>
                          <option value="former">Former smoker</option>
                          <option value="current">Current smoker</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Exercise Frequency
                        </label>
                        <select
                          value={exerciseFrequency}
                          onChange={(e) => setExerciseFrequency(e.target.value as 'none' | 'light' | 'moderate' | 'heavy')}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <option value="none">No regular exercise</option>
                          <option value="light">Light (1-2 times/week)</option>
                          <option value="moderate">Moderate (3-4 times/week)</option>
                          <option value="heavy">Heavy (5+ times/week)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Diet Quality
                        </label>
                        <select
                          value={dietQuality}
                          onChange={(e) => setDietQuality(e.target.value as 'poor' | 'average' | 'good' | 'excellent')}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <option value="poor">Poor (fast food, processed)</option>
                          <option value="average">Average (mixed diet)</option>
                          <option value="good">Good (balanced, some healthy foods)</option>
                          <option value="excellent">Excellent (whole foods, balanced)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Sleep Hours per Night
                        </label>
                        <input
                          type="number"
                          min="3"
                          max="12"
                          step="0.5"
                          value={sleepHours}
                          onChange={(e) => setSleepHours(Number(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Stress Level
                        </label>
                        <select
                          value={stressLevel}
                          onChange={(e) => setStressLevel(e.target.value as 'low' | 'moderate' | 'high')}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <option value="low">Low stress</option>
                          <option value="moderate">Moderate stress</option>
                          <option value="high">High stress</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Alcohol Consumption
                        </label>
                        <select
                          value={alcoholConsumption}
                          onChange={(e) => setAlcoholConsumption(e.target.value as 'none' | 'light' | 'moderate' | 'heavy')}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <option value="none">None</option>
                          <option value="light">Light (1-3 drinks/week)</option>
                          <option value="moderate">Moderate (4-7 drinks/week)</option>
                          <option value="heavy">Heavy (8+ drinks/week)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Health Metrics */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4 flex items-center">
                      <FiTrendingUp className="mr-2 text-primary" />
                      Health Metrics
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          BMI (optional)
                        </label>
                        <input
                          type="number"
                          min="10"
                          max="50"
                          step="0.1"
                          value={bmi || ''}
                          onChange={(e) => setBmi(Number(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                          placeholder="Body Mass Index"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Blood Pressure
                        </label>
                        <select
                          value={bloodPressure}
                          onChange={(e) => setBloodPressure(e.target.value as 'normal' | 'elevated' | 'high')}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <option value="normal">Normal (&lt;120/80)</option>
                          <option value="elevated">Elevated (120-139/80-89)</option>
                          <option value="high">High (≥140/90)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Cholesterol Level
                        </label>
                        <select
                          value={cholesterolLevel}
                          onChange={(e) => setCholesterolLevel(e.target.value as 'normal' | 'borderline' | 'high')}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <option value="normal">Normal (&lt;200 mg/dL)</option>
                          <option value="borderline">Borderline (200-239 mg/dL)</option>
                          <option value="high">High (≥240 mg/dL)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Family History of Disease
                        </label>
                        <select
                          value={familyHistory}
                          onChange={(e) => setFamilyHistory(e.target.value as 'none' | 'some' | 'significant')}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <option value="none">No significant history</option>
                          <option value="some">Some family history</option>
                          <option value="significant">Significant family history</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Calculate Button */}
                <button
                  onClick={calculateBiologicalAge}
                  disabled={!chronologicalAge}
                  className="w-full mt-8 bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  Calculate My Health Age
                </button>

                {/* Results */}
                {isCalculated && biologicalAge && ageDifference !== null && healthScore !== null && (
                  <div ref={resultRef} className="mt-8 p-6 bg-gray-50 rounded-lg border border-gray-200">
                    <h3 className="text-xl font-bold mb-6 flex items-center">
                      <FiHeart className="mr-2 text-primary" />
                      Your Health Age Results
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                      <div className="bg-white p-4 rounded-lg text-center">
                        <h4 className="font-semibold text-gray-700 mb-2">Biological Age</h4>
                        <p className="text-3xl font-bold text-primary">{biologicalAge.toFixed(1)}</p>
                        <p className="text-sm text-gray-600">years</p>
                      </div>
                      
                      <div className="bg-white p-4 rounded-lg text-center">
                        <h4 className="font-semibold text-gray-700 mb-2">Age Difference</h4>
                        <p className={`text-3xl font-bold ${getAgeDifferenceColor(ageDifference)}`}>
                          {ageDifference > 0 ? '+' : ''}{ageDifference.toFixed(1)}
                        </p>
                        <p className="text-sm text-gray-600">vs chronological age</p>
                      </div>

                      <div className="bg-white p-4 rounded-lg text-center">
                        <h4 className="font-semibold text-gray-700 mb-2">Health Score</h4>
                        <p className={`text-3xl font-bold ${getHealthScoreColor(healthScore)}`}>
                          {healthScore.toFixed(0)}
                        </p>
                        <p className="text-sm text-gray-600">out of 100</p>
                      </div>
                    </div>

                    {/* Recommendations */}
                    {recommendations.length > 0 && (
                      <div className="bg-white p-4 rounded-lg">
                        <h4 className="font-semibold text-primary mb-3">Personalized Recommendations</h4>
                        <ul className="space-y-2">
                          {recommendations.map((recommendation, index) => (
                            <li key={index} className="flex items-start">
                              <span className="text-primary mr-2">•</span>
                              <span className="text-gray-700">{recommendation}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex space-x-4 mt-4">
                      <button
                        onClick={handlePrint}
                        className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                      >
                        <FiPrinter className="mr-1" /> Print
                      </button>
                      <button
                        onClick={handleSave}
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

                {/* Educational Content */}
                <div className="mt-8 p-6 bg-blue-50 rounded-lg border border-blue-200">
                  <h3 className="text-lg font-bold mb-4 text-blue-900">Understanding Biological Age</h3>
                  <div className="space-y-3 text-blue-800">
                    <p>
                      <strong>Biological Age:</strong> A measure of how well your body is aging based on lifestyle and health factors, compared to your chronological age.
                    </p>
                    <p>
                      <strong>Key Factors:</strong> Exercise, diet, sleep, stress management, and avoiding harmful habits like smoking significantly impact biological age.
                    </p>
                    <p>
                      <strong>Reversible:</strong> Unlike chronological age, biological age can be improved through positive lifestyle changes.
                    </p>
                    <p>
                      <strong>Note:</strong> This calculator provides estimates for educational purposes. Consult healthcare professionals for comprehensive health assessment.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 space-y-6">
                {/* Related Calculators */}
                <RelatedCalculators 
                  currentCalculatorId="health-age-biological-age-calculator"
                  calculators={relatedCalculators}
                />

                {/* Save Calculation */}
                {isAuthenticated && (
                  <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-4">
                    <h3 className="font-semibold text-neutral-900 mb-3">Save Calculation</h3>
                    <button
                      onClick={handleSaveCalculation}
                      disabled={!biologicalAge}
                      className="w-full px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-dark disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors text-sm"
                    >
                      <FiBookmark className="inline mr-2" />
                      Save Results
                    </button>
                  </div>
                )}

                {/* Saved Calculations */}
                {isAuthenticated && (
                  <SavedCalculations
                    ref={savedCalculationsRef}
                    calculatorType="health-age-biological-age-calculator"
                    onLoad={(data) => {
                      setChronologicalAge(data.chronologicalAge || 0);
                      setGender(data.gender || 'male');
                      setSmokingStatus(data.smokingStatus || 'never');
                      setExerciseFrequency(data.exerciseFrequency || 'moderate');
                      setDietQuality(data.dietQuality || 'good');
                      setSleepHours(data.sleepHours || 7);
                      setStressLevel(data.stressLevel || 'moderate');
                      setAlcoholConsumption(data.alcoholConsumption || 'light');
                      setBmi(data.bmi || 0);
                      setBloodPressure(data.bloodPressure || 'normal');
                      setCholesterolLevel(data.cholesterolLevel || 'normal');
                      setFamilyHistory(data.familyHistory || 'none');
                      setBiologicalAge(data.biologicalAge);
                      setAgeDifference(data.ageDifference);
                      setHealthScore(data.healthScore);
                      setRecommendations(data.recommendations || []);
                      setIsCalculated(true);
                    }}
                  />
                )}

                {/* Health Tips */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-4">
                  <h3 className="font-semibold text-neutral-900 mb-3">Health Tips</h3>
                  <div className="text-sm text-neutral-600 space-y-2">
                    <p>• Regular exercise can reduce biological age by 5-10 years</p>
                    <p>• Quality sleep (7-9 hours) is crucial for cellular repair</p>
                    <p>• Mediterranean diet patterns promote longevity</p>
                    <p>• Stress management techniques improve health outcomes</p>
                  </div>
                </div>

                {/* Advertisement Placeholder */}
                <div className="bg-neutral-100 rounded-lg border border-neutral-200 p-8 text-center">
                  <div className="text-neutral-500 text-sm">Advertisement</div>
                  <div className="text-neutral-400 text-xs mt-1">300x250</div>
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
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculator = calculatorsData.find(calc => calc.slug === 'health-age-biological-age-calculator');
  
  if (!calculator) {
    return { notFound: true };
  }

  const relatedCalculatorSlugs = [
    'bmi-calculator', 'calorie-calculator', 'body-fat-percentage-calculator',
    'ideal-weight-calculator', 'water-intake-calculator'
  ];
  
  const relatedCalculators = calculatorsData.filter(calc => 
    relatedCalculatorSlugs.includes(calc.slug)
  ).slice(0, 6);

  const popularCalculators = getPopularCalculators(calculatorsData as Calculator[], 6);

  return {
    props: {
      calculator,
      relatedCalculators,
      popularCalculators
    }
  };
};

export default HealthAgeCalculator;
