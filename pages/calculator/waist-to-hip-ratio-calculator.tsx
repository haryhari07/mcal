import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiDownload } from 'react-icons/fi';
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
import jsPDF from 'jspdf';

interface WaistHipRatioCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const WaistHipRatioCalculator = ({ calculator, relatedCalculators, popularCalculators }: WaistHipRatioCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [unit, setUnit] = useState<'us' | 'metric'>('us');
  const [age, setAge] = useState<number>(30);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [waistInches, setWaistInches] = useState<number>(32);
  const [waistCm, setWaistCm] = useState<number>(81);
  const [hipInches, setHipInches] = useState<number>(38);
  const [hipCm, setHipCm] = useState<number>(96);
  const [waistHipRatio, setWaistHipRatio] = useState<number | null>(null);
  const [riskCategory, setRiskCategory] = useState<string>('');
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Saved calculations ref
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle unit change
  const handleUnitChange = (newUnit: 'us' | 'metric') => {
    if (newUnit === unit) return;
    
    if (newUnit === 'metric') {
      // Convert US to metric
      setWaistCm(Math.round(waistInches * 2.54));
      setHipCm(Math.round(hipInches * 2.54));
    } else {
      // Convert metric to US
      setWaistInches(Math.round(waistCm / 2.54 * 10) / 10);
      setHipInches(Math.round(hipCm / 2.54 * 10) / 10);
    }
    
    setUnit(newUnit);
  };

  // Calculate waist-to-hip ratio
  const calculateWaistHipRatio = () => {
    const waist = unit === 'us' ? waistInches : waistCm;
    const hip = unit === 'us' ? hipInches : hipCm;
    
    if (waist <= 0 || hip <= 0) {
      alert('Please enter valid measurements');
      return;
    }

    const ratio = waist / hip;
    setWaistHipRatio(Math.round(ratio * 100) / 100);
    setRiskCategory(getRiskCategory(ratio, gender));
    setIsCalculated(true);
  };

  // Get risk category based on WHR and gender
  const getRiskCategory = (ratio: number, gender: 'male' | 'female'): string => {
    if (gender === 'male') {
      if (ratio < 0.90) return 'Low Risk';
      if (ratio < 0.95) return 'Moderate Risk';
      return 'High Risk';
    } else {
      if (ratio < 0.80) return 'Low Risk';
      if (ratio < 0.85) return 'Moderate Risk';
      return 'High Risk';
    }
  };

  // Get risk color
  const getRiskColor = (category: string): string => {
    switch (category) {
      case 'Low Risk': return 'text-green-600';
      case 'Moderate Risk': return 'text-yellow-600';
      case 'High Risk': return 'text-red-600';
      default: return 'text-neutral-600';
    }
  };

  // Save calculation
  const handleSave = async () => {
    if (!waistHipRatio) {
      alert('Please calculate your waist-to-hip ratio first');
      return;
    }

    const token = localStorage.getItem('authToken');
    
    if (!isAuthenticated || !user || !token) {
      router.push('/signin?redirect=' + encodeURIComponent(router.asPath));
      return;
    }

    try {
      const calculationData = {
        date: new Date().toISOString(),
        waistHipRatio,
        riskCategory,
        unit,
        waist: unit === 'us' ? { inches: waistInches } : { cm: waistCm },
        hip: unit === 'us' ? { inches: hipInches } : { cm: hipCm },
        gender,
        age
      };

      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          calculatorType: 'waist-hip-ratio',
          calculationData,
          title: `WHR: ${waistHipRatio} (${riskCategory})`
        })
      });

      const result = await response.json();

      if (response.ok) {
        alert('Calculation saved successfully!');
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
      alert('Failed to save calculation');
    }
  };

  // Print functionality
  const handlePrint = () => {
    if (!waistHipRatio) {
      alert('Please calculate your waist-to-hip ratio first');
      return;
    }
    window.print();
  };

  // Share functionality
  const handleShare = async () => {
    if (!waistHipRatio) {
      alert('Please calculate your waist-to-hip ratio first');
      return;
    }

    const shareUrl = `${window.location.origin}${router.asPath}?whr=${waistHipRatio}&category=${encodeURIComponent(riskCategory)}`;
    
    try {
      await navigator.clipboard.writeText(shareUrl);
      alert('Link copied to clipboard!');
    } catch (err) {
      console.error('Failed to copy: ', err);
      alert('Failed to copy link');
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    if (!waistHipRatio) {
      alert('Please calculate your waist-to-hip ratio first');
      return;
    }

    const csvData = [
      ['Metric', 'Value'],
      ['Date', new Date().toLocaleDateString()],
      ['Waist-to-Hip Ratio', waistHipRatio.toString()],
      ['Risk Category', riskCategory],
      ['Age', age.toString()],
      ['Gender', gender],
      ['Unit System', unit],
      ['Waist', unit === 'us' ? `${waistInches} inches` : `${waistCm} cm`],
      ['Hip', unit === 'us' ? `${hipInches} inches` : `${hipCm} cm`]
    ];

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `waist-hip-ratio-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Export to PDF
  const exportToPDF = () => {
    if (!waistHipRatio) {
      alert('Please calculate your waist-to-hip ratio first');
      return;
    }

    const pdf = new jsPDF();
    
    // Title
    pdf.setFontSize(20);
    pdf.text('Waist-to-Hip Ratio Report', 20, 30);
    
    // Date
    pdf.setFontSize(12);
    pdf.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 50);
    
    // Results
    pdf.setFontSize(14);
    pdf.text('Results:', 20, 70);
    pdf.setFontSize(12);
    pdf.text(`Waist-to-Hip Ratio: ${waistHipRatio}`, 30, 85);
    pdf.text(`Risk Category: ${riskCategory}`, 30, 100);
    pdf.text(`Age: ${age}`, 30, 115);
    pdf.text(`Gender: ${gender}`, 30, 130);
    
    // Measurements
    pdf.setFontSize(14);
    pdf.text('Measurements:', 20, 150);
    pdf.setFontSize(12);
    pdf.text(`Unit System: ${unit === 'us' ? 'US (Imperial)' : 'Metric'}`, 30, 165);
    pdf.text(`Waist: ${unit === 'us' ? `${waistInches} inches` : `${waistCm} cm`}`, 30, 180);
    pdf.text(`Hip: ${unit === 'us' ? `${hipInches} inches` : `${hipCm} cm`}`, 30, 195);
    
    // Health Information
    pdf.setFontSize(14);
    pdf.text('Health Risk Categories:', 20, 220);
    pdf.setFontSize(10);
    pdf.text('Men: Low Risk (<0.90), Moderate Risk (0.90-0.95), High Risk (>0.95)', 30, 235);
    pdf.text('Women: Low Risk (<0.80), Moderate Risk (0.80-0.85), High Risk (>0.85)', 30, 250);
    
    pdf.save(`waist-hip-ratio-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  // Load saved calculation
  const handleLoadSavedCalculation = (calculation: any) => {
    setUnit(calculation.unit || 'us');
    setAge(calculation.age || 30);
    setGender(calculation.gender || 'male');
    
    if (calculation.unit === 'us') {
      setWaistInches(calculation.waist?.inches || 32);
      setHipInches(calculation.hip?.inches || 38);
      setWaistCm(Math.round((calculation.waist?.inches || 32) * 2.54));
      setHipCm(Math.round((calculation.hip?.inches || 38) * 2.54));
    } else {
      setWaistCm(calculation.waist?.cm || 81);
      setHipCm(calculation.hip?.cm || 96);
      setWaistInches(Math.round((calculation.waist?.cm || 81) / 2.54 * 10) / 10);
      setHipInches(Math.round((calculation.hip?.cm || 96) / 2.54 * 10) / 10);
    }
    
    setWaistHipRatio(calculation.waistHipRatio);
    setRiskCategory(calculation.riskCategory || '');
    setIsCalculated(true);
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Waist-to-Hip Ratio Calculator - Modern Calculator</title>
        <meta name="description" content="Calculate your waist-to-hip ratio to assess health risks and body fat distribution. Get instant health risk assessment." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/waist-to-hip-ratio-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('waist-to-hip-ratio-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Waist-to-Hip Ratio Calculator</h1>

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
                      className={`px-4 py-3 text-sm font-medium ${unit === 'us' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                      onClick={() => handleUnitChange('us')}
                    >
                      US Units
                    </button>
                    <button
                      className={`px-4 py-3 text-sm font-medium ${unit === 'metric' ? 'text-primary border-b-2 border-primary' : 'text-neutral-600 hover:text-primary'}`}
                      onClick={() => handleUnitChange('metric')}
                    >
                      Metric Units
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
                        min="2"
                        max="120"
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      />
                    </div>

                    {/* Gender Toggle */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Gender
                      </label>
                      <div className="flex border border-neutral-300 rounded overflow-hidden">
                        <button
                          type="button"
                          className={`flex-1 py-2 px-4 text-center ${gender === 'male' ? 'bg-primary text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'}`}
                          onClick={() => setGender('male')}
                        >
                          Male
                        </button>
                        <button
                          type="button"
                          className={`flex-1 py-2 px-4 text-center ${gender === 'female' ? 'bg-primary text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'}`}
                          onClick={() => setGender('female')}
                        >
                          Female
                        </button>
                      </div>
                    </div>

                    {/* Waist Input */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Waist Circumference
                      </label>
                      <div className="flex items-center">
                        <input
                          type="number"
                          value={unit === 'us' ? waistInches : waistCm}
                          onChange={(e) => unit === 'us' ? setWaistInches(parseFloat(e.target.value) || 0) : setWaistCm(parseFloat(e.target.value) || 0)}
                          min="1"
                          max={unit === 'us' ? 100 : 250}
                          step="0.1"
                          className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                        <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                          {unit === 'us' ? 'in' : 'cm'}
                        </span>
                      </div>
                    </div>

                    {/* Hip Input */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Hip Circumference
                      </label>
                      <div className="flex items-center">
                        <input
                          type="number"
                          value={unit === 'us' ? hipInches : hipCm}
                          onChange={(e) => unit === 'us' ? setHipInches(parseFloat(e.target.value) || 0) : setHipCm(parseFloat(e.target.value) || 0)}
                          min="1"
                          max={unit === 'us' ? 100 : 250}
                          step="0.1"
                          className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                        <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">
                          {unit === 'us' ? 'in' : 'cm'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Calculate Button */}
                  <button
                    onClick={calculateWaistHipRatio}
                    className="w-full bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                  >
                    Calculate Waist-to-Hip Ratio
                  </button>

                  {/* Results */}
                  {isCalculated && waistHipRatio !== null && (
                    <div className="mt-6 p-4 bg-neutral-50 rounded-lg">
                      <h3 className="text-lg font-semibold mb-2">Your Results</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-neutral-600">Waist-to-Hip Ratio</p>
                          <p className="text-2xl font-bold text-primary">{waistHipRatio}</p>
                        </div>
                        <div>
                          <p className="text-sm text-neutral-600">Health Risk</p>
                          <p className={`text-lg font-semibold ${getRiskColor(riskCategory)}`}>{riskCategory}</p>
                        </div>
                      </div>
                      
                      {/* Action Buttons */}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          onClick={handlePrint}
                          className="flex items-center gap-2 px-3 py-2 bg-neutral-100 text-neutral-700 rounded hover:bg-neutral-200 transition-colors text-sm"
                        >
                          <FiPrinter className="w-4 h-4" />
                          Print
                        </button>
                        <button
                          onClick={handleSave}
                          className="flex items-center gap-2 px-3 py-2 bg-neutral-100 text-neutral-700 rounded hover:bg-neutral-200 transition-colors text-sm"
                        >
                          <FiSave className="w-4 h-4" />
                          Save
                        </button>
                        <button
                          onClick={exportToCSV}
                          className="flex items-center gap-2 px-3 py-2 bg-neutral-100 text-neutral-700 rounded hover:bg-neutral-200 transition-colors text-sm"
                        >
                          <FiDownload className="w-4 h-4" />
                          CSV
                        </button>
                        <button
                          onClick={exportToPDF}
                          className="flex items-center gap-2 px-3 py-2 bg-neutral-100 text-neutral-700 rounded hover:bg-neutral-200 transition-colors text-sm"
                        >
                          <FiDownload className="w-4 h-4" />
                          PDF
                        </button>
                        <button
                          onClick={handleShare}
                          className="flex items-center gap-2 px-3 py-2 bg-neutral-100 text-neutral-700 rounded hover:bg-neutral-200 transition-colors text-sm"
                        >
                          <FiShare2 className="w-4 h-4" />
                          Share
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* What is Waist-to-Hip Ratio Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">What is Waist-to-Hip Ratio?</h2>
                  <div className="prose max-w-none">
                    <p className="mb-4">
                      The waist-to-hip ratio (WHR) is a simple measurement that compares the circumference of your waist to that of your hips. 
                      It&apos;s calculated by dividing your waist measurement by your hip measurement. This ratio is an important indicator of health risk, 
                      particularly for cardiovascular disease, diabetes, and overall mortality risk.
                    </p>
                    <p className="mb-4">
                      Unlike BMI, which only considers height and weight, WHR provides insight into body fat distribution. Research shows that 
                      people who carry more weight around their waist (apple-shaped body) have higher health risks than those who carry weight 
                      around their hips and thighs (pear-shaped body).
                    </p>
                  </div>
                </div>
              </div>

              {/* WHR Calculation Formula Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">WHR Calculation Formula</h2>
                  <div className="prose max-w-none">
                    <div className="bg-neutral-50 p-4 rounded-lg mb-4">
                      <div className="text-center">
                        <div className="text-lg font-mono">WHR = Waist Circumference ÷ Hip Circumference</div>
                      </div>
                    </div>
                    <p className="mb-4">
                      <strong>Example:</strong> If your waist measures 32 inches and your hips measure 40 inches:
                      <br />WHR = 32 ÷ 40 = 0.80
                    </p>
                    <h3 className="text-lg font-semibold mb-2">How to Measure Correctly</h3>
                    <ul className="list-disc pl-5 space-y-1 mb-4">
                      <li><strong>Waist:</strong> Measure at the narrowest point, usually just above the navel and below the rib cage</li>
                      <li><strong>Hip:</strong> Measure at the widest point of the hips and buttocks</li>
                      <li>Use a flexible measuring tape and ensure it&apos;s level around your body</li>
                      <li>Take measurements while standing and breathing normally</li>
                      <li>Don&apos;t pull the tape too tight or too loose</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* WHR Categories Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">WHR Categories</h2>
                  <div className="prose max-w-none">
                    <p className="mb-4">
                      Health risk categories vary between men and women due to differences in natural body fat distribution:
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                      <div className="border border-neutral-200 rounded-lg p-4">
                        <h4 className="font-semibold mb-3 text-blue-600">Men</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center p-2 bg-green-50 rounded">
                            <span className="font-medium">Low Risk</span>
                            <span className="text-green-600 font-semibold">&lt; 0.90</span>
                          </div>
                          <div className="flex justify-between items-center p-2 bg-yellow-50 rounded">
                            <span className="font-medium">Moderate Risk</span>
                            <span className="text-yellow-600 font-semibold">0.90 - 0.95</span>
                          </div>
                          <div className="flex justify-between items-center p-2 bg-red-50 rounded">
                            <span className="font-medium">High Risk</span>
                            <span className="text-red-600 font-semibold">&gt; 0.95</span>
                          </div>
                        </div>
                      </div>
                      <div className="border border-neutral-200 rounded-lg p-4">
                        <h4 className="font-semibold mb-3 text-pink-600">Women</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center p-2 bg-green-50 rounded">
                            <span className="font-medium">Low Risk</span>
                            <span className="text-green-600 font-semibold">&lt; 0.80</span>
                          </div>
                          <div className="flex justify-between items-center p-2 bg-yellow-50 rounded">
                            <span className="font-medium">Moderate Risk</span>
                            <span className="text-yellow-600 font-semibold">0.80 - 0.85</span>
                          </div>
                          <div className="flex justify-between items-center p-2 bg-red-50 rounded">
                            <span className="font-medium">High Risk</span>
                            <span className="text-red-600 font-semibold">&gt; 0.85</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Limitations of WHR Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">Limitations of WHR</h2>
                  <div className="prose max-w-none">
                    <p className="mb-4">
                      While WHR is a valuable health indicator, it has some limitations:
                    </p>
                    <ul className="list-disc pl-5 space-y-2 mb-4">
                      <li>It doesn&apos;t distinguish between muscle and fat mass</li>
                      <li>May not be accurate for very muscular individuals</li>
                      <li>Doesn&apos;t account for overall body size</li>
                      <li>May be less reliable for people with certain body types</li>
                      <li>Should be used alongside other health assessments</li>
                    </ul>
                    <div className="bg-amber-50 border border-amber-200 rounded p-4">
                      <p className="text-amber-800">
                        <strong>Important:</strong> WHR should be used as part of a comprehensive health assessment. 
                        Consult with healthcare professionals for personalized health advice.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Frequently Asked Questions Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">Frequently Asked Questions</h2>
                  <div className="prose max-w-none">
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-semibold mb-2">What&apos;s the difference between WHR and BMI?</h4>
                        <p className="text-sm text-neutral-600">
                          BMI measures overall body weight relative to height, while WHR specifically measures body fat distribution. 
                          WHR can identify health risks that BMI might miss, especially for people with normal BMI but high abdominal fat.
                        </p>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-2">How often should I measure my WHR?</h4>
                        <p className="text-sm text-neutral-600">
                          For general health monitoring, measuring WHR every 3-6 months is sufficient. If you&apos;re actively trying to lose weight 
                          or improve your health, monthly measurements can help track progress.
                        </p>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-2">Can WHR change with age?</h4>
                        <p className="text-sm text-neutral-600">
                          Yes, WHR typically increases with age due to changes in metabolism, hormone levels, and body composition. 
                          Regular exercise and a healthy diet can help maintain a healthy WHR as you age.
                        </p>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-2">Is WHR accurate for all ethnicities?</h4>
                        <p className="text-sm text-neutral-600">
                          While WHR is generally applicable across ethnicities, some research suggests that risk thresholds may vary 
                          slightly between different ethnic groups. Consult healthcare providers familiar with your background for personalized advice.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* References Section */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">References</h2>
                  <div className="prose max-w-none">
                    <ol className="list-decimal pl-5 space-y-2 text-sm">
                      <li>World Health Organization. (2008). Waist circumference and waist-hip ratio: report of a WHO expert consultation.</li>
                      <li>Ashwell, M., & Gibson, S. (2016). Waist-to-height ratio as an indicator of &apos;early health risk&apos;. British Journal of Nutrition.</li>
                      <li>Yusuf, S., et al. (2005). Obesity and the risk of myocardial infarction in 27,000 participants. The Lancet.</li>
                      <li>American Heart Association. (2021). Understanding and Managing High Blood Pressure.</li>
                    </ol>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="lg:sticky lg:top-24 space-y-6">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                  <div className="p-4 border-b border-neutral-200">
                    <h3 className="text-lg font-semibold">Related Calculators</h3>
                  </div>
                  <div className="p-4">
                    <div className="space-y-3">
                      <Link href="/calculator/bmi-calculator" className="block p-3 rounded-lg border border-neutral-200 hover:border-primary hover:bg-primary/5 transition-colors">
                        <div className="font-medium text-neutral-900">BMI Calculator</div>
                        <div className="text-sm text-neutral-600">Calculate Body Mass Index</div>
                      </Link>
                      <Link href="/calculator/body-fat-percentage-calculator" className="block p-3 rounded-lg border border-neutral-200 hover:border-primary hover:bg-primary/5 transition-colors">
                        <div className="font-medium text-neutral-900">Body Fat Calculator</div>
                        <div className="text-sm text-neutral-600">Estimate body fat percentage</div>
                      </Link>
                      <Link href="/calculator/calorie-calculator" className="block p-3 rounded-lg border border-neutral-200 hover:border-primary hover:bg-primary/5 transition-colors">
                        <div className="font-medium text-neutral-900">Calorie Calculator</div>
                        <div className="text-sm text-neutral-600">Calculate daily calorie needs</div>
                      </Link>
                      <Link href="/calculator/macro-calculator" className="block p-3 rounded-lg border border-neutral-200 hover:border-primary hover:bg-primary/5 transition-colors">
                        <div className="font-medium text-neutral-900">Macro Calculator</div>
                        <div className="text-sm text-neutral-600">Calculate macronutrient needs</div>
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Save Calculation */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                  <div className="p-4 border-b border-neutral-200">
                    <h3 className="text-lg font-semibold">Save Calculation</h3>
                  </div>
                  <div className="p-4">
                    <p className="text-sm text-neutral-600 mb-3">
                      Save your waist-to-hip ratio calculation to track your progress over time.
                    </p>
                    <button
                      onClick={handleSave}
                      className="w-full bg-primary text-white py-2 px-4 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                    >
                      Save This Calculation
                    </button>
                  </div>
                </div>

                {/* Saved Calculations */}
                <SavedCalculations 
                  ref={savedCalculationsRef}
                  calculatorType="waist-hip-ratio"
                  onLoad={handleLoadSavedCalculation}
                />

                {/* About Units */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                  <div className="p-4 border-b border-neutral-200">
                    <h3 className="text-lg font-semibold">About Units</h3>
                  </div>
                  <div className="p-4">
                    <div className="space-y-3 text-sm">
                      <div>
                        <div className="font-medium text-neutral-900">US (Imperial)</div>
                        <div className="text-neutral-600">Measurements in inches</div>
                      </div>
                      <div>
                        <div className="font-medium text-neutral-900">Metric</div>
                        <div className="text-neutral-600">Measurements in centimeters</div>
                      </div>
                      <div className="pt-2 border-t border-neutral-200">
                        <div className="text-neutral-600">
                          <strong>Tip:</strong> For accurate measurements, use a flexible measuring tape and measure at the narrowest part of your waist and the widest part of your hips.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Advertisement Placeholder */}
                <div className="bg-neutral-100 rounded-lg border border-neutral-200 p-8">
                  <div className="text-center text-neutral-500">
                    <div className="text-sm font-medium mb-1">Advertisement</div>
                    <div className="text-xs">Sponsored Content</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer 
        categories={getCategoriesWithCounts(calculatorsData as Calculator[])}
        popularCalculators={popularCalculators}
      />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculator = calculatorsData.find(calc => calc.slug === 'waist-to-hip-ratio-calculator');
  
  if (!calculator) {
    return {
      notFound: true,
    };
  }

  const relatedCalculators = calculatorsData
    .filter(calc => 
      calc.category === calculator.category && 
      calc.slug !== calculator.slug
    )
    .slice(0, 5);

  const popularCalculators = getPopularCalculators(calculatorsData as Calculator[], 5);

  return {
    props: {
      calculator,
      relatedCalculators,
      popularCalculators,
    },
  };
};

export default WaistHipRatioCalculator;
