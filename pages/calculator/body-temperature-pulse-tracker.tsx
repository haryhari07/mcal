import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiActivity, FiHeart, FiThermometer } from 'react-icons/fi';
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
import Head from 'next/head';

interface VitalSigns {
  temperature: number;
  pulse: number;
  temperatureUnit: 'celsius' | 'fahrenheit';
  age: number;
  gender: 'male' | 'female';
  activityLevel: 'resting' | 'light' | 'moderate' | 'intense';
}

interface VitalSignsResult {
  temperature: {
    value: number;
    unit: string;
    status: 'low' | 'normal' | 'elevated' | 'fever' | 'high-fever';
    description: string;
  };
  pulse: {
    value: number;
    status: 'low' | 'normal' | 'elevated' | 'high';
    description: string;
    targetRange?: string;
  };
  wellnessScore: number;
  recommendations: string[];
  riskLevel: 'low' | 'moderate' | 'high';
}

interface BodyTemperatureCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const BodyTemperaturePulseTracker = ({ calculator, relatedCalculators, popularCalculators }: BodyTemperatureCalculatorProps) => {
  const router = useRouter();
  const { user } = useAuth();
  const [temperature, setTemperature] = useState<string>('');
  const [pulse, setPulse] = useState<string>('');
  const [temperatureUnit, setTemperatureUnit] = useState<'celsius' | 'fahrenheit'>('celsius');
  const [age, setAge] = useState<string>('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [activityLevel, setActivityLevel] = useState<'resting' | 'light' | 'moderate' | 'intense'>('resting');
  const [result, setResult] = useState<VitalSignsResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCalculated, setIsCalculated] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  const convertTemperature = (temp: number, from: 'celsius' | 'fahrenheit', to: 'celsius' | 'fahrenheit'): number => {
    if (from === to) return temp;
    if (from === 'celsius' && to === 'fahrenheit') {
      return (temp * 9/5) + 32;
    }
    if (from === 'fahrenheit' && to === 'celsius') {
      return (temp - 32) * 5/9;
    }
    return temp;
  };

  const analyzeTemperature = (temp: number, unit: 'celsius' | 'fahrenheit') => {
    // Convert to Celsius for analysis
    const tempC = unit === 'fahrenheit' ? convertTemperature(temp, 'fahrenheit', 'celsius') : temp;
    
    let status: 'low' | 'normal' | 'elevated' | 'fever' | 'high-fever';
    let description: string;

    if (tempC < 35.0) {
      status = 'low';
      description = 'Hypothermia - Body temperature is dangerously low. Seek immediate medical attention.';
    } else if (tempC >= 35.0 && tempC < 36.1) {
      status = 'low';
      description = 'Below normal - Body temperature is slightly low. Monitor closely.';
    } else if (tempC >= 36.1 && tempC <= 37.2) {
      status = 'normal';
      description = 'Normal - Body temperature is within the healthy range.';
    } else if (tempC > 37.2 && tempC <= 38.0) {
      status = 'elevated';
      description = 'Slightly elevated - May indicate early signs of infection or stress.';
    } else if (tempC > 38.0 && tempC <= 39.0) {
      status = 'fever';
      description = 'Fever - Body is fighting infection. Rest and monitor symptoms.';
    } else {
      status = 'high-fever';
      description = 'High fever - Seek medical attention immediately.';
    }

    return { status, description };
  };

