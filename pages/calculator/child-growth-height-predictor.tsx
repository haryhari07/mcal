import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiUser, FiPrinter, FiSave, FiShare2, FiBookmark } from 'react-icons/fi';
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

interface ChildGrowthCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const ChildGrowthCalculator = ({ calculator, relatedCalculators, popularCalculators }: ChildGrowthCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [childGender, setChildGender] = useState<'male' | 'female'>('male');
  const [childAge, setChildAge] = useState<number>(0);
  const [childCurrentHeight, setChildCurrentHeight] = useState<number>(0);
  const [fatherHeight, setFatherHeight] = useState<number>(0);
  const [motherHeight, setMotherHeight] = useState<number>(0);
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm');
  const [ageUnit, setAgeUnit] = useState<'years' | 'months'>('years');
  
  // Results state
  const [predictedHeight, setPredictedHeight] = useState<number | null>(null);
  const [percentile, setPercentile] = useState<number>(50);
  const [heightRange, setHeightRange] = useState<{ min: number; max: number } | null>(null);
  const [growthPercentile, setGrowthPercentile] = useState<number | null>(null);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Refs
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);



  // Convert height units
  const convertHeight = (height: number, from: 'cm' | 'ft', to: 'cm' | 'ft'): number => {
    if (from === to) return height;
    if (from === 'cm' && to === 'ft') return height / 30.48;
    if (from === 'ft' && to === 'cm') return height * 30.48;
    return height;
  };

  // Format height for display
  const formatHeight = (height: number): string => {
    if (heightUnit === 'cm') {
      return `${height.toFixed(1)} cm`;
    } else {
      const feet = Math.floor(height / 30.48);
      const inches = Math.round((height % 30.48) / 2.54);
      return `${feet}' ${inches}"`;
    }
  };

  // Calculate predicted adult height using multiple methods
  const calculatePredictedHeight = () => {
    if (!fatherHeight || !motherHeight) return;

    const fatherHeightCm = convertHeight(fatherHeight, heightUnit, 'cm');
    const motherHeightCm = convertHeight(motherHeight, heightUnit, 'cm');
    const currentHeightCm = childCurrentHeight ? convertHeight(childCurrentHeight, heightUnit, 'cm') : 0;

    // Method 1: Mid-parental height method
    let midParentalHeight: number;
    if (childGender === 'male') {
      midParentalHeight = (fatherHeightCm + motherHeightCm + 13) / 2;
    } else {
      midParentalHeight = (fatherHeightCm + motherHeightCm - 13) / 2;
    }

    // Method 2: Current height projection (if child age and height provided)
    let projectedHeight = midParentalHeight;
    if (childAge > 0 && currentHeightCm > 0) {
      const ageInYears = ageUnit === 'months' ? childAge / 12 : childAge;
      
      // Growth velocity adjustments based on age and gender
      let growthFactor = 1;
      if (ageInYears < 2) {
        growthFactor = childGender === 'male' ? 2.1 : 2.0;
      } else if (ageInYears < 10) {
        growthFactor = childGender === 'male' ? 1.8 : 1.7;
      } else if (ageInYears < 16) {
        growthFactor = childGender === 'male' ? 1.4 : 1.3;
      } else {
        growthFactor = 1.0; // Minimal growth expected
      }

      // Estimate remaining growth
      const expectedAdultAge = childGender === 'male' ? 18 : 16;
      const remainingYears = Math.max(0, expectedAdultAge - ageInYears);
      const estimatedGrowth = remainingYears * (childGender === 'male' ? 5.5 : 4.5) * growthFactor;
      
      projectedHeight = currentHeightCm + estimatedGrowth;
      
      // Blend with mid-parental height (weighted average)
      const weight = Math.min(ageInYears / 10, 0.7); // More weight to current height as child gets older
      projectedHeight = (projectedHeight * weight) + (midParentalHeight * (1 - weight));
    }

    // Calculate height range (±5cm from prediction)
    const minHeight = projectedHeight - 5;
    const maxHeight = projectedHeight + 5;

    // Calculate growth percentile based on current height (if available)
    let percentile = null;
    if (childAge > 0 && currentHeightCm > 0) {
      // Simplified percentile calculation based on standard growth charts
      const ageInMonths = ageUnit === 'months' ? childAge : childAge * 12;
      
      // Average heights by age and gender (simplified data)
      const getAverageHeight = (ageMonths: number, gender: 'male' | 'female'): number => {
        if (gender === 'male') {
          if (ageMonths <= 12) return 50 + (ageMonths * 2.5);
          if (ageMonths <= 24) return 75 + ((ageMonths - 12) * 1.2);
          if (ageMonths <= 60) return 89 + ((ageMonths - 24) * 0.6);
          if (ageMonths <= 120) return 110 + ((ageMonths - 60) * 0.5);
          return 140 + ((ageMonths - 120) * 0.4);
        } else {
          if (ageMonths <= 12) return 49 + (ageMonths * 2.4);
          if (ageMonths <= 24) return 74 + ((ageMonths - 12) * 1.1);
          if (ageMonths <= 60) return 87 + ((ageMonths - 24) * 0.55);
          if (ageMonths <= 120) return 107 + ((ageMonths - 60) * 0.45);
          return 134 + ((ageMonths - 120) * 0.3);
        }
      };

      const averageHeight = getAverageHeight(ageInMonths, childGender);
      const heightDifference = currentHeightCm - averageHeight;
      
      // Simplified percentile calculation
      percentile = Math.max(5, Math.min(95, 50 + (heightDifference * 2)));
    }

    // Convert back to display unit
    const finalHeight = convertHeight(projectedHeight, 'cm', heightUnit);
    const finalMin = convertHeight(minHeight, 'cm', heightUnit);
    const finalMax = convertHeight(maxHeight, 'cm', heightUnit);

    setPredictedHeight(finalHeight);
    setHeightRange({ min: finalMin, max: finalMax });
    setGrowthPercentile(percentile);
    setIsCalculated(true);
  };

  // Ref for the result section
  const resultRef = null;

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
        childGender,
        childAge,
        childCurrentHeight,
        fatherHeight,
        motherHeight,
        heightUnit,
        ageUnit,
        predictedHeight,
        heightRange,
        growthPercentile,
        calculatedAt: new Date().toISOString()
      };

      const response = await fetch('/api/calculations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          calculatorId: 'child-growth-height-predictor',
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
      title: 'Child Growth & Height Predictor Results',
      text: `Predicted adult height: ${heightUnit === 'cm' 
        ? `${predictedHeight?.toFixed(1)} cm`
        : `${Math.floor((predictedHeight || 0) / 30.48)}' ${Math.round(((predictedHeight || 0) % 30.48) / 2.54)}"`
      }`,
      url: window.location.href
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      navigator.clipboard.writeText(`${shareData.text} - ${shareData.url}`);
      alert('Results copied to clipboard!');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Child Growth & Height Predictor Calculator | Modern Calculator</title>
        <meta name="description" content="Predict your child's adult height based on parents' heights and current growth. Free online child growth calculator with detailed analysis." />
        <meta name="keywords" content="child height predictor, growth calculator, adult height prediction, child development, growth chart" />
        <link rel="canonical" href="https://calculatorhub.com/calculator/child-growth-height-predictor" />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb 
            items={getCalculatorBreadcrumbs('child-growth-height-predictor')} 
          />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Child Growth & Height Predictor</h1>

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

                {/* Unit Tabs */}
                <div className="border-b border-neutral-200">
                  <div className="flex">
                    <button
                      className={`px-4 py-3 text-sm font-medium ${heightUnit === 'cm' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                      onClick={() => setHeightUnit('cm')}
                    >
                      Metric Units
                    </button>
                    <button
                      className={`px-4 py-3 text-sm font-medium ${heightUnit === 'ft' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                      onClick={() => setHeightUnit('ft')}
                    >
                      US Units
                    </button>
                  </div>
                </div>

                {/* Calculator Form */}
                <div className="p-6">
                  <p className="text-neutral-600 mb-6">
                    Predict your child&apos;s adult height based on parents&apos; heights and current growth patterns. Get insights into growth percentiles and expected height ranges.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Child's Gender */}
                    <div>
                      <label htmlFor="childGender" className="block text-sm font-medium text-neutral-700 mb-1">
                        Child&apos;s Gender
                      </label>
                      <div className="flex border border-neutral-300 rounded overflow-hidden">
                        <button
                          type="button"
                          className={`flex-1 py-2 px-4 text-center ${childGender === 'male' ? 'bg-primary text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'}`}
                          onClick={() => setChildGender('male')}
                        >
                          Male
                        </button>
                        <button
                          type="button"
                          className={`flex-1 py-2 px-4 text-center ${childGender === 'female' ? 'bg-primary text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'}`}
                          onClick={() => setChildGender('female')}
                        >
                          Female
                        </button>
                      </div>
                    </div>

                    {/* Child's Age */}
                    <div>
                      <label htmlFor="childAge" className="block text-sm font-medium text-neutral-700 mb-1">
                        Child&apos;s Age (optional)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          id="childAge"
                          value={childAge || ''}
                          onChange={(e) => setChildAge(parseInt(e.target.value) || 0)}
                          min="0"
                          max="18"
                          className="flex-1 p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                          placeholder="Age"
                        />
                        <select
                          value={ageUnit}
                          onChange={(e) => setAgeUnit(e.target.value as 'years' | 'months')}
                          className="p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                        >
                          <option value="years">Years</option>
                          <option value="months">Months</option>
                        </select>
                      </div>
                    </div>

                    {/* Child's Current Height */}
                    <div className="md:col-span-2">
                      <label htmlFor="childHeight" className="block text-sm font-medium text-neutral-700 mb-1">
                        Child&apos;s Current Height (optional)
                      </label>
                      <input
                        type="number"
                        id="childHeight"
                        value={childCurrentHeight || ''}
                        onChange={(e) => setChildCurrentHeight(parseFloat(e.target.value) || 0)}
                        min="0"
                        step="0.1"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                        placeholder={heightUnit === 'cm' ? 'Height in cm' : 'Height in feet (e.g., 4.5)'}
                      />
                    </div>

                    {/* Father's Height */}
                    <div>
                      <label htmlFor="fatherHeight" className="block text-sm font-medium text-neutral-700 mb-1">
                        <FiUser className="inline mr-1" />
                        Father&apos;s Height *
                      </label>
                      <input
                        type="number"
                        id="fatherHeight"
                        value={fatherHeight || ''}
                        onChange={(e) => setFatherHeight(parseFloat(e.target.value) || 0)}
                        min="0"
                        step="0.1"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                        placeholder={heightUnit === 'cm' ? 'Height in cm' : 'Height in feet (e.g., 5.9)'}
                        required
                      />
                    </div>

                    {/* Mother's Height */}
                    <div>
                      <label htmlFor="motherHeight" className="block text-sm font-medium text-neutral-700 mb-1">
                        <FiUser className="inline mr-1" />
                        Mother&apos;s Height *
                      </label>
                      <input
                        type="number"
                        id="motherHeight"
                        value={motherHeight || ''}
                        onChange={(e) => setMotherHeight(parseFloat(e.target.value) || 0)}
                        min="0"
                        step="0.1"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                        placeholder={heightUnit === 'cm' ? 'Height in cm' : 'Height in feet (e.g., 5.4)'}
                        required
                      />
                    </div>
                  </div>

                  {/* Calculate Button */}
                  <div className="text-center mb-6">
                    <button
                      onClick={calculatePredictedHeight}
                      disabled={!fatherHeight || !motherHeight}
                      className="w-full bg-primary text-white py-3 px-6 rounded font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Predict Adult Height
                    </button>
                  </div>

                  {/* Results */}
                  {isCalculated && predictedHeight && heightRange && (
                    <div ref={resultRef} className="bg-neutral-50 border border-neutral-200 rounded p-4 mb-6">
                      <h3 className="text-lg font-semibold text-neutral-800 mb-3">
                        Height Prediction Results
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                        <div>
                          <div className="text-2xl font-bold text-primary">
                            {formatHeight(predictedHeight)}
                          </div>
                          <div className="text-sm text-neutral-600">Predicted Height</div>
                        </div>
                        <div>
                          <div className="text-lg font-semibold text-neutral-700">
                            {formatHeight(heightRange.min)} - {formatHeight(heightRange.max)}
                          </div>
                          <div className="text-sm text-neutral-600">Range (±5 {heightUnit})</div>
                        </div>
                        {growthPercentile && (
                          <div>
                            <div className="text-lg font-semibold text-neutral-700">
                              {growthPercentile.toFixed(0)}th percentile
                            </div>
                            <div className="text-sm text-neutral-600">Growth Percentile</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  {isCalculated && predictedHeight && (
                    <div className="flex flex-wrap gap-2 mb-6">
                      <button
                        onClick={handlePrint}
                        className="flex items-center gap-2 px-3 py-2 bg-neutral-100 text-neutral-700 rounded hover:bg-neutral-200 transition-colors text-sm"
                      >
                        <FiPrinter size={14} />
                        Print
                      </button>
                      <button
                        onClick={handleSave}
                        className="flex items-center gap-2 px-3 py-2 bg-neutral-100 text-neutral-700 rounded hover:bg-neutral-200 transition-colors text-sm"
                      >
                        <FiSave size={14} />
                        Save
                      </button>
                      <button
                        onClick={handleShare}
                        className="flex items-center gap-2 px-3 py-2 bg-neutral-100 text-neutral-700 rounded hover:bg-neutral-200 transition-colors text-sm"
                      >
                        <FiShare2 size={14} />
                        Share
                      </button>
                    </div>
                  )}

                  {/* Educational Content */}
                  <div className="mt-8 p-6 bg-blue-50 rounded-lg border border-blue-200">
                    <h3 className="text-lg font-bold mb-4 text-blue-900">Understanding Height Prediction</h3>
                    <div className="space-y-3 text-blue-800">
                      <p>
                        <strong>Mid-Parental Height:</strong> The most common method, adding 13cm for boys or subtracting 13cm for girls from the average of parents&apos; heights.
                      </p>
                      <p>
                        <strong>Growth Patterns:</strong> Children typically follow predictable growth patterns, with growth spurts during infancy and adolescence.
                      </p>
                      <p>
                        <strong>Accuracy:</strong> Predictions are estimates based on genetics and current growth. Nutrition, health, and other factors can influence final height.
                      </p>
                      <p>
                        <strong>Note:</strong> This calculator provides estimates for educational purposes. Consult a pediatrician for professional growth assessment.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-4 space-y-6">
                {/* Related Calculators */}
                 <div className="bg-white rounded-lg border border-neutral-200 p-4">
                   <h3 className="text-lg font-semibold text-neutral-800 mb-3">Related Calculators</h3>
                   <RelatedCalculators 
                     currentCalculatorId="child-growth-height-predictor"
                     calculators={relatedCalculators}
                   />
                 </div>

                {/* Save Calculation */}
                <div className="bg-white rounded-lg border border-neutral-200 p-4">
                  <h3 className="text-lg font-semibold text-neutral-800 mb-3">Save Calculation</h3>
                  <p className="text-sm text-neutral-600 mb-3">
                    Save your height prediction results for future reference.
                  </p>
                  <button
                    onClick={handleSave}
                    disabled={!predictedHeight}
                    className="w-full bg-primary text-white py-2 px-4 rounded hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
                  >
                    <FiBookmark className="inline mr-2" size={14} />
                    Save This Calculation
                  </button>
                </div>

                {/* Saved Calculations */}
                <div className="bg-white rounded-lg border border-neutral-200 p-4">
                  <h3 className="text-lg font-semibold text-neutral-800 mb-3">Saved Calculations</h3>
                  <SavedCalculations
                    calculatorType="child-growth-height-predictor"
                    onLoad={(data) => {
                      setChildGender(data.childGender);
                      setChildAge(data.childAge || 0);
                      setChildCurrentHeight(data.childCurrentHeight || 0);
                      setFatherHeight(data.fatherHeight || 0);
                      setMotherHeight(data.motherHeight || 0);
                      setHeightUnit(data.heightUnit || 'cm');
                      setAgeUnit(data.ageUnit || 'years');
                      setPredictedHeight(data.predictedHeight);
                      setHeightRange(data.heightRange);
                      setGrowthPercentile(data.growthPercentile);
                      setIsCalculated(true);
                    }}
                  />
                </div>

                {/* Units Note */}
                <div className="bg-neutral-50 rounded-lg border border-neutral-200 p-4">
                  <h4 className="font-semibold text-neutral-800 mb-2">Units Note</h4>
                  <p className="text-sm text-neutral-600">
                    Height can be entered in centimeters (cm) or feet and inches. 
                    The calculator automatically converts between units for accurate predictions.
                  </p>
                </div>

                {/* Ad Placeholder */}
                <div className="bg-neutral-100 rounded-lg border border-neutral-200 p-8 text-center">
                  <p className="text-neutral-500 text-sm">Advertisement</p>
                  <div className="mt-2 h-32 bg-neutral-200 rounded flex items-center justify-center">
                    <span className="text-neutral-400 text-xs">Ad Space</span>
                  </div>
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
  const calculator = calculatorsData.find(calc => calc.slug === 'child-growth-height-predictor');
  
  if (!calculator) {
    return { notFound: true };
  }

  const relatedCalculatorSlugs = [
    'bmi-calculator', 'calorie-calculator', 'body-fat-percentage-calculator', 
    'ideal-weight-calculator'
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

export default ChildGrowthCalculator;
