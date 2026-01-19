import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiHeart, FiActivity, FiTarget } from 'react-icons/fi';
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

interface HeartRateZoneCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

interface HeartRateZone {
  name: string;
  percentage: [number, number];
  description: string;
  benefits: string;
  color: string;
}

const HeartRateZoneCalculator = ({ calculator, relatedCalculators, popularCalculators }: HeartRateZoneCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [age, setAge] = useState<number>(30);
  const [restingHeartRate, setRestingHeartRate] = useState<number>(70);
  const [fitnessLevel, setFitnessLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [method, setMethod] = useState<'karvonen' | 'simple'>('karvonen');
  
  // Results state
  const [maxHeartRate, setMaxHeartRate] = useState<number | null>(null);
  const [heartRateZones, setHeartRateZones] = useState<HeartRateZone[]>([]);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Heart rate zones configuration
  const zoneConfigs: HeartRateZone[] = [
    {
      name: 'Recovery Zone',
      percentage: [50, 60],
      description: 'Very light activity, active recovery',
      benefits: 'Improves overall health and aids recovery',
      color: 'bg-blue-100 text-blue-800'
    },
    {
      name: 'Fat Burning Zone',
      percentage: [60, 70],
      description: 'Light to moderate activity',
      benefits: 'Burns fat efficiently, builds aerobic base',
      color: 'bg-green-100 text-green-800'
    },
    {
      name: 'Aerobic Zone',
      percentage: [70, 80],
      description: 'Moderate to vigorous activity',
      benefits: 'Improves cardiovascular fitness',
      color: 'bg-yellow-100 text-yellow-800'
    },
    {
      name: 'Anaerobic Zone',
      percentage: [80, 90],
      description: 'Vigorous to very vigorous activity',
      benefits: 'Improves lactate threshold and speed',
      color: 'bg-orange-100 text-orange-800'
    },
    {
      name: 'Red Line Zone',
      percentage: [90, 100],
      description: 'Maximum effort',
      benefits: 'Develops neuromuscular power',
      color: 'bg-red-100 text-red-800'
    }
  ];

  // Calculate heart rate zones
  const calculateHeartRateZones = () => {
    let calculatedMaxHR: number;
    
    // Calculate maximum heart rate
    if (method === 'karvonen') {
      // Karvonen formula: Target HR = ((Max HR - Resting HR) × %Intensity) + Resting HR
      calculatedMaxHR = 220 - age;
    } else {
      // Simple formula: 220 - age
      calculatedMaxHR = 220 - age;
    }
    
    setMaxHeartRate(calculatedMaxHR);

    // Calculate zones
    const zones = zoneConfigs.map(zone => {
      let lowerBound: number, upperBound: number;
      
      if (method === 'karvonen') {
        // Karvonen method
        lowerBound = Math.round(((calculatedMaxHR - restingHeartRate) * (zone.percentage[0] / 100)) + restingHeartRate);
        upperBound = Math.round(((calculatedMaxHR - restingHeartRate) * (zone.percentage[1] / 100)) + restingHeartRate);
      } else {
        // Simple percentage method
        lowerBound = Math.round(calculatedMaxHR * (zone.percentage[0] / 100));
        upperBound = Math.round(calculatedMaxHR * (zone.percentage[1] / 100));
      }
      
      return {
        ...zone,
        lowerBound,
        upperBound
      };
    });
    
    setHeartRateZones(zones as any);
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
    if (!isCalculated || !maxHeartRate) {
      alert('Please calculate your heart rate zones first');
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
        restingHeartRate,
        fitnessLevel,
        method,
        maxHeartRate,
        heartRateZones
      };

      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          calculatorType: 'heart-rate-zone',
          calculationData,
          title: `HR Zones: Max ${maxHeartRate} bpm (${method})`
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
    if (isCalculated && maxHeartRate) {
      const url = new URL(window.location.href);
      url.searchParams.set('maxHR', maxHeartRate.toString());
      url.searchParams.set('method', method);
      
      // Copy to clipboard
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('Link copied to clipboard!'))
        .catch(() => alert('Failed to copy link'));
    }
  };
  
  // Handle loading a saved calculation
  const handleLoadSavedCalculation = (calculation: any) => {
    setAge(calculation.age || 30);
    setRestingHeartRate(calculation.restingHeartRate || 70);
    setFitnessLevel(calculation.fitnessLevel || 'intermediate');
    setMethod(calculation.method || 'karvonen');
    setMaxHeartRate(calculation.maxHeartRate);
    setHeartRateZones(calculation.heartRateZones || []);
    setIsCalculated(true);
    
    // Scroll to calculator
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Heart Rate Zone Calculator - Training Zones & Fat Burning</title>
        <meta name="description" content="Calculate your heart rate training zones for optimal fat burning and cardio training. Get personalized heart rate zones based on your age and fitness level." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/heart-rate-zone-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb items={getCalculatorBreadcrumbs('heart-rate-zone-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Heart Rate Zone Calculator</h1>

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

                {/* Method Tabs */}
                <div className="border-b border-neutral-200">
                  <div className="flex">
                    <button
                      className={`px-4 py-3 text-sm font-medium ${method === 'karvonen' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                      onClick={() => setMethod('karvonen')}
                    >
                      <FiHeart className="inline w-4 h-4 mr-1" />
                      Karvonen Method
                    </button>
                    <button
                      className={`px-4 py-3 text-sm font-medium ${method === 'simple' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                      onClick={() => setMethod('simple')}
                    >
                      <FiActivity className="inline w-4 h-4 mr-1" />
                      Simple Method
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
                        min="10"
                        max="100"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      />
                    </div>

                    {/* Resting Heart Rate (only for Karvonen method) */}
                    {method === 'karvonen' && (
                      <div>
                        <label htmlFor="resting-hr" className="block text-sm font-medium text-neutral-700 mb-1">
                          Resting Heart Rate (bpm)
                        </label>
                        <input
                          type="number"
                          id="resting-hr"
                          value={restingHeartRate}
                          onChange={(e) => setRestingHeartRate(parseInt(e.target.value) || 0)}
                          min="40"
                          max="120"
                          className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                        <p className="text-xs text-neutral-500 mt-1">
                          Measure when you first wake up, before getting out of bed
                        </p>
                      </div>
                    )}

                    {/* Fitness Level */}
                    <div className={method === 'simple' ? 'md:col-span-2' : ''}>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Fitness Level
                      </label>
                      <select
                        value={fitnessLevel}
                        onChange={(e) => setFitnessLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      >
                        <option value="beginner">Beginner (0-6 months training)</option>
                        <option value="intermediate">Intermediate (6 months - 2 years)</option>
                        <option value="advanced">Advanced (2+ years)</option>
                      </select>
                    </div>
                  </div>

                  {/* Method Information */}
                  <div className="mb-6 p-4 bg-neutral-50 rounded-lg">
                    <h3 className="font-medium text-neutral-900 mb-2">
                      {method === 'karvonen' ? 'Karvonen Method' : 'Simple Method'}
                    </h3>
                    <p className="text-sm text-neutral-600">
                      {method === 'karvonen' 
                        ? 'More accurate method that takes your resting heart rate into account. Recommended for serious athletes and fitness enthusiasts.'
                        : 'Quick and simple calculation using only age. Good for general fitness and beginners.'
                      }
                    </p>
                  </div>

                  {/* Calculate Button */}
                  <button
                    onClick={calculateHeartRateZones}
                    className="w-full bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                  >
                    <FiTarget className="inline w-4 h-4 mr-2" />
                    Calculate Heart Rate Zones
                  </button>
                </div>
              </div>

              {/* Results Section */}
              {isCalculated && (
                <div ref={resultRef} className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-xl font-semibold">Your Heart Rate Zones</h2>
                    </div>

                    {/* Max Heart Rate */}
                    <div className="mb-6 p-4 bg-red-50 rounded-lg">
                      <h3 className="font-medium text-red-900 mb-2">Maximum Heart Rate</h3>
                      <p className="text-2xl font-bold text-red-700">{maxHeartRate} bpm</p>
                      <p className="text-sm text-red-600 mt-1">Theoretical maximum (do not exceed)</p>
                    </div>

                    {/* Heart Rate Zones */}
                    <div className="space-y-4">
                      {heartRateZones.map((zone: any, index) => (
                        <div key={index} className={`p-4 rounded-lg ${zone.color}`}>
                          <div className="flex justify-between items-start mb-2">
                            <h3 className="font-medium">{zone.name}</h3>
                            <span className="text-lg font-bold">
                              {zone.lowerBound} - {zone.upperBound} bpm
                            </span>
                          </div>
                          <p className="text-sm mb-1">{zone.description}</p>
                          <p className="text-xs font-medium">{zone.benefits}</p>
                          <div className="mt-2 text-xs">
                            {zone.percentage[0]}% - {zone.percentage[1]}% of max HR
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Training Recommendations */}
                    <div className="mt-6 p-4 bg-neutral-50 rounded-lg">
                      <h3 className="font-medium text-neutral-900 mb-2">Training Recommendations</h3>
                      <div className="text-sm text-neutral-600 space-y-1">
                        <p><strong>Fat Burning:</strong> Spend 60-80% of your workout in the Fat Burning Zone</p>
                        <p><strong>Cardio Fitness:</strong> Include 20-30% of training in the Aerobic Zone</p>
                        <p><strong>Performance:</strong> Use Anaerobic Zone for interval training (5-10% of total)</p>
                        <p><strong>Recovery:</strong> Use Recovery Zone for warm-up, cool-down, and active recovery days</p>
                      </div>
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
                  <h2 className="text-xl font-semibold mb-4">Understanding Heart Rate Training</h2>
                  <div className="prose prose-neutral max-w-none">
                    <p className="mb-4">
                      Heart rate training zones help you optimize your workouts by ensuring you&apos;re exercising at the right intensity for your goals.
                    </p>
                    
                    <h3 className="text-lg font-medium mb-2">Benefits of Zone Training</h3>
                    <ul className="mb-4">
                      <li><strong>Improved Efficiency:</strong> Target specific energy systems</li>
                      <li><strong>Better Recovery:</strong> Avoid overtraining by monitoring intensity</li>
                      <li><strong>Goal Achievement:</strong> Optimize training for fat loss, endurance, or performance</li>
                      <li><strong>Progress Tracking:</strong> Monitor fitness improvements over time</li>
                    </ul>

                    <h3 className="text-lg font-medium mb-2">How to Measure Heart Rate</h3>
                    <ul className="mb-4">
                      <li><strong>Heart Rate Monitor:</strong> Chest strap or wrist-based monitors</li>
                      <li><strong>Fitness Tracker:</strong> Smartwatches with optical sensors</li>
                      <li><strong>Manual Check:</strong> Count pulse for 15 seconds, multiply by 4</li>
                    </ul>

                    <h3 className="text-lg font-medium mb-2">Training Tips</h3>
                    <ul>
                      <li>Start with 80% of training in lower zones (Recovery and Fat Burning)</li>
                      <li>Gradually increase intensity as fitness improves</li>
                      <li>Allow adequate recovery between high-intensity sessions</li>
                      <li>Listen to your body - zones are guidelines, not strict rules</li>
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
                    currentCalculatorId="heart-rate-zone-calculator" 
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
                  calculatorType="heart-rate-zone"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* About Units */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">About Heart Rate Training</h3>
                  <p className="text-sm text-neutral-600">
                    This calculator uses the Karvonen formula and simple age-based methods to determine your heart rate training zones. 
                    Results are estimates and may vary based on individual fitness levels.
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
  const calculator = calculatorsData.find(calc => calc.slug === 'heart-rate-zone-calculator');
  
  if (!calculator) {
    return {
      notFound: true,
    };
  }

  const relatedCalculators = calculatorsData
    .filter(calc => 
      calc.slug !== 'heart-rate-zone-calculator' && 
      (calc.tags.includes('health') || calc.tags.includes('fitness') || calc.tags.includes('cardio'))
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

export default HeartRateZoneCalculator;