  const analyzePulse = (pulseRate: number, userAge: number, userGender: 'male' | 'female', activity: string) => {
    // Calculate target heart rate ranges based on age
    const maxHeartRate = 220 - userAge;
    const restingLow = userGender === 'male' ? 60 : 65;
    const restingHigh = userGender === 'male' ? 100 : 105;
    
    let targetRange = '';
    let expectedRange = { low: restingLow, high: restingHigh };
    
    switch (activity) {
      case 'resting':
        targetRange = `${restingLow}-${restingHigh} bpm`;
        break;
      case 'light':
        expectedRange = { low: Math.round(maxHeartRate * 0.5), high: Math.round(maxHeartRate * 0.6) };
        targetRange = `${expectedRange.low}-${expectedRange.high} bpm`;
        break;
      case 'moderate':
        expectedRange = { low: Math.round(maxHeartRate * 0.6), high: Math.round(maxHeartRate * 0.7) };
        targetRange = `${expectedRange.low}-${expectedRange.high} bpm`;
        break;
      case 'intense':
        expectedRange = { low: Math.round(maxHeartRate * 0.7), high: Math.round(maxHeartRate * 0.85) };
        targetRange = `${expectedRange.low}-${expectedRange.high} bpm`;
        break;
    }

    let status: 'low' | 'normal' | 'elevated' | 'high';
    let description: string;

    if (pulseRate < expectedRange.low - 10) {
      status = 'low';
      description = activity === 'resting' 
        ? 'Bradycardia - Heart rate is below normal. Consult a healthcare provider.'
        : 'Below target zone - Consider increasing activity intensity.';
    } else if (pulseRate >= expectedRange.low - 10 && pulseRate <= expectedRange.high + 10) {
      status = 'normal';
      description = activity === 'resting'
        ? 'Normal resting heart rate - Good cardiovascular health.'
        : 'Within target zone - Optimal for your activity level.';
    } else if (pulseRate > expectedRange.high + 10 && pulseRate <= expectedRange.high + 30) {
      status = 'elevated';
      description = activity === 'resting'
        ? 'Elevated - May indicate stress, caffeine, or need for better fitness.'
        : 'Above target zone - Consider reducing intensity slightly.';
    } else {
      status = 'high';
      description = 'Tachycardia - Heart rate is significantly elevated. Monitor closely and consult healthcare provider if persistent.';
    }

    return { status, description, targetRange };
  };

  const calculateWellnessScore = (tempStatus: string, pulseStatus: string): { score: number; status: 'excellent' | 'good' | 'fair' | 'concerning'; recommendations: string[] } => {
    let score = 100;
    const recommendations: string[] = [];

    // Temperature scoring
    switch (tempStatus) {
      case 'low':
        score -= 30;
        recommendations.push('Monitor body temperature closely');
        recommendations.push('Stay warm and avoid cold exposure');
        break;
      case 'elevated':
        score -= 15;
        recommendations.push('Stay hydrated and rest');
        break;
      case 'fever':
        score -= 25;
        recommendations.push('Rest and monitor symptoms');
        recommendations.push('Stay hydrated');
        break;
      case 'high-fever':
        score -= 40;
        recommendations.push('Seek immediate medical attention');
        break;
    }

    // Pulse scoring
    switch (pulseStatus) {
      case 'low':
        score -= 20;
        recommendations.push('Monitor heart rate regularly');
        break;
      case 'elevated':
        score -= 10;
        recommendations.push('Practice stress management techniques');
        recommendations.push('Limit caffeine intake');
        break;
      case 'high':
        score -= 25;
        recommendations.push('Consult healthcare provider about heart rate');
        break;
    }

    // General recommendations
    if (score >= 90) {
      recommendations.push('Maintain current healthy lifestyle');
      recommendations.push('Continue regular health monitoring');
    } else if (score >= 70) {
      recommendations.push('Focus on stress management and adequate rest');
      recommendations.push('Maintain regular exercise routine');
    } else if (score >= 50) {
      recommendations.push('Consider lifestyle modifications');
      recommendations.push('Schedule a health check-up');
    } else {
      recommendations.push('Seek medical evaluation');
      recommendations.push('Monitor vital signs closely');
    }

    let status: 'excellent' | 'good' | 'fair' | 'concerning';
    if (score >= 90) status = 'excellent';
    else if (score >= 70) status = 'good';
    else if (score >= 50) status = 'fair';
    else status = 'concerning';

    return { score: Math.max(0, score), status, recommendations };
  };

  const analyzeVitalSigns = (): VitalSignsResult | null => {
    const temp = parseFloat(temperature);
    const pulseRate = parseInt(pulse);
    const userAge = parseInt(age);

    if (isNaN(temp) || isNaN(pulseRate) || isNaN(userAge)) {
      return null;
    }

    const tempAnalysis = analyzeTemperature(temp, temperatureUnit);
    const pulseAnalysis = analyzePulse(pulseRate, userAge, gender, activityLevel);
    const wellness = calculateWellnessScore(tempAnalysis.status, pulseAnalysis.status);

    return {
      temperature: {
        value: temp,
        unit: temperatureUnit,
        status: tempAnalysis.status,
        description: tempAnalysis.description,
      },
      pulse: {
        value: pulseRate,
        status: pulseAnalysis.status,
        description: pulseAnalysis.description,
        targetRange: pulseAnalysis.targetRange,
      },
      wellnessScore: wellness.score,
      recommendations: wellness.recommendations,
      riskLevel: wellness.status === 'excellent' || wellness.status === 'good' ? 'low' : 
                 wellness.status === 'fair' ? 'moderate' : 'high',
    };
  };

