import React, { useState, useRef } from 'react';
import Head from 'next/head';
import { GetStaticProps } from 'next';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import SavedCalculations from '../../components/SavedCalculations';
import { FiBookmark, FiShare2, FiDownload, FiPrinter, FiSave } from 'react-icons/fi';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface BloodPressureRangeCheckerProps {
  calculator: Calculator | null;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const BloodPressureRangeChecker: React.FC<BloodPressureRangeCheckerProps> = ({
  calculator,
  relatedCalculators,
  popularCalculators,
}) => {
  const [systolic, setSystolic] = useState<string>('');
  const [diastolic, setDiastolic] = useState<string>('');
  const [result, setResult] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [isCalculated, setIsCalculated] = useState<boolean>(false);
  const savedCalculationsRef = useRef<any>(null);

  const calculateBloodPressure = () => {
    const sys = parseFloat(systolic);
    const dia = parseFloat(diastolic);

    if (isNaN(sys) || isNaN(dia) || sys <= 0 || dia <= 0) {
      setResult('Please enter valid blood pressure values.');
      setCategory('');
      setIsCalculated(false);
      return;
    }

    let bpCategory = '';
    let bpResult = '';

    if (sys < 90 || dia < 60) {
      bpCategory = 'Low Blood Pressure (Hypotension)';
      bpResult = 'Your blood pressure is below normal range. Consider consulting a healthcare provider.';
    } else if (sys < 120 && dia < 80) {
      bpCategory = 'Normal';
      bpResult = 'Your blood pressure is in the normal range. Keep up the good work!';
    } else if (sys < 130 && dia < 80) {
      bpCategory = 'Elevated';
      bpResult = 'Your blood pressure is elevated. Consider lifestyle changes to prevent hypertension.';
    } else if (sys < 140 || dia < 90) {
      bpCategory = 'Stage 1 Hypertension';
      bpResult = 'You have Stage 1 high blood pressure. Consider consulting a healthcare provider.';
    } else if (sys < 180 || dia < 120) {
      bpCategory = 'Stage 2 Hypertension';
      bpResult = 'You have Stage 2 high blood pressure. Please consult a healthcare provider soon.';
    } else {
      bpCategory = 'Hypertensive Crisis';
      bpResult = 'This is a hypertensive crisis. Seek immediate medical attention!';
    }

    setCategory(bpCategory);
    setResult(bpResult);
    setIsCalculated(true);
  };

  const handleSave = () => {
    if (!isCalculated) return;
    
    const calculationData = {
      type: 'blood-pressure',
      systolic: parseFloat(systolic),
      diastolic: parseFloat(diastolic),
      category,
      result,
      timestamp: new Date().toISOString(),
    };

    if (savedCalculationsRef.current) {
      savedCalculationsRef.current.saveCalculation(calculationData);
    }
  };

  const handlePrint = () => {
    if (!isCalculated) return;
    window.print();
  };

  const handleShare = async () => {
    if (!isCalculated) return;
    
    const shareData = {
      title: 'Blood Pressure Range Checker Result',
      text: `My blood pressure category: ${category}. ${result}`,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      // Fallback: copy to clipboard
      const textToCopy = `${shareData.title}\n${shareData.text}\n${shareData.url}`;
      navigator.clipboard.writeText(textToCopy).then(() => {
        alert('Result copied to clipboard!');
      }).catch(() => {
        alert('Unable to copy to clipboard');
      });
    }
  };

  const handleLoadSavedCalculation = (data: any) => {
    if (data.type === 'blood-pressure') {
      setSystolic(data.systolic.toString());
      setDiastolic(data.diastolic.toString());
      setCategory(data.category);
      setResult(data.result);
      setIsCalculated(true);
    }
  };

  const breadcrumbItems = getCalculatorBreadcrumbs('blood-pressure-range-checker');

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Blood Pressure Range Checker - Check Your BP Category | MedCalc</title>
        <meta 
          name="description" 
          content="Check your blood pressure category with our free blood pressure range checker. Determine if your BP is normal, elevated, or indicates hypertension." 
        />
        <meta name="keywords" content="blood pressure, hypertension, hypotension, BP checker, health calculator" />
        <link rel="canonical" href="https://medcalc.app/calculator/blood-pressure-range-checker" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={breadcrumbItems} />
          
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl font-bold text-neutral-900 mb-6">
                Blood Pressure Range Checker
              </h1>

              {/* Calculator Card */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-8">
                <h2 className="text-xl font-semibold mb-4">Enter Your Blood Pressure</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div>
                    <label htmlFor="systolic" className="block text-sm font-medium text-neutral-700 mb-2">
                      Systolic Pressure (mmHg)
                    </label>
                    <input
                      type="number"
                      id="systolic"
                      value={systolic}
                      onChange={(e) => setSystolic(e.target.value)}
                      placeholder="e.g., 120"
                      className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="diastolic" className="block text-sm font-medium text-neutral-700 mb-2">
                      Diastolic Pressure (mmHg)
                    </label>
                    <input
                      type="number"
                      id="diastolic"
                      value={diastolic}
                      onChange={(e) => setDiastolic(e.target.value)}
                      placeholder="e.g., 80"
                      className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>
                </div>

                <button
                  onClick={calculateBloodPressure}
                  className="w-full bg-primary text-white py-3 px-6 rounded-md hover:bg-primary-dark transition-colors font-medium"
                >
                  Check Blood Pressure Range
                </button>

                {/* Results */}
                {isCalculated && (
                  <div className="mt-6 p-6 bg-primary-light rounded-lg">
                    <h3 className="text-xl font-semibold mb-2">Your Result</h3>
                    <div className="mb-3">
                      <span className="text-3xl font-bold text-primary">{category}</span>
                    </div>
                    <p className="text-neutral-700 mb-4">{result}</p>
                    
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
              </div>

              {/* Information Content */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-8">
                <h2>Understanding Blood Pressure Ranges</h2>
                <p>
                  Blood pressure is measured in millimeters of mercury (mmHg) and recorded as two numbers: 
                  systolic pressure (when the heart beats) over diastolic pressure (when the heart rests between beats).
                </p>

                <h3>Blood Pressure Categories</h3>
                <div className="overflow-x-auto my-4">
                  <table className="w-full border-collapse border border-neutral-300">
                    <thead>
                      <tr className="bg-neutral-100">
                        <th className="border border-neutral-300 px-4 py-2 text-left">Category</th>
                        <th className="border border-neutral-300 px-4 py-2 text-left">Systolic (mmHg)</th>
                        <th className="border border-neutral-300 px-4 py-2 text-left">Diastolic (mmHg)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-neutral-300 px-4 py-2 font-medium">Low Blood Pressure</td>
                        <td className="border border-neutral-300 px-4 py-2">Less than 90</td>
                        <td className="border border-neutral-300 px-4 py-2">Less than 60</td>
                      </tr>
                      <tr>
                        <td className="border border-neutral-300 px-4 py-2 font-medium">Normal</td>
                        <td className="border border-neutral-300 px-4 py-2">Less than 120</td>
                        <td className="border border-neutral-300 px-4 py-2">Less than 80</td>
                      </tr>
                      <tr>
                        <td className="border border-neutral-300 px-4 py-2 font-medium">Elevated</td>
                        <td className="border border-neutral-300 px-4 py-2">120-129</td>
                        <td className="border border-neutral-300 px-4 py-2">Less than 80</td>
                      </tr>
                      <tr>
                        <td className="border border-neutral-300 px-4 py-2 font-medium">Stage 1 Hypertension</td>
                        <td className="border border-neutral-300 px-4 py-2">130-139</td>
                        <td className="border border-neutral-300 px-4 py-2">80-89</td>
                      </tr>
                      <tr>
                        <td className="border border-neutral-300 px-4 py-2 font-medium">Stage 2 Hypertension</td>
                        <td className="border border-neutral-300 px-4 py-2">140-179</td>
                        <td className="border border-neutral-300 px-4 py-2">90-119</td>
                      </tr>
                      <tr>
                        <td className="border border-neutral-300 px-4 py-2 font-medium">Hypertensive Crisis</td>
                        <td className="border border-neutral-300 px-4 py-2">180 or higher</td>
                        <td className="border border-neutral-300 px-4 py-2">120 or higher</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <h3>Tips for Healthy Blood Pressure</h3>
                <ul>
                  <li>Maintain a healthy weight</li>
                  <li>Exercise regularly</li>
                  <li>Eat a balanced diet low in sodium</li>
                  <li>Limit alcohol consumption</li>
                  <li>Don&apos;t smoke</li>
                  <li>Manage stress effectively</li>
                  <li>Get adequate sleep</li>
                </ul>

                <h3>When to See a Doctor</h3>
                <p>
                  If your blood pressure consistently falls outside the normal range, consult with a healthcare provider. 
                  Regular monitoring is especially important if you have risk factors for hypertension.
                </p>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <RelatedCalculators 
                    calculators={relatedCalculators} 
                    currentCalculatorId="blood-pressure-range-checker" 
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

                {/* Health Note */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <h3 className="text-lg font-semibold mb-2">Important Note</h3>
                  <p className="text-sm text-neutral-600">
                    This calculator is for informational purposes only and should not replace professional medical advice. 
                    Always consult with a healthcare provider for medical concerns.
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
        popularCalculators={popularCalculators.map(calc => ({ 
          title: calc.title, 
          slug: calc.slug 
        }))}
      />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  
  const calculator = calculators.find(calc => calc.slug === 'blood-pressure-range-checker');
  
  const relatedCalculators = calculators
    .filter(calc => calc.category === 'health' && calc.slug !== 'blood-pressure-range-checker')
    .slice(0, 5);
  
  const popularCalculators = getPopularCalculators(calculators, 5);

  return {
    props: {
      calculator: calculator || null,
      relatedCalculators,
      popularCalculators,
    },
  };
};

export default BloodPressureRangeChecker;
