import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';

import { FiHeart, FiActivity, FiClock, FiUser, FiPrinter, FiSave, FiShare2, FiBookmark } from 'react-icons/fi';
import { useAuth } from '../../contexts/AuthContext';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import SavedCalculations, { SavedCalculationsRef } from '../../components/SavedCalculations';
import { Calculator } from '../../types';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';
import { getCalculatorsByCategory, searchCalculators } from '../../utils/search';
import calculatorsData from '../../data/calculators.json';

interface StressAssessment {
  heartRateData: {
    restingHR: number;
    currentHR: number;
    age: number;
  };
  questionnaire: {
    sleepQuality: number;
    workStress: number;
    physicalSymptoms: number;
    emotionalState: number;
    energyLevel: number;
    socialSupport: number;
    exerciseFrequency: number;
    relaxationTime: number;
  };
}

interface StressResult {
  overallStressScore: number;
  stressLevel: 'low' | 'moderate' | 'high' | 'severe';
  recoveryScore: number;
  recoveryStatus: 'excellent' | 'good' | 'needs-improvement' | 'poor';
  heartRateStress: number;
  questionnaireStress: number;
  recommendations: {
    immediate: string[];
    shortTerm: string[];
    longTerm: string[];
  };
  riskFactors: string[];
  strengths: string[];
}

