import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark } from 'react-icons/fi';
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

interface WaistHeightRatioCalculatorProps {
  calculator: Calculator;
  relatedCalculators: Calculator[];
  popularCalculators: Calculator[];
}

const WaistHeightRatioCalculator = ({ calculator, relatedCalculators, popularCalculators }: WaistHeightRatioCalculatorProps) => {
  // Auth and router hooks
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // State for calculator inputs
  const [unit, setUnit] = useState<'us' | 'metric'>('us');
  const [age, setAge] = useState<number>(30);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [heightFeet, setHeightFeet] = useState<number>(5);
  const [heightInches, setHeightInches] = useState<number>(8);
  const [heightCm, setHeightCm] = useState<number>(173);
  const [waistInches, setWaistInches] = useState<number>(32);
  const [waistCm, setWaistCm] = useState<number>(81);
  const [waistHeightRatio, setWaistHeightRatio] = useState<number | null>(null);
  const [riskCategory, setRiskCategory] = useState<string>('');
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Saved calculations ref
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Handle unit change
  const handleUnitChange = (newUnit: 'us' | 'metric') => {
    if (newUnit === unit) return;
    
    if (newUnit === 'metric') {
      // Convert US to metric
      const totalInches = heightFeet * 12 + heightInches;
      setHeightCm(Math.round(totalInches * 2.54));
      setWaistCm(Math.round(waistInches * 2.54));
    } else {
      // Convert metric to US
      const totalInches = heightCm / 2.54;
      setHeightFeet(Math.floor(totalInches / 12));
      setHeightInches(Math.round(totalInches % 12));
      setWaistInches(Math.round(waistCm / 2.54 * 10) / 10);
    }
    
    setUnit(newUnit);
  };

  // Calculate waist-to-height ratio
  const calculateWaistHeightRatio = () => {
    let heightInCm: number;
    let waistInCm: number;
    
    if (unit === 'us') {
      const totalInches = heightFeet * 12 + heightInches;
      heightInCm = totalInches * 2.54;
      waistInCm = waistInches * 2.54;
    } else {
      heightInCm = heightCm;
      waistInCm = waistCm;
    }
    
    if (heightInCm <= 0 || waistInCm <= 0) {
      alert('Please enter valid measurements');
      return;
    }

    const ratio = waistInCm / heightInCm;
    setWaistHeightRatio(Math.round(ratio * 1000) / 1000);
    setRiskCategory(getRiskCategory(ratio));
    setIsCalculated(true);
  };

  // Get risk category based on WHtR
  const getRiskCategory = (ratio: number): string => {
    if (ratio < 0.40) return 'Underweight';
    if (ratio < 0.50) return 'Healthy Weight';
    if (ratio < 0.60) return 'Overweight';
    return 'Obese';
  };

  // Get risk color
  const getRiskColor = (category: string): string => {
    switch (category) {
      case 'Underweight': return 'text-blue-600';
      case 'Healthy Weight': return 'text-green-600';
      case 'Overweight': return 'text-yellow-600';
      case 'Obese': return 'text-red-600';
      default: return 'text-neutral-600';
    }
  };

  // Get health risk level
  const getHealthRisk = (ratio: number): string => {
    if (ratio < 0.40) return 'May indicate underweight';
    if (ratio < 0.50) return 'Low health risk';
    if (ratio < 0.60) return 'Increased health risk';
    return 'Substantially increased health risk';
  };

  // Save calculation
  const handleSave = async () => {
    if (!waistHeightRatio) {
      alert('Please calculate your waist-to-height ratio first');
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
        waistHeightRatio,
        riskCategory,
        healthRisk: getHealthRisk(waistHeightRatio),
        unit,
        height: unit === 'us' ? { feet: heightFeet, inches: heightInches } : { cm: heightCm },
        waist: unit === 'us' ? { inches: waistInches } : { cm: waistCm },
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
          calculatorType: 'waist-height-ratio',
          calculationData,
          title: `WHtR: ${waistHeightRatio} (${riskCategory})`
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
    window.print();
  };

  // Share functionality
  const handleShare = async () => {
    if (!waistHeightRatio) {
      alert('Please calculate your waist-to-height ratio first');
      return;
    }

    const shareData = {
      title: 'Waist-to-Height Ratio Calculator Result',
      text: `My Waist-to-Height Ratio is ${waistHeightRatio} (${riskCategory})`,
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(`${shareData.text} - ${shareData.url}`);
        alert('Result copied to clipboard!');
      }
    } catch (error) {
      console.error('Error sharing:', error);
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(`${shareData.text} - ${shareData.url}`);
        alert('Result copied to clipboard!');
      } catch (clipboardError) {
        console.error('Clipboard error:', clipboardError);
        alert('Unable to share or copy to clipboard');
      }
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    if (!waistHeightRatio) {
      alert('Please calculate your waist-to-height ratio first');
      return;
    }

    const csvData = [
      ['Metric', 'Value'],
      ['Date', new Date().toLocaleDateString()],
      ['Waist-to-Height Ratio', waistHeightRatio.toString()],
      ['Risk Category', riskCategory],
      ['Health Risk', getHealthRisk(waistHeightRatio)],
      ['Age', age.toString()],
      ['Gender', gender],
      ['Unit System', unit === 'us' ? 'US (Imperial)' : 'Metric'],
      ['Height', unit === 'us' ? `${heightFeet}'${heightInches}"` : `${heightCm} cm`],
      ['Waist', unit === 'us' ? `${waistInches} in` : `${waistCm} cm`]
    ];

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `waist-height-ratio-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  // Export to PDF
  const exportToPDF = async () => {
    if (!waistHeightRatio) {
      alert('Please calculate your waist-to-height ratio first');
      return;
    }

    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();

      // Title
      doc.setFontSize(20);
      doc.text('Waist-to-Height Ratio Calculator Result', 20, 30);

      // Date
      doc.setFontSize(12);
      doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 50);

      // Results
      doc.setFontSize(14);
      doc.text('Results:', 20, 70);
      doc.setFontSize(12);
      doc.text(`Waist-to-Height Ratio: ${waistHeightRatio}`, 30, 85);
      doc.text(`Risk Category: ${riskCategory}`, 30, 100);
      doc.text(`Health Risk: ${getHealthRisk(waistHeightRatio)}`, 30, 115);

      // Input Data
      doc.setFontSize(14);
      doc.text('Input Data:', 20, 140);
      doc.setFontSize(12);
      doc.text(`Age: ${age} years`, 30, 155);
      doc.text(`Gender: ${gender}`, 30, 170);
      doc.text(`Unit System: ${unit === 'us' ? 'US (Imperial)' : 'Metric'}`, 30, 185);
      doc.text(`Height: ${unit === 'us' ? `${heightFeet}'${heightInches}"` : `${heightCm} cm`}`, 30, 200);
      doc.text(`Waist: ${unit === 'us' ? `${waistInches} in` : `${waistCm} cm`}`, 30, 215);

      // Save the PDF
      doc.save(`waist-height-ratio-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    }
  };

  // Load saved calculation
  const handleLoadSavedCalculation = (calculation: any) => {
    const data = calculation.calculationData;
    
    setUnit(data.unit);
    setAge(data.age);
    setGender(data.gender);
    
    if (data.unit === 'us') {
      setHeightFeet(data.height.feet);
      setHeightInches(data.height.inches);
      setWaistInches(data.waist.inches);
    } else {
      setHeightCm(data.height.cm);
      setWaistCm(data.waist.cm);
    }
    
    setWaistHeightRatio(data.waistHeightRatio);
    setRiskCategory(data.riskCategory);
    setIsCalculated(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Waist-to-Height Ratio Calculator - Modern Calculator</title>
        <meta name="description" content="Calculate your waist-to-height ratio to assess body shape and health risks. More accurate than BMI for some health assessments." />
        <link rel="canonical" href="https://calculatorhub.com/calculator/waist-to-height-ratio-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('waist-to-height-ratio-calculator')} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">Waist-to-Height Ratio Calculator</h1>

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

                    {/* Height Input */}
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1">
                        Height
                      </label>
                      {unit === 'us' ? (
                        <div className="flex gap-2">
                          <div className="flex items-center flex-1">
                            <input
                              type="number"
                              value={heightFeet}
                              onChange={(e) => setHeightFeet(parseInt(e.target.value) || 0)}
                              min="1"
                              max="8"
                              className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                            />
                            <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">ft</span>
                          </div>
                          <div className="flex items-center flex-1">
                            <input
                              type="number"
                              value={heightInches}
                              onChange={(e) => setHeightInches(parseInt(e.target.value) || 0)}
                              min="0"
                              max="11"
                              className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                            />
                            <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">in</span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center">
                          <input
                            type="number"
                            value={heightCm}
                            onChange={(e) => setHeightCm(parseInt(e.target.value) || 0)}
                            min="50"
                            max="250"
                            className="w-full p-2 border border-neutral-300 rounded-l focus:ring-2 focus:ring-primary focus:border-primary"
                          />
                          <span className="bg-neutral-100 px-3 py-2 border border-l-0 border-neutral-300 rounded-r">cm</span>
                        </div>
                      )}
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
                  </div>

                  {/* Calculate Button */}
                  <button
                    onClick={calculateWaistHeightRatio}
                    className="w-full bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                  >
                    Calculate Waist-to-Height Ratio
                  </button>

                  {/* Results */}
                  {isCalculated && waistHeightRatio !== null && (
                    <div className="mt-6 p-4 bg-neutral-50 rounded-lg">
                      <h3 className="text-lg font-semibold mb-2">Your Results</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-neutral-600">Waist-to-Height Ratio</p>
                          <p className="text-2xl font-bold text-primary">{waistHeightRatio}</p>
                        </div>
                        <div>
                          <p className="text-sm text-neutral-600">Category</p>
                          <p className={`text-lg font-semibold ${getRiskColor(riskCategory)}`}>{riskCategory}</p>
                        </div>
                      </div>
                      <div className="mt-3">
                        <p className="text-sm text-neutral-600">Health Risk Assessment</p>
                        <p className="text-sm font-medium">{getHealthRisk(waistHeightRatio)}</p>
                      </div>

                      {/* Action Buttons */}
                      <div className="mt-4 pt-4 border-t border-neutral-200">
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={handlePrint}
                            className="flex items-center gap-2 px-3 py-2 text-sm bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
                          >
                            <FiPrinter className="w-4 h-4" />
                            Print
                          </button>
                          <button
                            onClick={handleSave}
                            className="flex items-center gap-2 px-3 py-2 text-sm bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
                          >
                            <FiSave className="w-4 h-4" />
                            Save
                          </button>
                          <button
                            onClick={exportToCSV}
                            className="flex items-center gap-2 px-3 py-2 text-sm bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
                          >
                            CSV
                          </button>
                          <button
                            onClick={exportToPDF}
                            className="flex items-center gap-2 px-3 py-2 text-sm bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
                          >
                            PDF
                          </button>
                          <button
                            onClick={handleShare}
                            className="flex items-center gap-2 px-3 py-2 text-sm bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
                          >
                            <FiShare2 className="w-4 h-4" />
                            Share
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* What is Waist-to-Height Ratio? */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">What is Waist-to-Height Ratio?</h2>
                  <div className="prose max-w-none">
                    <p className="mb-4">
                      The waist-to-height ratio (WHtR) is a simple yet powerful health screening tool that compares your waist circumference to your height. 
                      This measurement is increasingly recognized by health professionals as a more accurate predictor of health risks than traditional BMI, 
                      particularly for cardiovascular disease, diabetes, and metabolic syndrome.
                    </p>
                    <p className="mb-4">
                      Unlike BMI, which only considers height and weight, WHtR specifically measures central obesity - the dangerous accumulation of fat around 
                      the midsection that surrounds vital organs. This makes it a superior indicator of health risks across different ages, genders, and ethnicities.
                    </p>
                  </div>
                </div>
              </div>

              {/* WHtR Calculation Formula */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">WHtR Calculation Formula</h2>
                  <div className="prose max-w-none">
                    <div className="bg-gray-50 p-4 rounded-lg mb-4">
                      <p className="text-center text-lg font-mono">
                        WHtR = Waist Circumference (cm) ÷ Height (cm)
                      </p>
                    </div>
                    <p className="mb-4">
                      The calculation is straightforward: divide your waist circumference by your height, both measured in the same units. 
                      The result is a decimal number that indicates your health risk level.
                    </p>
                    <div className="bg-blue-50 border border-blue-200 rounded p-4">
                      <p className="text-sm text-blue-800">
                        <strong>Example:</strong> If your waist is 80 cm and height is 170 cm: WHtR = 80 ÷ 170 = 0.47 (Healthy range)
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* WHtR Categories */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">WHtR Categories</h2>
                  <div className="prose max-w-none">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                      <div>
                        <h4 className="font-semibold mb-3 text-lg">Ratio Categories</h4>
                        <div className="space-y-2">
                          <div className="flex items-center p-2 rounded" style={{backgroundColor: '#dbeafe'}}>
                            <span className="font-medium text-blue-700">Under 0.40:</span>
                            <span className="ml-2">Underweight</span>
                          </div>
                          <div className="flex items-center p-2 rounded" style={{backgroundColor: '#dcfce7'}}>
                            <span className="font-medium text-green-700">0.40 - 0.50:</span>
                            <span className="ml-2">Healthy Weight</span>
                          </div>
                          <div className="flex items-center p-2 rounded" style={{backgroundColor: '#fef3c7'}}>
                            <span className="font-medium text-yellow-700">0.50 - 0.60:</span>
                            <span className="ml-2">Overweight</span>
                          </div>
                          <div className="flex items-center p-2 rounded" style={{backgroundColor: '#fee2e2'}}>
                            <span className="font-medium text-red-700">Over 0.60:</span>
                            <span className="ml-2">Obese</span>
                          </div>
                        </div>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-3 text-lg">Health Risk Levels</h4>
                        <div className="space-y-2 text-sm">
                          <div className="p-2 border-l-4 border-blue-400">
                            <strong>Under 0.40:</strong> May indicate underweight; consult healthcare provider
                          </div>
                          <div className="p-2 border-l-4 border-green-400">
                            <strong>0.40 - 0.50:</strong> Low health risk; maintain current lifestyle
                          </div>
                          <div className="p-2 border-l-4 border-yellow-400">
                            <strong>0.50 - 0.60:</strong> Increased health risk; consider lifestyle changes
                          </div>
                          <div className="p-2 border-l-4 border-red-400">
                            <strong>Over 0.60:</strong> Substantially increased risk; seek medical advice
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* The 0.5 Rule */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">The &quot;0.5 Rule&quot;</h2>
                  <div className="prose max-w-none">
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                      <h3 className="text-lg font-semibold text-green-800 mb-2">Simple Health Guideline</h3>
                      <p className="text-green-700">
                        Keep your waist circumference to less than half your height for optimal health.
                      </p>
                    </div>
                    <p className="mb-4">
                      The &quot;0.5 rule&quot; is a simple, universal guideline that applies to men and women of all ages and ethnicities. 
                      This easy-to-remember rule suggests that your waist measurement should be less than half your height to maintain good health.
                    </p>
                    <ul className="list-disc pl-5 space-y-2 mb-4">
                      <li>Universal application across all demographics</li>
                      <li>Easy to remember and implement</li>
                      <li>Scientifically validated across multiple studies</li>
                      <li>More accurate than BMI for health risk assessment</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Advantages over BMI */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">Advantages over BMI</h2>
                  <div className="prose max-w-none">
                    <p className="mb-4">
                      While BMI has been the standard for decades, WHtR offers several significant advantages for health assessment:
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <h4 className="font-semibold mb-2 text-green-600">WHtR Advantages</h4>
                        <ul className="list-disc pl-5 space-y-1 text-sm">
                          <li>Better predictor of cardiovascular disease</li>
                          <li>More accurate for different ethnicities</li>
                          <li>Accounts for central obesity (belly fat)</li>
                          <li>Same thresholds for all adults</li>
                          <li>Simpler measurement process</li>
                          <li>Better correlation with health risks</li>
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-2 text-orange-600">BMI Limitations</h4>
                        <ul className="list-disc pl-5 space-y-1 text-sm">
                          <li>Doesn&apos;t distinguish muscle from fat</li>
                          <li>Less accurate for athletes</li>
                          <li>Varies by ethnicity and age</li>
                          <li>Doesn&apos;t measure fat distribution</li>
                          <li>May misclassify body types</li>
                          <li>Limited health risk prediction</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* How to Measure */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">How to Measure Your Waist Correctly</h2>
                  <div className="prose max-w-none">
                    <p className="mb-4">
                      Accurate waist measurement is crucial for reliable WHtR calculation. Follow these steps for precise measurement:
                    </p>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                      <h4 className="font-semibold mb-2">Step-by-Step Instructions</h4>
                      <ol className="list-decimal pl-5 space-y-2 text-sm">
                        <li>Stand upright with feet shoulder-width apart</li>
                        <li>Locate the narrowest point of your waist (usually just above the navel)</li>
                        <li>Use a flexible, non-stretching measuring tape</li>
                        <li>Wrap the tape around your waist, keeping it level and parallel to the floor</li>
                        <li>Ensure the tape is snug but not tight (don&apos;t compress the skin)</li>
                        <li>Take the measurement at the end of a normal exhale</li>
                        <li>Record the measurement to the nearest 0.1 cm or 1/8 inch</li>
                      </ol>
                    </div>
                    <div className="bg-red-50 border border-red-200 rounded p-4">
                      <h4 className="font-semibold mb-2 text-red-800">Common Mistakes to Avoid</h4>
                      <ul className="list-disc pl-5 space-y-1 text-sm text-red-700">
                        <li>Measuring over clothing</li>
                        <li>Pulling the tape too tight</li>
                        <li>Measuring at the wrong location (too high or too low)</li>
                        <li>Taking measurement while holding breath</li>
                        <li>Using a stretchy or cloth tape measure</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              {/* Frequently Asked Questions */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">Frequently Asked Questions</h2>
                  <div className="prose max-w-none">
                    <div className="space-y-4">
                      <div className="border-b border-gray-200 pb-4">
                        <h4 className="font-semibold mb-2">Is WHtR more accurate than BMI?</h4>
                        <p className="text-sm text-gray-600">
                          Yes, research shows WHtR is generally more accurate for predicting health risks, especially cardiovascular disease. 
                          It better accounts for body fat distribution and is more consistent across different populations.
                        </p>
                      </div>
                      <div className="border-b border-gray-200 pb-4">
                        <h4 className="font-semibold mb-2">What&apos;s the ideal WHtR for good health?</h4>
                        <p className="text-sm text-gray-600">
                          A WHtR between 0.40 and 0.50 is considered healthy for most adults. The &quot;0.5 rule&quot; suggests keeping your ratio below 0.5 for optimal health.
                        </p>
                      </div>
                      <div className="border-b border-gray-200 pb-4">
                        <h4 className="font-semibold mb-2">Does WHtR work for children and elderly?</h4>
                        <p className="text-sm text-gray-600">
                          WHtR is primarily validated for adults aged 18-65. For children and elderly individuals, consult healthcare providers for appropriate assessment methods.
                        </p>
                      </div>
                      <div className="border-b border-gray-200 pb-4">
                        <h4 className="font-semibold mb-2">How often should I measure my WHtR?</h4>
                        <p className="text-sm text-gray-600">
                          Monthly measurements are sufficient for tracking progress. Daily fluctuations are normal due to factors like hydration and food intake.
                        </p>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-2">Can WHtR predict specific diseases?</h4>
                        <p className="text-sm text-gray-600">
                          While WHtR is an excellent health risk indicator, it cannot diagnose specific conditions. It should be used as part of comprehensive health assessments.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* References */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200 mb-8">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-4">References</h2>
                  <div className="prose max-w-none">
                    <ol className="list-decimal pl-5 space-y-2 text-sm">
                      <li>
                        Ashwell, M., & Hsieh, S. D. (2005). Six reasons why the waist-to-height ratio is a rapid and effective global indicator for health risks of obesity and how its use could simplify the international public health message on obesity. <em>International Journal of Food Sciences and Nutrition</em>, 56(5), 303-307.
                      </li>
                      <li>
                        Browning, L. M., Hsieh, S. D., & Ashwell, M. (2010). A systematic review of waist-to-height ratio as a screening tool for the prediction of cardiovascular disease and diabetes: 0.5 could be a suitable global boundary value. <em>Nutrition Research Reviews</em>, 23(2), 247-269.
                      </li>
                      <li>
                        Savva, S. C., Lamnisos, D., & Kafatos, A. G. (2013). Predicting cardiometabolic risk: waist-to-height ratio or BMI. A meta-analysis. <em>Diabetes, Metabolic Syndrome and Obesity: Targets and Therapy</em>, 6, 403-419.
                      </li>
                      <li>
                        World Health Organization. (2011). Waist circumference and waist-hip ratio: report of a WHO expert consultation. Geneva: World Health Organization.
                      </li>
                    </ol>
                    <div className="bg-blue-50 border border-blue-200 rounded p-4 mt-4">
                      <p className="text-sm text-blue-800">
                        <strong>Medical Disclaimer:</strong> This calculator is for educational purposes only and should not replace professional medical advice. 
                        Always consult with healthcare professionals for comprehensive health evaluations and personalized recommendations.
                      </p>
                    </div>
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
                      <Link href="/calculator/waist-to-hip-ratio-calculator" className="block p-3 rounded-lg border border-neutral-200 hover:border-primary hover:bg-primary/5 transition-colors">
                        <div className="font-medium text-neutral-900">Waist-to-Hip Ratio</div>
                        <div className="text-sm text-neutral-600">Assess body fat distribution</div>
                      </Link>
                      <Link href="/calculator/body-fat-percentage-calculator" className="block p-3 rounded-lg border border-neutral-200 hover:border-primary hover:bg-primary/5 transition-colors">
                        <div className="font-medium text-neutral-900">Body Fat Calculator</div>
                        <div className="text-sm text-neutral-600">Estimate body fat percentage</div>
                      </Link>
                      <Link href="/calculator/lean-body-mass-calculator" className="block p-3 rounded-lg border border-neutral-200 hover:border-primary hover:bg-primary/5 transition-colors">
                        <div className="font-medium text-neutral-900">Lean Body Mass</div>
                        <div className="text-sm text-neutral-600">Calculate muscle mass</div>
                      </Link>
                      <Link href="/calculator/calorie-calculator" className="block p-3 rounded-lg border border-neutral-200 hover:border-primary hover:bg-primary/5 transition-colors">
                        <div className="font-medium text-neutral-900">Calorie Calculator</div>
                        <div className="text-sm text-neutral-600">Calculate daily calorie needs</div>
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
                      Save your waist-to-height ratio calculation to track your progress over time.
                    </p>
                    <button
                      onClick={handleSave}
                      className="w-full bg-primary text-white py-2 px-4 rounded-lg hover:bg-primary-dark transition-colors"
                    >
                      Save This Calculation
                    </button>
                  </div>
                </div>

                {/* Saved Calculations */}
                <SavedCalculations 
                  ref={savedCalculationsRef}
                  calculatorType="waist-height-ratio"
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
                        <h4 className="font-medium text-neutral-900 mb-1">US (Imperial) Units</h4>
                        <p className="text-neutral-600">Height in feet and inches, waist in inches</p>
                      </div>
                      <div>
                        <h4 className="font-medium text-neutral-900 mb-1">Metric Units</h4>
                        <p className="text-neutral-600">Height and waist in centimeters</p>
                      </div>
                      <div className="bg-neutral-50 p-3 rounded">
                        <p className="text-xs text-neutral-600">
                          <strong>Tip:</strong> For the most accurate results, measure your waist at the narrowest point, typically just above your navel.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Advertisement Placeholder */}
                <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                  <div className="p-4 border-b border-neutral-200">
                    <h3 className="text-sm font-medium text-neutral-500">Advertisement</h3>
                  </div>
                  <div className="p-4">
                    <div className="bg-neutral-100 rounded-lg h-48 flex items-center justify-center">
                      <p className="text-neutral-500 text-sm">Ad Space</p>
                    </div>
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
  const calculator = calculatorsData.find(calc => calc.slug === 'waist-to-height-ratio-calculator');
  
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

export default WaistHeightRatioCalculator;