  const handleAnalyze = async () => {
    setIsLoading(true);
    
    const analysisResult = analyzeVitalSigns();
    setResult(analysisResult);
    setIsCalculated(true);

    if (user && analysisResult) {
      try {
        await fetch('/api/save-calculation', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: user.id,
            calculationType: 'body-temperature-pulse-tracker',
            inputs: { temperature, pulse, temperatureUnit, age, gender, activityLevel },
            result: analysisResult,
            timestamp: new Date().toISOString(),
          }),
        });
      } catch (error) {
        console.error('Error saving calculation:', error);
      }
    }

    setIsLoading(false);
    
    // Scroll to results
    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSave = async () => {
    if (!result || !user) return;

    try {
      await fetch('/api/save-calculation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          calculationType: 'body-temperature-pulse-tracker',
          inputs: { temperature, pulse, temperatureUnit, age, gender, activityLevel },
          result,
          timestamp: new Date().toISOString(),
        }),
      });
      
      // Refresh saved calculations
      if (savedCalculationsRef.current) {
        savedCalculationsRef.current.refresh();
      }
    } catch (error) {
      console.error('Error saving calculation:', error);
    }
  };



  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    if (!result) return;

    const shareData = {
      title: 'Body Temperature & Pulse Analysis',
      text: `Temperature: ${result.temperature.value}°${result.temperature.unit} (${result.temperature.status}), Pulse: ${result.pulse.value} BPM (${result.pulse.status}), Wellness Score: ${result.wellnessScore}/100`,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(`${shareData.text} - ${shareData.url}`);
    }
  };

  const handleLoadSavedCalculation = (calculation: any) => {
    const inputs = calculation.inputs;
    setTemperature(inputs.temperature?.toString() || '');
    setPulse(inputs.pulse?.toString() || '');
    setTemperatureUnit(inputs.temperatureUnit || 'celsius');
    setAge(inputs.age?.toString() || '');
    setGender(inputs.gender || 'male');
    setActivityLevel(inputs.activityLevel || 'resting');
    setResult(calculation.result);
    setIsCalculated(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal':
      case 'excellent':
        return 'text-green-600';
      case 'elevated':
      case 'good':
        return 'text-yellow-600';
      case 'fever':
      case 'high':
      case 'fair':
        return 'text-orange-600';
      case 'low':
      case 'high-fever':
      case 'concerning':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case 'normal':
      case 'excellent':
        return 'bg-green-50 border-green-200';
      case 'elevated':
      case 'good':
        return 'bg-yellow-50 border-yellow-200';
      case 'fever':
      case 'high':
      case 'fair':
        return 'bg-orange-50 border-orange-200';
      case 'low':
      case 'high-fever':
      case 'concerning':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Body Temperature & Pulse Tracker - Monitor Wellness Indicators</title>
        <meta name="description" content="Track your body temperature and pulse rate to monitor overall wellness. Get personalized health insights and recommendations." />
        <meta name="keywords" content="body temperature, pulse rate, vital signs, health monitoring, wellness tracker" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />
      
      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('body-temperature-pulse-tracker')} />
          
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              {/* Header */}
              <div className="text-center mb-8">
                <h1 className="text-4xl font-bold text-gray-900 mb-4">Body Temperature & Pulse Tracker</h1>
                <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                  Monitor your vital signs to track overall wellness and detect early signs of health changes.
                </p>
              </div>

              {/* Calculator Card */}
              <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-semibold text-gray-900">Vital Signs Calculator</h2>
                  {user && isCalculated && (
                    <button
                      onClick={handleSave}
                      className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <FiBookmark className="w-4 h-4" />
                      <span>Save</span>
                    </button>
                  )}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Temperature Input */}
                  <div>
                    <label htmlFor="temperature" className="block text-sm font-medium text-gray-700 mb-2">
                      Body Temperature
                    </label>
                    <div className="flex space-x-2">
                      <input
                        type="number"
                        id="temperature"
                        value={temperature}
                        onChange={(e) => setTemperature(e.target.value)}
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder={temperatureUnit === 'celsius' ? 'e.g., 37.0' : 'e.g., 98.6'}
                        step="0.1"
                      />
                      <select
                        value={temperatureUnit}
                        onChange={(e) => setTemperatureUnit(e.target.value as 'celsius' | 'fahrenheit')}
                        className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="celsius">°C</option>
                        <option value="fahrenheit">°F</option>
                      </select>
                    </div>
                  </div>

                  {/* Pulse Input */}
                  <div>
                    <label htmlFor="pulse" className="block text-sm font-medium text-gray-700 mb-2">
                      Pulse Rate
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        id="pulse"
                        value={pulse}
                        onChange={(e) => setPulse(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g., 72"
                        min="30"
                        max="220"
                      />
                      <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                        bpm
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="age" className="block text-sm font-medium text-gray-700 mb-2">
                      Age
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        id="age"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g., 35"
                        min="1"
                        max="120"
                      />
                      <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                        years
                      </span>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="gender" className="block text-sm font-medium text-gray-700 mb-2">
                      Gender
                    </label>
                    <select
                      id="gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="activityLevel" className="block text-sm font-medium text-gray-700 mb-2">
                    Current Activity Level
                  </label>
                  <select
                    id="activityLevel"
                    value={activityLevel}
                    onChange={(e) => setActivityLevel(e.target.value as 'resting' | 'light' | 'moderate' | 'intense')}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="resting">Resting</option>
                    <option value="light">Light Activity</option>
                    <option value="moderate">Moderate Activity</option>
                    <option value="intense">Intense Activity</option>
                  </select>
                </div>

                <button
                  onClick={handleAnalyze}
                  disabled={!temperature || !pulse || !age || isLoading}
                  className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
                >
                  {isLoading ? 'Analyzing...' : 'Analyze Vital Signs'}
                </button>
              </div>
            </div>

              {/* Results */}
              {result && (
                <div ref={resultRef} className="bg-white rounded-lg shadow-lg p-6 mb-6">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-semibold text-gray-900">Analysis Results</h2>
                    {isCalculated && (
                      <div className="flex space-x-4">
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
                    )}
                  </div>

                  <div className="space-y-6">
                    {/* Temperature Analysis */}
                    <div className={`bg-white rounded-lg border-l-4 p-4 ${getStatusBgColor(result.temperature.status)}`}>
                      <h3 className="text-xl font-semibold text-gray-900 mb-3">Body Temperature Analysis</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-700">Temperature:</span>
                          <span className="font-semibold">{result.temperature.value}{result.temperature.unit}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-700">Status:</span>
                          <span className={`font-semibold capitalize ${getStatusColor(result.temperature.status)}`}>
                            {result.temperature.status.replace('-', ' ')}
                          </span>
                        </div>
                        <p className="text-gray-600 mt-2">{result.temperature.description}</p>
                      </div>
                    </div>

                {/* Pulse Analysis */}
                    <div className={`bg-white rounded-lg border-l-4 p-4 ${getStatusBgColor(result.pulse.status)}`}>
                      <h3 className="text-xl font-semibold text-gray-900 mb-3">Pulse Rate Analysis</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-700">Pulse Rate:</span>
                          <span className="font-semibold">{result.pulse.value} bpm</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-700">Status:</span>
                          <span className={`font-semibold capitalize ${getStatusColor(result.pulse.status)}`}>
                            {result.pulse.status}
                          </span>
                        </div>
                        <p className="text-gray-600 mt-2">{result.pulse.description}</p>
                      </div>
                    </div>

                {/* Overall Wellness */}
                    <div className={`bg-white rounded-lg border-l-4 p-4 ${getStatusBgColor(result.riskLevel)}`}>
                      <h3 className="text-xl font-semibold text-gray-900 mb-3">Overall Wellness Score</h3>
                      <div className="space-y-4">
                        <div className="text-center">
                          <div className="text-3xl font-bold text-gray-900 mb-2">
                            {result.wellnessScore}/100
                          </div>
                          <div className={`text-lg font-semibold capitalize ${getStatusColor(result.riskLevel)}`}>
                            {result.riskLevel} risk
                          </div>
                        </div>

                        <div>
                          <h4 className="font-semibold text-gray-900 mb-2">Recommendations:</h4>
                          <ul className="space-y-1">
                            {result.recommendations.map((recommendation, index) => (
                              <li key={index} className="flex items-start">
                                <span className="text-blue-600 mr-2">•</span>
                                <span className="text-gray-700">{recommendation}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                     </div>

                     {/* Disclaimer */}
                     <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                       <p className="text-sm text-yellow-800">
                         <strong>Important:</strong> This tool is for informational purposes only and should not replace professional medical advice. 
                         Always consult with a healthcare provider for proper diagnosis and treatment of health concerns.
                       </p>
                     </div>
                   </div>
                 </div>
               )}

               {/* Content Area */}
               <div className="prose max-w-none">
                 {/* Normal Ranges Reference */}
                 <div className="bg-white rounded-lg shadow-lg p-6 mt-6">
                   <h3 className="text-xl font-semibold text-gray-900 mb-4">Normal Ranges Reference</h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div>
                       <h4 className="font-semibold text-gray-900 mb-2">Body Temperature</h4>
                       <ul className="text-sm space-y-1">
                         <li><span className="font-medium">Normal:</span> 36.1-37.2°C (97-99°F)</li>
                         <li><span className="font-medium">Low-grade fever:</span> 37.3-38.0°C (99.1-100.4°F)</li>
                         <li><span className="font-medium">Fever:</span> 38.1-39.0°C (100.5-102.2°F)</li>
                         <li><span className="font-medium">High fever:</span> &gt;39.0°C (&gt;102.2°F)</li>
                       </ul>
                     </div>
                     <div>
                       <h4 className="font-semibold text-gray-900 mb-2">Resting Heart Rate</h4>
                       <ul className="text-sm space-y-1">
                         <li><span className="font-medium">Adults:</span> 60-100 bpm</li>
                         <li><span className="font-medium">Athletes:</span> 40-60 bpm</li>
                         <li><span className="font-medium">Children (6-15):</span> 70-100 bpm</li>
                         <li><span className="font-medium">Infants:</span> 100-160 bpm</li>
                       </ul>
                     </div>
                   </div>
                 </div>

                 {/* Important Health Information */}
                 <div className="bg-white rounded-lg shadow-lg p-6 mt-6">
                   <h3 className="text-xl font-semibold text-gray-900 mb-4">Important Health Information</h3>
                   <div className="space-y-6">
                     <div>
                       <h4 className="font-semibold text-gray-900 mb-2">When to Seek Medical Attention</h4>
                       <div className="bg-red-50 border border-red-200 rounded-md p-4">
                         <p className="text-sm text-red-800 mb-2"><strong>Seek immediate medical care if you experience:</strong></p>
                         <ul className="text-sm text-red-800 space-y-1">
                           <li>• Temperature above 39.4°C (103°F)</li>
                           <li>• Heart rate above 120 bpm at rest (adults)</li>
                           <li>• Heart rate below 50 bpm (unless you&apos;re an athlete)</li>
                           <li>• Difficulty breathing or chest pain</li>
                           <li>• Severe headache, confusion, or dizziness</li>
                           <li>• Persistent fever for more than 3 days</li>
                         </ul>
                       </div>
                     </div>

                     <div>
                       <h4 className="font-semibold text-gray-900 mb-2">Factors Affecting Vital Signs</h4>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div>
                           <h5 className="font-medium text-gray-900 mb-1">Temperature Variations:</h5>
                           <ul className="text-sm text-gray-700 space-y-1">
                             <li>• Time of day (lowest in early morning)</li>
                             <li>• Physical activity and exercise</li>
                             <li>• Menstrual cycle in women</li>
                             <li>• Age (elderly may have lower baseline)</li>
                             <li>• Environmental temperature</li>
                             <li>• Medications and illness</li>
                           </ul>
                         </div>
                         <div>
                           <h5 className="font-medium text-gray-900 mb-1">Heart Rate Variations:</h5>
                           <ul className="text-sm text-gray-700 space-y-1">
                             <li>• Physical fitness level</li>
                             <li>• Stress and anxiety</li>
                             <li>• Caffeine and stimulants</li>
                             <li>• Medications (beta-blockers, etc.)</li>
                             <li>• Dehydration and illness</li>
                             <li>• Body position (sitting vs. standing)</li>
                           </ul>
                         </div>
                       </div>
                     </div>

                     <div>
                       <h4 className="font-semibold text-gray-900 mb-2">Measurement Tips</h4>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div>
                           <h5 className="font-medium text-gray-900 mb-1">Temperature Measurement:</h5>
                           <ul className="text-sm text-gray-700 space-y-1">
                             <li>• Use a reliable digital thermometer</li>
                             <li>• Oral: Wait 15 minutes after eating/drinking</li>
                             <li>• Forehead: Clean skin and follow device instructions</li>
                             <li>• Ear: Ensure proper probe placement</li>
                             <li>• Take multiple readings for accuracy</li>
                           </ul>
                         </div>
                         <div>
                           <h5 className="font-medium text-gray-900 mb-1">Pulse Measurement:</h5>
                           <ul className="text-sm text-gray-700 space-y-1">
                             <li>• Rest for 5 minutes before measuring</li>
                             <li>• Use index and middle fingers (not thumb)</li>
                             <li>• Count for 60 seconds for accuracy</li>
                             <li>• Check wrist (radial) or neck (carotid) pulse</li>
                             <li>• Avoid measuring after exercise or stress</li>
                           </ul>
                         </div>
                       </div>
                     </div>

                     <div>
                       <h4 className="font-semibold text-gray-900 mb-2">Health Monitoring Benefits</h4>
                       <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                         <ul className="text-sm text-blue-800 space-y-1">
                           <li>• Early detection of illness or infection</li>
                           <li>• Monitoring recovery from illness</li>
                           <li>• Tracking fitness and cardiovascular health</li>
                           <li>• Identifying patterns and trends over time</li>
                           <li>• Providing valuable data for healthcare providers</li>
                           <li>• Peace of mind and proactive health management</li>
                         </ul>
                       </div>
                     </div>
                   </div>
                 </div>
               </div>
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <RelatedCalculators 
                    calculators={relatedCalculators} 
                    currentCalculatorId="body-temperature-pulse-tracker" 
                  />
                </div>

                {/* Save Calculation */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Save Calculation</h3>
                    <button 
                      onClick={handleSave}
                      disabled={!isCalculated}
                      className={`flex items-center text-sm ${isCalculated ? 'text-primary hover:text-primary-dark' : 'text-neutral-400'}`}
                    >
                      <FiBookmark className="mr-1" /> Save
                    </button>
                  </div>
                  <p className="text-sm text-neutral-600 mt-2">
                    Save your calculation to access it later. Your data is stored locally on your device.
                  </p>
                </div>

                {/* Saved Calculations */}
                <SavedCalculations 
                  ref={savedCalculationsRef}
                  className="mb-6"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* Units Note */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">Units Information</h3>
                  <div className="text-sm text-neutral-600 space-y-1">
                    <p>• Temperature: Celsius (°C) or Fahrenheit (°F)</p>
                    <p>• Pulse Rate: Beats per minute (bpm)</p>
                    <p>• Age: Years</p>
                  </div>
                </div>

                {/* Saved Calculations */}
                <SavedCalculations 
                  ref={savedCalculationsRef}
                  className="mb-6"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* Units Note */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">Units Information</h3>
                  <div className="text-sm text-neutral-600 space-y-1">
                    <p>• Temperature: Celsius (°C) or Fahrenheit (°F)</p>
                    <p>• Pulse Rate: Beats per minute (bpm)</p>
                    <p>• Age: Years</p>
                  </div>
                </div>

                {/* Ad Placeholder */}
                <div className="bg-neutral-100 rounded-lg p-6 border border-dashed border-neutral-300 flex items-center justify-center">
                  <p className="text-neutral-500 text-center">Advertisement Placeholder</p>
                </div>
              </div>
            </div>
          </div>
        </main>

      <Footer 
        categories={getCategoriesWithCounts(calculatorsData as Calculator[])} 
        popularCalculators={popularCalculators.map(calc => ({ 
          title: calc.title, 
          slug: calc.slug 
        }))}
      />
    </div>
  );
};

export default BodyTemperaturePulseTracker;

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  
  // Find the current calculator
  const calculator = calculators.find(calc => calc.slug === 'body-temperature-pulse-tracker') || calculators[0];
  
  // Get related calculators (same category, excluding current)
  const relatedCalculators = calculators
    .filter(calc => calc.category === calculator.category && calc.slug !== calculator.slug)
    .slice(0, 5);
  
  // Get popular calculators
  const popularCalculators = getPopularCalculators(calculators, 5);
  
  // Get categories with counts
  const categories = getCategoriesWithCounts(calculators);

  return {
    props: {
      calculator,
      relatedCalculators,
      popularCalculators,
      categories,
    },
  };
};
