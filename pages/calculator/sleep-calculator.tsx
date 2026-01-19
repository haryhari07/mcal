import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiMoon, FiSun, FiClock } from 'react-icons/fi';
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

interface SleepCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const SleepCalculator = ({ calculator, relatedCalculators, popularCalculators }: SleepCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [age, setAge] = useState<number>(30);
  const [lifestyle, setLifestyle] = useState<'sedentary' | 'active' | 'very_active'>('active');
  const [wakeUpTime, setWakeUpTime] = useState<string>('07:00');
  const [bedTime, setBedTime] = useState<string>('23:00');
  const [calculationType, setCalculationType] = useState<'optimal' | 'schedule'>('optimal');
  
  // Results state
  const [optimalSleep, setOptimalSleep] = useState<number | null>(null);
  const [recommendedBedtime, setRecommendedBedtime] = useState<string>('');
  const [sleepDebt, setSleepDebt] = useState<number | null>(null);
  const [sleepQuality, setSleepQuality] = useState<string>('');
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Get optimal sleep duration based on age
  const getOptimalSleepDuration = (age: number): number => {
    if (age <= 3) return 11; // Toddlers
    if (age <= 5) return 10.5; // Preschoolers
    if (age <= 13) return 10; // School age
    if (age <= 17) return 9; // Teenagers
    if (age <= 64) return 8; // Adults
    return 7.5; // Older adults
  };

  // Calculate sleep schedule
  const calculateSleepSchedule = () => {
    const optimal = getOptimalSleepDuration(age);
    setOptimalSleep(optimal);

    if (calculationType === 'optimal') {
      // Calculate recommended bedtime based on wake-up time
      const [wakeHour, wakeMin] = wakeUpTime.split(':').map(Number);
      const wakeTimeMinutes = wakeHour * 60 + wakeMin;
      const sleepDurationMinutes = optimal * 60;
      const bedTimeMinutes = wakeTimeMinutes - sleepDurationMinutes - 15; // 15 min to fall asleep
      
      let bedHour = Math.floor(bedTimeMinutes / 60);
      let bedMin = bedTimeMinutes % 60;
      
      // Handle negative time (previous day)
      if (bedHour < 0) {
        bedHour += 24;
      }
      
      const formattedBedtime = `${bedHour.toString().padStart(2, '0')}:${bedMin.toString().padStart(2, '0')}`;
      setRecommendedBedtime(formattedBedtime);
    } else {
      // Calculate current sleep duration
      const [bedHour, bedMin] = bedTime.split(':').map(Number);
      const [wakeHour, wakeMin] = wakeUpTime.split(':').map(Number);
      
      let bedTimeMinutes = bedHour * 60 + bedMin;
      let wakeTimeMinutes = wakeHour * 60 + wakeMin;
      
      // Handle overnight sleep
      if (wakeTimeMinutes < bedTimeMinutes) {
        wakeTimeMinutes += 24 * 60;
      }
      
      const currentSleepDuration = (wakeTimeMinutes - bedTimeMinutes) / 60;
      const debt = optimal - currentSleepDuration;
      setSleepDebt(debt);
      
      // Determine sleep quality
      if (debt <= 0) {
        setSleepQuality('Excellent');
      } else if (debt <= 1) {
        setSleepQuality('Good');
      } else if (debt <= 2) {
        setSleepQuality('Fair');
      } else {
        setSleepQuality('Poor');
      }
    }
    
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
    if (!isCalculated || !optimalSleep) {
      alert('Please calculate your sleep schedule first');
      return;
    }

    // Get token from localStorage first
    const token = localStorage.getItem('authToken');
    
    // Check if user is authenticated - check both context and token
    if (!isAuthenticated || !user || !token) {
      // Redirect to login page
      router.push('/signin?redirect=' + encodeURIComponent(router.asPath));
      return;
    }

    try {
      const calculationData = {
        date: new Date().toISOString(),
        age,
        lifestyle,
        wakeUpTime,
        bedTime,
        calculationType,
        optimalSleep,
        recommendedBedtime,
        sleepDebt,
        sleepQuality
      };

      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          calculatorType: 'sleep',
          calculationData,
          title: `Sleep: ${optimalSleep}h optimal (${sleepQuality || 'Calculated'})`
        })
      });

      const result = await response.json();

      if (response.ok) {
        alert('Calculation saved successfully!');
        // Refresh the saved calculations list
        if (savedCalculationsRef.current) {
          savedCalculationsRef.current.refresh();
        }
      } else {
        if (response.status === 401) {
          router.push('/signin?redirect=' + encodeURIComponent(router.asPath));
        } else {
          alert(result.error || 'Failed to save calculation');
        }
      }
    } catch (error) {
      console.error('Error saving calculation:', error);
      alert('Failed to save calculation. Please try again.');
    }
  };

  const handleShare = () => {
    // Create shareable URL with query parameters
    if (isCalculated && optimalSleep) {
      const url = new URL(window.location.href);
      url.searchParams.set('optimal', optimalSleep.toString());
      url.searchParams.set('type', calculationType);
      
      // Copy to clipboard
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };
  
  // Handle loading a saved calculation
  const handleLoadSavedCalculation = (calculation: any) => {
    setAge(calculation.age || 30);
    setLifestyle(calculation.lifestyle || 'active');
    setWakeUpTime(calculation.wakeUpTime || '07:00');
    setBedTime(calculation.bedTime || '23:00');
    setCalculationType(calculation.calculationType || 'optimal');
    setOptimalSleep(calculation.optimalSleep);
    setRecommendedBedtime(calculation.recommendedBedtime || '');
    setSleepDebt(calculation.sleepDebt);
    setSleepQuality(calculation.sleepQuality || '');
    setIsCalculated(true);
    
    // Scroll to calculator
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Sleep Calculator - Optimal Sleep Duration & Schedule</title>
        <meta name="description" content="Calculate your optimal sleep duration and bedtime schedule. Get personalized sleep recommendations based on your age and lifestyle." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/sleep-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb items={getCalculatorBreadcrumbs('sleep-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Sleep Calculator</h1>

              {/* Calculator Card */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8 relative">
                <div className="absolute top-4 right-4">
                  <button 
                    onClick={handleSave}
                    className="text-neutral-400 hover:text-primary transition-colors"
                    aria-label="Save this calculation"
                  >
                    <FiBookmark className="w-5 h-5" />
                  </button>
                </div>

                {/* Calculation Type Tabs */}
                <div className="border-b border-neutral-200">
                  <div className="flex">
                    <button
                      className={`px-4 py-3 text-sm font-medium ${calculationType === 'optimal' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                      onClick={() => setCalculationType('optimal')}
                    >
                      <FiMoon className="inline w-4 h-4 mr-1" />
                      Optimal Bedtime
                    </button>
                    <button
                      className={`px-4 py-3 text-sm font-medium ${calculationType === 'schedule' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                      onClick={() => setCalculationType('schedule')}
                    >
                      <FiClock className="inline w-4 h-4 mr-1" />
                      Sleep Analysis
                    </button>
                  </div>
                </div>

                {/* Calculator Form */}
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Age Input */}
                    <div>
                      <label htmlFor="age" className="block text-sm font-medium text-neutral-700 mb-1">
                        Age
                      </label>
                      <input
                        type="number"
                        id="age"
                        value={age}
                        onChange={(e) => setAge(parseInt(e.target.value) || 0)}
                        min="1"
                        max="120"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      />
                    </div>

                    {/* Lifestyle */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Lifestyle
                      </label>
                      <select
                        value={lifestyle}
                        onChange={(e) => setLifestyle(e.target.value as 'sedentary' | 'active' | 'very_active')}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        <option value="sedentary">Sedentary</option>
                        <option value="active">Active</option>
                        <option value="very_active">Very Active</option>
                      </select>
                    </div>

                    {/* Wake Up Time */}
                    <div>
                      <label htmlFor="wakeup" className="block text-sm font-medium text-neutral-700 mb-1">
                        <FiSun className="inline w-4 h-4 mr-1" />
                        Wake Up Time
                      </label>
                      <input
                        type="time"
                        id="wakeup"
                        value={wakeUpTime}
                        onChange={(e) => setWakeUpTime(e.target.value)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      />
                    </div>

                    {/* Bed Time (only for schedule analysis) */}
                    {calculationType === 'schedule' && (
                      <div>
                        <label htmlFor="bedtime" className="block text-sm font-medium text-neutral-700 mb-1">
                          <FiMoon className="inline w-4 h-4 mr-1" />
                          Current Bedtime
                        </label>
                        <input
                          type="time"
                          id="bedtime"
                          value={bedTime}
                          onChange={(e) => setBedTime(e.target.value)}
                          className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                      </div>
                    )}
                  </div>

                  {/* Calculate Button */}
                  <button
                    onClick={calculateSleepSchedule}
                    className="w-full bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                  >
                    Calculate Sleep Schedule
                  </button>
                </div>
              </div>

              {/* Results Section */}
              {isCalculated && (
                <div ref={resultRef} className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-xl font-semibold">Your Sleep Analysis</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <h3 className="font-medium text-blue-900 mb-2">Optimal Sleep Duration</h3>
                        <p className="text-2xl font-bold text-blue-700">{optimalSleep} hours</p>
                        <p className="text-sm text-blue-600 mt-1">Recommended for your age group</p>
                      </div>

                      {calculationType === 'optimal' && recommendedBedtime && (
                        <div className="bg-purple-50 p-4 rounded-lg">
                          <h3 className="font-medium text-purple-900 mb-2">Recommended Bedtime</h3>
                          <p className="text-2xl font-bold text-purple-700">{recommendedBedtime}</p>
                          <p className="text-sm text-purple-600 mt-1">To wake up at {wakeUpTime}</p>
                        </div>
                      )}

                      {calculationType === 'schedule' && sleepDebt !== null && (
                        <>
                          <div className={`p-4 rounded-lg ${sleepQuality === 'Excellent' ? 'bg-green-50' : sleepQuality === 'Good' ? 'bg-yellow-50' : sleepQuality === 'Fair' ? 'bg-orange-50' : 'bg-red-50'}`}>
                            <h3 className={`font-medium mb-2 ${sleepQuality === 'Excellent' ? 'text-green-900' : sleepQuality === 'Good' ? 'text-yellow-900' : sleepQuality === 'Fair' ? 'text-orange-900' : 'text-red-900'}`}>Sleep Quality</h3>
                            <p className={`text-2xl font-bold ${sleepQuality === 'Excellent' ? 'text-green-700' : sleepQuality === 'Good' ? 'text-yellow-700' : sleepQuality === 'Fair' ? 'text-orange-700' : 'text-red-700'}`}>{sleepQuality}</p>
                          </div>

                          <div className={`p-4 rounded-lg ${sleepDebt <= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                            <h3 className={`font-medium mb-2 ${sleepDebt <= 0 ? 'text-green-900' : 'text-red-900'}`}>Sleep Debt</h3>
                            <p className={`text-2xl font-bold ${sleepDebt <= 0 ? 'text-green-700' : 'text-red-700'}`}>
                              {sleepDebt <= 0 ? 'None' : `${sleepDebt.toFixed(1)} hours`}
                            </p>
                            <p className={`text-sm mt-1 ${sleepDebt <= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {sleepDebt <= 0 ? 'You\'re getting enough sleep!' : 'Consider going to bed earlier'}
                            </p>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Sleep Tips */}
                    <div className="mt-6 p-4 bg-neutral-50 rounded-lg">
                      <h3 className="font-medium text-neutral-900 mb-2">Sleep Tips</h3>
                      <ul className="text-sm text-neutral-600 space-y-1">
                        <li>• Maintain a consistent sleep schedule, even on weekends</li>
                        <li>• Create a relaxing bedtime routine</li>
                        <li>• Keep your bedroom cool, dark, and quiet</li>
                        <li>• Avoid caffeine and screens before bedtime</li>
                        <li>• Get natural sunlight exposure during the day</li>
                      </ul>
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
                </div>
              )}

              {/* Information Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-xl font-semibold mb-4">About Sleep Requirements</h2>
                  <div className="prose prose-neutral max-w-none">
                    <p className="mb-4">
                      Sleep is essential for physical health, mental well-being, and cognitive function. The amount of sleep you need varies by age, lifestyle, and individual factors.
                    </p>
                    
                    <h3 className="text-lg font-medium mb-2">Sleep Recommendations by Age</h3>
                    <ul className="mb-4">
                      <li><strong>Toddlers (1-3 years):</strong> 11-14 hours</li>
                      <li><strong>Preschoolers (3-5 years):</strong> 10-13 hours</li>
                      <li><strong>School age (6-13 years):</strong> 9-11 hours</li>
                      <li><strong>Teenagers (14-17 years):</strong> 8-10 hours</li>
                      <li><strong>Adults (18-64 years):</strong> 7-9 hours</li>
                      <li><strong>Older adults (65+ years):</strong> 7-8 hours</li>
                    </ul>

                    <h3 className="text-lg font-medium mb-2">Factors Affecting Sleep Needs</h3>
                    <ul>
                      <li><strong>Physical Activity:</strong> More active individuals may need slightly more sleep for recovery</li>
                      <li><strong>Health Status:</strong> Illness or stress can increase sleep requirements</li>
                      <li><strong>Sleep Quality:</strong> Poor sleep quality may require longer sleep duration</li>
                      <li><strong>Individual Variation:</strong> Some people naturally need more or less sleep</li>
                    </ul>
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
                    currentCalculatorId="sleep-calculator" 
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
                  calculatorType="sleep"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* About Units */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">About Sleep</h3>
                  <p className="text-sm text-neutral-600">
                    This calculator provides personalized sleep recommendations based on your age and lifestyle. 
                    Sleep needs vary by individual, so use these as general guidelines.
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
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculator = calculatorsData.find(calc => calc.slug === 'sleep-calculator');
  
  if (!calculator) {
    return {
      notFound: true,
    };
  }

  const relatedCalculators = calculatorsData
    .filter(calc => 
      calc.slug !== 'sleep-calculator' && 
      (calc.tags.includes('health') || calc.tags.includes('fitness') || calc.tags.includes('wellness'))
    )
    .slice(0, 6);

  const popularCalculators = getPopularCalculators(calculatorsData as Calculator[]);

  return {
    props: {
      calculator,
      relatedCalculators,
      popularCalculators,
    },
  };
};

export default SleepCalculator;