interface StressCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const StressLevelRecoveryCalculator = ({ calculator, relatedCalculators, popularCalculators }: StressCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // Refs
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const [assessmentMethod, setAssessmentMethod] = useState<'combined' | 'heartrate' | 'questionnaire'>('combined');
  
  // Heart Rate Data
  const [restingHR, setRestingHR] = useState<string>('');
  const [currentHR, setCurrentHR] = useState<string>('');
  const [age, setAge] = useState<string>('');
  
  // Questionnaire Data
  const [sleepQuality, setSleepQuality] = useState<number>(5);
  const [workStress, setWorkStress] = useState<number>(5);
  const [physicalSymptoms, setPhysicalSymptoms] = useState<number>(5);
  const [emotionalState, setEmotionalState] = useState<number>(5);
  const [energyLevel, setEnergyLevel] = useState<number>(5);
  const [socialSupport, setSocialSupport] = useState<number>(5);
  const [exerciseFrequency, setExerciseFrequency] = useState<number>(5);
  const [relaxationTime, setRelaxationTime] = useState<number>(5);
  
  const [result, setResult] = useState<StressResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const calculateHeartRateStress = (resting: number, current: number, userAge: number): number => {
    const maxHR = 220 - userAge;
    const hrReserve = maxHR - resting;
    const currentIntensity = (current - resting) / hrReserve;
    
    // Convert to stress score (0-100)
    let stressScore = 0;
    
    if (currentIntensity < 0.3) {
      stressScore = 10; // Very low stress
    } else if (currentIntensity < 0.5) {
      stressScore = 25; // Low stress
    } else if (currentIntensity < 0.7) {
      stressScore = 50; // Moderate stress
    } else if (currentIntensity < 0.85) {
      stressScore = 75; // High stress
    } else {
      stressScore = 90; // Very high stress
    }
    
    return Math.min(100, Math.max(0, stressScore));
  };

  const calculateQuestionnaireStress = (responses: StressAssessment['questionnaire']): number => {
    // Invert positive factors (higher values = lower stress)
    const sleepScore = (10 - responses.sleepQuality) * 10;
    const energyScore = (10 - responses.energyLevel) * 10;
    const socialScore = (10 - responses.socialSupport) * 10;
    const exerciseScore = (10 - responses.exerciseFrequency) * 10;
    const relaxationScore = (10 - responses.relaxationTime) * 10;
    
    // Direct stress factors (higher values = higher stress)
    const workScore = responses.workStress * 10;
    const physicalScore = responses.physicalSymptoms * 10;
    const emotionalScore = responses.emotionalState * 10;
    
    const totalScore = (sleepScore + energyScore + socialScore + exerciseScore + relaxationScore + 
                       workScore + physicalScore + emotionalScore) / 8;
    
    return Math.min(100, Math.max(0, totalScore));
  };

  const calculateRecoveryScore = (stressScore: number, responses: StressAssessment['questionnaire']): number => {
    // Recovery factors
    const sleepFactor = responses.sleepQuality * 2;
    const exerciseFactor = responses.exerciseFrequency * 1.5;
    const relaxationFactor = responses.relaxationTime * 1.5;
    const socialFactor = responses.socialSupport * 1;
    const energyFactor = responses.energyLevel * 1;
    
    const recoveryCapacity = (sleepFactor + exerciseFactor + relaxationFactor + socialFactor + energyFactor) / 7 * 10;
    
    // Adjust for current stress level
    const stressAdjustment = (100 - stressScore) / 100;
    
    return Math.min(100, recoveryCapacity * stressAdjustment);
  };

  const generateRecommendations = (stressScore: number, recoveryScore: number, responses: StressAssessment['questionnaire']) => {
    const immediate: string[] = [];
    const shortTerm: string[] = [];
    const longTerm: string[] = [];
    const riskFactors: string[] = [];
    const strengths: string[] = [];

    // Immediate recommendations based on stress level
    if (stressScore > 70) {
      immediate.push('Take 5-10 deep breaths right now');
      immediate.push('Step away from stressful situations if possible');
      immediate.push('Practice progressive muscle relaxation');
    } else if (stressScore > 50) {
      immediate.push('Take a short walk or stretch');
      immediate.push('Listen to calming music');
    } else {
      immediate.push('Maintain current stress management practices');
    }

    // Analyze individual factors
    if (responses.sleepQuality < 5) {
      riskFactors.push('Poor sleep quality');
      shortTerm.push('Establish a consistent sleep schedule');
      longTerm.push('Create an optimal sleep environment');
    } else if (responses.sleepQuality > 7) {
      strengths.push('Good sleep quality');
    }

    if (responses.workStress > 7) {
      riskFactors.push('High work-related stress');
      shortTerm.push('Practice time management techniques');
      longTerm.push('Consider discussing workload with supervisor');
    }

    if (responses.physicalSymptoms > 7) {
      riskFactors.push('Physical stress symptoms');
      immediate.push('Consider consulting a healthcare provider');
      shortTerm.push('Monitor physical symptoms closely');
    }

    if (responses.emotionalState > 7) {
      riskFactors.push('Emotional distress');
      shortTerm.push('Practice mindfulness or meditation');
      longTerm.push('Consider counseling or therapy');
    }

    if (responses.energyLevel < 4) {
      riskFactors.push('Low energy levels');
      shortTerm.push('Evaluate nutrition and hydration');
      longTerm.push('Consider medical evaluation for fatigue');
    } else if (responses.energyLevel > 7) {
      strengths.push('Good energy levels');
    }

    if (responses.socialSupport < 4) {
      riskFactors.push('Limited social support');
      longTerm.push('Build stronger social connections');
      longTerm.push('Join support groups or communities');
    } else if (responses.socialSupport > 7) {
      strengths.push('Strong social support network');
    }

    if (responses.exerciseFrequency < 4) {
      riskFactors.push('Insufficient physical activity');
      shortTerm.push('Start with 10-15 minutes of daily movement');
      longTerm.push('Develop a regular exercise routine');
    } else if (responses.exerciseFrequency > 7) {
      strengths.push('Regular exercise routine');
    }

    if (responses.relaxationTime < 4) {
      riskFactors.push('Insufficient relaxation time');
      immediate.push('Schedule 10 minutes for relaxation today');
      shortTerm.push('Block out daily time for relaxation');
    } else if (responses.relaxationTime > 7) {
      strengths.push('Good work-life balance');
    }

    // General recommendations
    if (recoveryScore < 50) {
      longTerm.push('Focus on building resilience through stress management techniques');
      longTerm.push('Consider professional stress management coaching');
    }

    return { immediate, shortTerm, longTerm, riskFactors, strengths };
  };

  const assessStressAndRecovery = (): StressResult | null => {
    let heartRateStress = 0;
    let questionnaireStress = 0;
    let overallStressScore = 0;

    const questionnaireData = {
      sleepQuality,
      workStress,
      physicalSymptoms,
      emotionalState,
      energyLevel,
      socialSupport,
      exerciseFrequency,
      relaxationTime,
    };

    // Calculate questionnaire stress
    questionnaireStress = calculateQuestionnaireStress(questionnaireData);

    // Calculate heart rate stress if data is available
    if (assessmentMethod !== 'questionnaire' && restingHR && currentHR && age) {
      const resting = parseInt(restingHR);
      const current = parseInt(currentHR);
      const userAge = parseInt(age);
      
      if (!isNaN(resting) && !isNaN(current) && !isNaN(userAge)) {
        heartRateStress = calculateHeartRateStress(resting, current, userAge);
      }
    }

    // Combine scores based on assessment method
    switch (assessmentMethod) {
      case 'combined':
        if (heartRateStress > 0) {
          overallStressScore = (heartRateStress * 0.4) + (questionnaireStress * 0.6);
        } else {
          overallStressScore = questionnaireStress;
        }
        break;
      case 'heartrate':
        overallStressScore = heartRateStress;
        break;
      case 'questionnaire':
        overallStressScore = questionnaireStress;
        break;
    }

    const recoveryScore = calculateRecoveryScore(overallStressScore, questionnaireData);
    const recommendations = generateRecommendations(overallStressScore, recoveryScore, questionnaireData);

    let stressLevel: 'low' | 'moderate' | 'high' | 'severe';
    if (overallStressScore < 30) stressLevel = 'low';
    else if (overallStressScore < 50) stressLevel = 'moderate';
    else if (overallStressScore < 75) stressLevel = 'high';
    else stressLevel = 'severe';

    let recoveryStatus: 'excellent' | 'good' | 'needs-improvement' | 'poor';
    if (recoveryScore >= 80) recoveryStatus = 'excellent';
    else if (recoveryScore >= 60) recoveryStatus = 'good';
    else if (recoveryScore >= 40) recoveryStatus = 'needs-improvement';
    else recoveryStatus = 'poor';

    return {
      overallStressScore: Math.round(overallStressScore),
      stressLevel,
      recoveryScore: Math.round(recoveryScore),
      recoveryStatus,
      heartRateStress: Math.round(heartRateStress),
      questionnaireStress: Math.round(questionnaireStress),
      recommendations,
      riskFactors: recommendations.riskFactors,
      strengths: recommendations.strengths,
    };
  };

  const handleAssess = async () => {
    setIsLoading(true);
    
    const assessmentResult = assessStressAndRecovery();
    setResult(assessmentResult);

    if (user && assessmentResult) {
      try {
        await fetch('/api/save-calculation', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: user.id,
            calculationType: 'stress-level-recovery-calculator',
            inputs: {
              assessmentMethod,
              heartRateData: { restingHR, currentHR, age },
              questionnaire: {
                sleepQuality, workStress, physicalSymptoms, emotionalState,
                energyLevel, socialSupport, exerciseFrequency, relaxationTime
              }
            },
            result: assessmentResult,
            timestamp: new Date().toISOString(),
          }),
        });
      } catch (error) {
        console.error('Error saving calculation:', error);
      }
    }

    setIsLoading(false);
  };

  // Print functionality
  const handlePrint = () => {
    if (result) {
      const printContent = `
        Stress Level & Recovery Assessment Results
        ==========================================
        
        Overall Stress Score: ${result.overallStressScore}/100 (${result.stressLevel})
        Recovery Score: ${result.recoveryScore}/100 (${result.recoveryStatus})
        
        Assessment Method: ${assessmentMethod}
        ${assessmentMethod !== 'questionnaire' ? `Heart Rate Stress: ${result.heartRateStress}/100` : ''}
        Questionnaire Stress: ${result.questionnaireStress}/100
        
        Risk Factors:
        ${result.riskFactors.map(factor => `• ${factor}`).join('\n')}
        
        Strengths:
        ${result.strengths.map(strength => `• ${strength}`).join('\n')}
        
        Immediate Recommendations:
        ${result.recommendations.immediate.map(rec => `• ${rec}`).join('\n')}
        
        Generated on: ${new Date().toLocaleDateString()}
      `;
      
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`<pre>${printContent}</pre>`);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  // Save functionality
  const handleSave = async () => {
    if (!result) {
      alert('Please calculate your stress assessment first.');
      return;
    }

    try {
      if (isAuthenticated && user) {
        // Save to user account
        const response = await fetch('/api/save-calculation', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: user.id,
            calculationType: 'stress-level-recovery-calculator',
            inputs: {
              assessmentMethod,
              heartRateData: { restingHR, currentHR, age },
              questionnaire: {
                sleepQuality, workStress, physicalSymptoms, emotionalState,
                energyLevel, socialSupport, exerciseFrequency, relaxationTime
              }
            },
            result,
            timestamp: new Date().toISOString(),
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
      } else {
        // Save locally
        const savedCalculations = JSON.parse(localStorage.getItem('savedStressCalculations') || '[]');
        const newCalculation = {
          id: Date.now().toString(),
          assessmentMethod,
          heartRateData: { restingHR, currentHR, age },
          questionnaire: {
            sleepQuality, workStress, physicalSymptoms, emotionalState,
            energyLevel, socialSupport, exerciseFrequency, relaxationTime
          },
          result,
          timestamp: new Date().toISOString(),
        };
        
        savedCalculations.unshift(newCalculation);
        localStorage.setItem('savedStressCalculations', JSON.stringify(savedCalculations.slice(0, 10)));
        alert('Calculation saved locally!');
        
        if (savedCalculationsRef.current) {
          savedCalculationsRef.current.refresh();
        }
      }
    } catch (error) {
      console.error('Error saving calculation:', error);
      alert('Failed to save calculation. Please try again.');
    }
  };

  const handleShare = () => {
    // Create shareable URL with query parameters
    if (result) {
      const url = new URL(window.location.href);
      url.searchParams.set('stress', result.overallStressScore.toString());
      url.searchParams.set('recovery', result.recoveryScore.toString());
      url.searchParams.set('level', result.stressLevel);
      
      // Copy to clipboard
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };
  
  // Handle loading a saved calculation
  const handleLoadSavedCalculation = (calculation: any) => {
    // Set the assessment method
    setAssessmentMethod(calculation.assessmentMethod);
    
    // Set heart rate data
    if (calculation.heartRateData) {
      setRestingHR(calculation.heartRateData.restingHR?.toString() || '');
      setCurrentHR(calculation.heartRateData.currentHR?.toString() || '');
      setAge(calculation.heartRateData.age?.toString() || '');
    }
    
    // Set questionnaire data
    if (calculation.questionnaire) {
      setSleepQuality(calculation.questionnaire.sleepQuality || 5);
      setWorkStress(calculation.questionnaire.workStress || 5);
      setPhysicalSymptoms(calculation.questionnaire.physicalSymptoms || 5);
      setEmotionalState(calculation.questionnaire.emotionalState || 5);
      setEnergyLevel(calculation.questionnaire.energyLevel || 5);
      setSocialSupport(calculation.questionnaire.socialSupport || 5);
      setExerciseFrequency(calculation.questionnaire.exerciseFrequency || 5);
      setRelaxationTime(calculation.questionnaire.relaxationTime || 5);
    }
    
    // Set result if available
    if (calculation.result) {
      setResult(calculation.result);
    }
    
    // Scroll to calculator
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getStressColor = (level: string) => {
    switch (level) {
      case 'low': return 'text-green-600';
      case 'moderate': return 'text-yellow-600';
      case 'high': return 'text-orange-600';
      case 'severe': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStressBgColor = (level: string) => {
    switch (level) {
      case 'low': return 'bg-green-50 border-green-200';
      case 'moderate': return 'bg-yellow-50 border-yellow-200';
      case 'high': return 'bg-orange-50 border-orange-200';
      case 'severe': return 'bg-red-50 border-red-200';
      default: return 'bg-gray-50 border-gray-200';
    }
  };

  const getRecoveryColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'text-green-600';
      case 'good': return 'text-blue-600';
      case 'needs-improvement': return 'text-yellow-600';
      case 'poor': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <>
      <Head>
        <title>Stress Level & Recovery Calculator - Assess Your Stress Balance</title>
        <meta name="description" content="Assess your stress levels and recovery capacity using heart rate data and comprehensive questionnaire. Get personalized stress management recommendations." />
        <meta name="keywords" content="stress assessment, recovery calculator, stress management, heart rate variability, wellness" />
        <link rel="canonical" href="https://mcalculator.com/calculator/stress-level-recovery-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
          <div className="container-custom">
            <Breadcrumb
              items={[
                { label: 'Home', href: '/' },
                { label: 'Health Calculators', href: '/health-calculators' },
                { label: 'Stress Level & Recovery Calculator' }
              ]}
            />

            <div className="flex flex-col lg:flex-row gap-8">
            {/* Main Content */}
            <div className="lg:w-2/3">
              <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
                <div className="flex justify-between items-center mb-6">
                  <h1 className="text-3xl font-bold text-gray-900">Stress Level & Recovery Calculator</h1>
                  <button
                    onClick={handleSave}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                  >
                    <FiBookmark className="h-4 w-4" />
                    Save
                  </button>
                </div>
                
                <p className="text-gray-600 mb-6">
                   Assess your current stress levels and recovery capacity to achieve better stress-life balance.
                 </p>

                 {/* Assessment Method Selection */}
                 <div className="mb-6">
                   <h3 className="text-lg font-semibold text-gray-900 mb-4">Assessment Method</h3>
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                     <button
                       onClick={() => setAssessmentMethod('combined')}
                       className={`p-4 rounded-lg border-2 transition-colors ${
                         assessmentMethod === 'combined'
                           ? 'border-blue-500 bg-blue-50 text-blue-700'
                           : 'border-gray-200 hover:border-gray-300'
                       }`}
                     >
                       <div className="font-semibold">Combined</div>
                       <div className="text-sm text-gray-600">Heart rate + Questionnaire</div>
                     </button>
                     <button
                       onClick={() => setAssessmentMethod('heartrate')}
                       className={`p-4 rounded-lg border-2 transition-colors ${
                         assessmentMethod === 'heartrate'
                           ? 'border-blue-500 bg-blue-50 text-blue-700'
                           : 'border-gray-200 hover:border-gray-300'
                       }`}
                     >
                       <div className="font-semibold">Heart Rate Only</div>
                       <div className="text-sm text-gray-600">Physiological assessment</div>
                     </button>
                     <button
                       onClick={() => setAssessmentMethod('questionnaire')}
                       className={`p-4 rounded-lg border-2 transition-colors ${
                         assessmentMethod === 'questionnaire'
                           ? 'border-blue-500 bg-blue-50 text-blue-700'
                           : 'border-gray-200 hover:border-gray-300'
                       }`}
                     >
                       <div className="font-semibold">Questionnaire Only</div>
                       <div className="text-sm text-gray-600">Comprehensive lifestyle</div>
                     </button>
                   </div>
                 </div>

                 <div className="space-y-6">
                {/* Heart Rate Section */}
                {assessmentMethod !== 'questionnaire' && (
                  <div className="border-b pb-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Heart Rate Data</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor="restingHR" className="block text-sm font-medium text-gray-700 mb-2">
                          Resting Heart Rate (bpm)
                        </label>
                        <input
                          type="number"
                          id="restingHR"
                          value={restingHR}
                          onChange={(e) => setRestingHR(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g., 65"
                        />
                      </div>
                      <div>
                        <label htmlFor="currentHR" className="block text-sm font-medium text-gray-700 mb-2">
                          Current Heart Rate (bpm)
                        </label>
                        <input
                          type="number"
                          id="currentHR"
                          value={currentHR}
                          onChange={(e) => setCurrentHR(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g., 85"
                        />
                      </div>
                      <div>
                        <label htmlFor="age" className="block text-sm font-medium text-gray-700 mb-2">
                          Age (years)
                        </label>
                        <input
                          type="number"
                          id="age"
                          value={age}
                          onChange={(e) => setAge(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g., 35"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Questionnaire Section */}
                {assessmentMethod !== 'heartrate' && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Stress & Wellness Assessment</h3>
                    <div className="space-y-6">
                      {/* Sleep Quality */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Sleep Quality (1 = Very Poor, 10 = Excellent)
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={sleepQuality}
                          onChange={(e) => setSleepQuality(parseInt(e.target.value))}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>Very Poor</span>
                          <span className="font-semibold">{sleepQuality}</span>
                          <span>Excellent</span>
                        </div>
                      </div>

                      {/* Work Stress */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Work-Related Stress (1 = No Stress, 10 = Overwhelming)
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={workStress}
                          onChange={(e) => setWorkStress(parseInt(e.target.value))}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>No Stress</span>
                          <span className="font-semibold">{workStress}</span>
                          <span>Overwhelming</span>
                        </div>
                      </div>

                      {/* Physical Symptoms */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Physical Stress Symptoms (1 = None, 10 = Severe)
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={physicalSymptoms}
                          onChange={(e) => setPhysicalSymptoms(parseInt(e.target.value))}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>None</span>
                          <span className="font-semibold">{physicalSymptoms}</span>
                          <span>Severe</span>
                        </div>
                      </div>

                      {/* Emotional State */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Emotional Distress (1 = Very Calm, 10 = Very Anxious)
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={emotionalState}
                          onChange={(e) => setEmotionalState(parseInt(e.target.value))}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>Very Calm</span>
                          <span className="font-semibold">{emotionalState}</span>
                          <span>Very Anxious</span>
                        </div>
                      </div>

                      {/* Energy Level */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Energy Level (1 = Exhausted, 10 = Very Energetic)
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={energyLevel}
                          onChange={(e) => setEnergyLevel(parseInt(e.target.value))}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>Exhausted</span>
                          <span className="font-semibold">{energyLevel}</span>
                          <span>Very Energetic</span>
                        </div>
                      </div>

                      {/* Social Support */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Social Support (1 = No Support, 10 = Strong Support)
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={socialSupport}
                          onChange={(e) => setSocialSupport(parseInt(e.target.value))}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>No Support</span>
                          <span className="font-semibold">{socialSupport}</span>
                          <span>Strong Support</span>
                        </div>
                      </div>

                      {/* Exercise Frequency */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Exercise Frequency (1 = Never, 10 = Daily)
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={exerciseFrequency}
                          onChange={(e) => setExerciseFrequency(parseInt(e.target.value))}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>Never</span>
                          <span className="font-semibold">{exerciseFrequency}</span>
                          <span>Daily</span>
                        </div>
                      </div>

                      {/* Relaxation Time */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Relaxation Time (1 = No Time, 10 = Plenty of Time)
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={relaxationTime}
                          onChange={(e) => setRelaxationTime(parseInt(e.target.value))}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>No Time</span>
                          <span className="font-semibold">{relaxationTime}</span>
                          <span>Plenty of Time</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Assess Button */}
                <button
                  onClick={handleAssess}
                  disabled={isLoading}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {isLoading ? 'Assessing...' : 'Assess Stress & Recovery'}
                </button>
              </div>
            </div>

            {/* Results */}
            {result && (
              <div className="space-y-6">
                {/* Overall Scores */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Stress Score */}
                  <div className={`bg-white rounded-lg shadow-lg p-6 border-l-4 ${getStressBgColor(result.stressLevel)}`}>
                    <h3 className="text-xl font-semibold text-gray-900 mb-3">Stress Level</h3>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-gray-900 mb-2">
                        {result.overallStressScore}/100
                      </div>
                      <div className={`text-lg font-semibold capitalize ${getStressColor(result.stressLevel)}`}>
                        {result.stressLevel}
                      </div>
                    </div>
                  </div>

                  {/* Recovery Score */}
                  <div className={`bg-white rounded-lg shadow-lg p-6 border-l-4 ${getStressBgColor(result.recoveryStatus)}`}>
                    <h3 className="text-xl font-semibold text-gray-900 mb-3">Recovery Capacity</h3>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-gray-900 mb-2">
                        {result.recoveryScore}/100
                      </div>
                      <div className={`text-lg font-semibold capitalize ${getRecoveryColor(result.recoveryStatus)}`}>
                        {result.recoveryStatus.replace('-', ' ')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div ref={resultRef} className="bg-white rounded-lg shadow-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Actions</h3>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={handlePrint}
                      className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                    >
                      <FiPrinter className="h-4 w-4" />
                      Print Results
                    </button>
                    <button
                      onClick={handleSave}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                    >
                      <FiBookmark className="h-4 w-4" />
                      Save Assessment
                    </button>
                    <button
                      onClick={handleShare}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                    >
                      <FiShare2 className="h-4 w-4" />
                      Share Results
                    </button>
                  </div>
                </div>

                {/* Detailed Breakdown */}
                {assessmentMethod === 'combined' && result.heartRateStress > 0 && (
                  <div className="bg-white rounded-lg shadow-lg p-6">
                    <h3 className="text-xl font-semibold text-gray-900 mb-4">Assessment Breakdown</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-700">Heart Rate Stress:</span>
                        <span className="font-semibold">{result.heartRateStress}/100</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-700">Lifestyle Stress:</span>
                        <span className="font-semibold">{result.questionnaireStress}/100</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Strengths and Risk Factors */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {result.strengths.length > 0 && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                      <h4 className="font-semibold text-green-800 mb-3">Your Strengths</h4>
                      <ul className="space-y-1">
                        {result.strengths.map((strength, index) => (
                          <li key={index} className="flex items-start">
                            <span className="text-green-600 mr-2">✓</span>
                            <span className="text-green-700">{strength}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.riskFactors.length > 0 && (
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-6">
                      <h4 className="font-semibold text-orange-800 mb-3">Areas for Improvement</h4>
                      <ul className="space-y-1">
                        {result.riskFactors.map((factor, index) => (
                          <li key={index} className="flex items-start">
                            <span className="text-orange-600 mr-2">!</span>
                            <span className="text-orange-700">{factor}</span>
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
                      <h4 className="font-semibold text-orange-600 mb-2">Short-term Goals (This Week)</h4>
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
                      <h4 className="font-semibold text-blue-600 mb-2">Long-term Strategies (This Month)</h4>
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
                    <strong>Important:</strong> This assessment is for informational purposes only and should not replace professional medical or psychological advice. 
                    If you&apos;re experiencing severe stress or mental health concerns, please consult with a healthcare provider or mental health professional.
                  </p>
                </div>
              </div>
            )}
            </div>

            {/* Right Sidebar */}
            <div className="lg:w-1/3 space-y-6">
              {/* Related Calculators */}
              <RelatedCalculators 
                calculators={relatedCalculators}
                currentCalculatorId="stress-level-recovery-calculator"
              />

              {/* Save Calculation */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Save Calculation</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Save your stress assessment results for future reference and track your progress over time.
                </p>
                <button
                  onClick={handleSave}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  <FiBookmark className="h-4 w-4" />
                  Save Assessment
                </button>
              </div>

              {/* Saved Calculations */}
              <SavedCalculations
                ref={savedCalculationsRef}
                calculatorType="stress-level-recovery-calculator"
                onLoad={handleLoadSavedCalculation}
              />

              {/* Units Note */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Assessment Notes</h3>
                <div className="space-y-3 text-sm text-gray-600">
                  <div>
                    <strong>Heart Rate:</strong> Measured in beats per minute (bpm). Resting heart rate is typically 60-100 bpm for adults.
                  </div>
                  <div>
                    <strong>Questionnaire:</strong> Scores range from 1-10, where higher scores indicate better conditions (less stress, better sleep, etc.).
                  </div>
                  <div>
                    <strong>Results:</strong> Stress and recovery scores are calculated on a 0-100 scale for easy interpretation.
                  </div>
                </div>
              </div>

              {/* Advertisement Placeholder */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="text-center text-gray-400 py-8">
                  <div className="text-sm">Advertisement</div>
                  <div className="text-xs mt-1">Placeholder for ads</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer categories={[]} popularCalculators={[]} />
    </>
  );
};

export const getStaticProps: GetStaticProps<StressCalculatorProps> = async () => {
  const calculator: Calculator = {
    id: 1,
    slug: 'stress-level-recovery-calculator',
    title: 'Stress Level & Recovery Calculator',
    shortDescription: 'Assess your stress levels and recovery capacity using heart rate data and comprehensive questionnaire',
    category: 'health',
    tags: ['stress', 'recovery', 'health', 'wellness', 'heart-rate'],
    popularityScore: 85
  };

  const relatedCalculators: Calculator[] = [
    {
      id: 2,
      slug: 'bmi-calculator',
      title: 'BMI Calculator',
      shortDescription: 'Calculate your Body Mass Index',
      category: 'fitness',
      tags: ['bmi', 'weight', 'body', 'fitness'],
      popularityScore: 98
    },
    {
      id: 3,
      slug: 'body-fat-calculator', 
      title: 'Body Fat Calculator',
      shortDescription: 'Estimate your body fat percentage',
      category: 'fitness',
      tags: ['body-fat', 'fitness', 'health'],
      popularityScore: 85
    },
    {
      id: 4,
      slug: 'heart-rate-calculator',
      title: 'Heart Rate Calculator', 
      shortDescription: 'Calculate target heart rate zones',
      category: 'health',
      tags: ['heart-rate', 'fitness', 'health'],
      popularityScore: 80
    },
    {
      id: 5,
      slug: 'sleep-calculator',
      title: 'Sleep Calculator',
      shortDescription: 'Optimize your sleep schedule',
      category: 'health',
      tags: ['sleep', 'health', 'wellness'],
      popularityScore: 75
    }
  ];

  const popularCalculators: Calculator[] = [
    {
      id: 2,
      slug: 'bmi-calculator',
      title: 'BMI Calculator',
      shortDescription: 'Calculate your Body Mass Index',
      category: 'fitness',
      tags: ['bmi', 'weight', 'body', 'fitness'],
      popularityScore: 98
    },
    {
      id: 6,
      slug: 'body-temperature-pulse-tracker',
      title: 'Body Temperature & Pulse Tracker',
      shortDescription: 'Track vital signs over time',
      category: 'health',
      tags: ['temperature', 'pulse', 'health', 'vital-signs'],
      popularityScore: 88
    }
  ];

  return {
    props: {
      calculator,
      relatedCalculators,
      popularCalculators,
    },
  };
};

export default StressLevelRecoveryCalculator;
