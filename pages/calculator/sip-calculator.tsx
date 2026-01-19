import React, { useState, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { useRouter } from 'next/router';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiTarget, FiDollarSign, FiPercent, FiCalendar, FiDownload } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import SavedCalculations, { SavedCalculationsRef } from '../../components/SavedCalculations';
import { useAuth } from '../../contexts/AuthContext';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface SIPCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const SIPCalculator: React.FC<SIPCalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // State for calculator inputs
  const [monthlyInvestment, setMonthlyInvestment] = useState<number>(5000);
  const [expectedReturn, setExpectedReturn] = useState<number>(12);
  const [timePeriod, setTimePeriod] = useState<number>(10);
  const [stepUpPercentage, setStepUpPercentage] = useState<number>(0);
  
  // State for calculation results
  const [maturityAmount, setMaturityAmount] = useState<number>(0);
  const [totalInvestment, setTotalInvestment] = useState<number>(0);
  const [totalReturns, setTotalReturns] = useState<number>(0);
  const [yearlyData, setYearlyData] = useState<any[]>([]);
  const [showingResult, setShowingResult] = useState<boolean>(false);
  
  // State for save modal
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Format currency in Indian format
  const formatIndianCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Load saved calculation
  const handleLoadSavedCalculation = (calculationData: any) => {
    setMonthlyInvestment(calculationData.monthlyInvestment || 0);
    setExpectedReturn(calculationData.expectedReturn || 0);
    setTimePeriod(calculationData.timePeriod || 0);
    setStepUpPercentage(calculationData.stepUpPercentage || 0);
    setMaturityAmount(calculationData.maturityAmount || 0);
    setTotalInvestment(calculationData.totalInvestment || 0);
    setTotalReturns(calculationData.totalReturns || 0);
    setYearlyData(calculationData.yearlyData || []);
    setShowingResult(true);
    
    // Scroll to top to show the loaded calculation
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Calculate SIP returns
  const calculateSIP = () => {
    const monthlyRate = expectedReturn / 100 / 12;
    const totalMonths = timePeriod * 12;
    let currentMonthlyInvestment = monthlyInvestment;
    let totalInvested = 0;
    let maturityValue = 0;
    
    const yearlyResults: Array<{
      year: number;
      yearEndValue: number;
      yearlyInvestment: number;
      cumulativeInvestment: number;
      returns: number;
    }> = [];

    for (let year = 1; year <= timePeriod; year++) {
      let yearlyInvestmentAmount = 0;
      let yearStartValue = maturityValue;
      
      for (let month = 1; month <= 12; month++) {
        // Add monthly investment
        maturityValue += currentMonthlyInvestment;
        totalInvested += currentMonthlyInvestment;
        yearlyInvestmentAmount += currentMonthlyInvestment;
        
        // Apply monthly return to the entire corpus
        maturityValue = maturityValue * (1 + monthlyRate);
      }
      
      yearlyResults.push({
        year,
        yearEndValue: Math.round(maturityValue),
        yearlyInvestment: yearlyInvestmentAmount,
        cumulativeInvestment: totalInvested,
        returns: Math.round(maturityValue - totalInvested)
      });
      
      // Apply step-up for next year
      if (stepUpPercentage > 0) {
        currentMonthlyInvestment = currentMonthlyInvestment * (1 + stepUpPercentage / 100);
      }
    }

    setMaturityAmount(Math.round(maturityValue));
    setTotalInvestment(totalInvested);
    setTotalReturns(Math.round(maturityValue - totalInvested));
    setYearlyData(yearlyResults);
    setShowingResult(true);
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    calculateSIP();
  };

  // Save calculation
  const handleSave = () => {
    if (!showingResult || !maturityAmount) {
      alert('Please calculate your SIP returns first before saving.');
      return;
    }

    // Check if user is authenticated
    if (!isAuthenticated || !user) {
      // Redirect to sign-in page
      router.push('/signin');
      return;
    }

    setShowSaveModal(true);
  };

  const handleSaveConfirm = async () => {
    if (!calculationName.trim()) {
      alert('Please enter a name for your calculation.');
      return;
    }

    if (!isAuthenticated || !user) {
      router.push('/signin');
      return;
    }

    setIsSaving(true);

    try {
      const token = localStorage.getItem('authToken');
      const calculationData = {
        date: new Date().toISOString(),
        monthlyInvestment,
        expectedReturn,
        timePeriod,
        stepUpPercentage,
        maturityAmount,
        totalInvestment,
        totalReturns,
        yearlyData
      };

      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          calculatorType: 'sip-calculator',
          calculationData,
          title: calculationName.trim() || `SIP Investment: ${formatIndianCurrency(maturityAmount)}`
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save calculation');
      }

      const result = await response.json();
      
      setShowSaveModal(false);
      setCalculationName('');
      alert('Calculation saved successfully!');
      
      // Refresh saved calculations
      if (savedCalculationsRef.current) {
        savedCalculationsRef.current.refresh();
      }
    } catch (error) {
      console.error('Error saving calculation:', error);
      alert('Failed to save calculation. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Print functionality
  const handlePrint = () => {
    window.print();
  };

  // Share functionality
  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'SIP Calculator Results',
        text: `Monthly Investment: ₹${monthlyInvestment.toLocaleString()}, Expected Return: ${expectedReturn}%, Time Period: ${timePeriod} years, Maturity Amount: ₹${maturityAmount.toLocaleString()}`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard!');
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    if (yearlyData.length === 0) return;
    
    const headers = ['Year', 'Year End Value', 'Yearly Investment', 'Cumulative Investment', 'Returns'];
    const csvContent = [
      headers.join(','),
      ...yearlyData.map(row => [
        row.year,
        row.yearEndValue,
        row.yearlyInvestment,
        row.cumulativeInvestment,
        row.returns
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sip-calculation.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const breadcrumbItems = getCalculatorBreadcrumbs('sip-calculator');

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>SIP Calculator - Calculate Systematic Investment Plan Returns | Free Online Tool</title>
        <meta name="description" content="Calculate your SIP returns with our free online SIP calculator. Plan your systematic investment plan with step-up options and detailed yearly breakdown." />
        <meta name="keywords" content="SIP calculator, systematic investment plan, mutual fund calculator, SIP returns, investment calculator" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href="https://mcalculator.com/calculator/sip-calculator" />
      </Head>

      <Header 
        calculators={calculators}
      />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb items={breadcrumbItems} />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator UI */}
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">SIP Calculator</h1>
              <p className="text-gray-600 mb-8">Calculate your Systematic Investment Plan returns and plan your financial goals.</p>

              {/* Calculator Card */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-8 relative">
                <div className="absolute top-4 right-4">
                  <button 
                    onClick={() => setShowSaveModal(true)}
                    className="text-gray-400 hover:text-blue-600 transition-colors"
                    aria-label="Save this calculation"
                  >
                    <FiBookmark className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6">
                  <div className="grid lg:grid-cols-2 gap-8">
                    {/* Input Section */}
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Investment Details</h2>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiDollarSign className="inline w-4 h-4 mr-1" />
                      Monthly Investment Amount (₹)
                    </label>
                    <input
                      type="number"
                      value={monthlyInvestment}
                      onChange={(e) => setMonthlyInvestment(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="500"
                      step="500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiPercent className="inline w-4 h-4 mr-1" />
                      Expected Annual Return (%)
                    </label>
                    <input
                      type="number"
                      value={expectedReturn}
                      onChange={(e) => setExpectedReturn(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="1"
                      max="30"
                      step="0.5"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiCalendar className="inline w-4 h-4 mr-1" />
                      Investment Period (Years)
                    </label>
                    <input
                      type="number"
                      value={timePeriod}
                      onChange={(e) => setTimePeriod(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="1"
                      max="50"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Annual Step-up (%) - Optional
                    </label>
                    <input
                      type="number"
                      value={stepUpPercentage}
                      onChange={(e) => setStepUpPercentage(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="0"
                      max="20"
                      step="1"
                    />
                    <p className="text-xs text-gray-500 mt-1">Increase investment amount annually by this percentage</p>
                  </div>

                  <button
                    onClick={calculateSIP}
                    className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 transition-colors font-medium"
                  >
                    Calculate SIP Returns
                  </button>
                </div>

                {/* Results Section */}
                <div className="space-y-6">
                  {showingResult && (
                    <>
                      <h2 className="text-xl font-semibold text-gray-900 mb-4">Calculation Results</h2>
                      
                      <div className="grid grid-cols-1 gap-4">
                        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                          <h3 className="text-sm font-medium text-green-800 mb-1">Maturity Amount</h3>
                          <p className="text-2xl font-bold text-green-900">₹{maturityAmount.toLocaleString()}</p>
                        </div>
                        
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                          <h3 className="text-sm font-medium text-blue-800 mb-1">Total Investment</h3>
                          <p className="text-xl font-bold text-blue-900">₹{totalInvestment.toLocaleString()}</p>
                        </div>
                        
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <h3 className="text-sm font-medium text-purple-800 mb-1">Total Returns</h3>
                          <p className="text-xl font-bold text-purple-900">₹{totalReturns.toLocaleString()}</p>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-200">
                        <button
                          onClick={handlePrint}
                          className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
                        >
                          <FiPrinter className="w-4 h-4" />
                          Print
                        </button>
                        <button
                          onClick={() => setShowSaveModal(true)}
                          className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
                        >
                          <FiSave className="w-4 h-4" />
                          Save
                        </button>
                        <button
                          onClick={exportToCSV}
                          className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
                        >
                          <FiDownload className="w-4 h-4" />
                          Export CSV
                        </button>
                        <button
                          onClick={handleShare}
                          className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
                        >
                          <FiShare2 className="w-4 h-4" />
                          Share
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
              </div>

              {/* Yearly Breakdown Table */}
              {showingResult && yearlyData.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Year-wise Breakdown</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year End Value</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Yearly Investment</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cumulative Investment</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Returns</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {yearlyData.map((row) => (
                          <tr key={row.year}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{row.year}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{row.yearEndValue.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{row.yearlyInvestment.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{row.cumulativeInvestment.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">₹{row.returns.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>

              {/* Information Section */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-8">
                <div className="p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">About SIP Calculator</h2>
                  <div className="prose max-w-none text-gray-600">
                    <p className="mb-4">
                      A Systematic Investment Plan (SIP) calculator helps you estimate the returns on your regular mutual fund investments. 
                      SIP is a disciplined approach to investing where you invest a fixed amount at regular intervals.
                    </p>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Key Benefits of SIP:</h3>
                    <ul className="list-disc pl-6 mb-4">
                      <li>Rupee Cost Averaging - reduces impact of market volatility</li>
                      <li>Power of Compounding - your returns generate further returns</li>
                      <li>Disciplined Investing - builds a regular investment habit</li>
                      <li>Flexibility - start with as low as ₹500 per month</li>
                      <li>Step-up Option - increase investment amount annually</li>
                    </ul>
                    <p>
                      This calculator assumes monthly investments and compounds returns monthly. 
                      The step-up feature allows you to increase your investment amount annually by a fixed percentage.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar - 1/3 width on large screens */}
            <div className="lg:w-1/3">
            <div className="lg:sticky lg:top-24 space-y-6">
              {/* Related Calculators */}
              <div className="bg-white rounded-lg shadow-md border border-neutral-200">
                <div className="p-4 border-b border-neutral-200">
                  <h3 className="text-lg font-semibold">Related Calculators</h3>
                </div>
                <div className="p-4">
                  <RelatedCalculators 
                    calculators={relatedCalculators} 
                    currentCalculatorId="sip-calculator" 
                  />
                </div>
              </div>

            {/* Save Calculation */}
            <div className="bg-white rounded-lg shadow-md border border-neutral-200">
              <div className="p-4 border-b border-neutral-200">
                <h3 className="text-lg font-semibold">Save Calculation</h3>
              </div>
              <div className="p-4">
                <p className="text-sm text-neutral-600 mb-3">
                  Save your SIP calculation to track your investment progress over time.
                </p>
                <button 
                  onClick={handleSave}
                  disabled={!showingResult}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                    showingResult 
                      ? 'bg-primary text-white hover:bg-primary-dark' 
                      : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
                  }`}
                >
                  <FiBookmark className="w-4 h-4" />
                  Save Calculation
                </button>
                <div className="pt-2 border-t border-neutral-200 mt-3">
                  <div className="text-neutral-600 text-sm">
                    <strong>Tip:</strong> Your calculations are saved securely and can be accessed anytime.
                  </div>
                </div>
              </div>
            </div>

            {/* Saved Calculations */}
            <SavedCalculations 
              ref={savedCalculationsRef}
              calculatorType="sip-calculator"
              className="bg-white rounded-lg shadow-md border border-neutral-200"
              onLoad={handleLoadSavedCalculation}
            />

            {/* About SIP */}
            <div className="bg-white rounded-lg shadow-md border border-neutral-200">
              <div className="p-4 border-b border-neutral-200">
                <h3 className="text-lg font-semibold">About SIP</h3>
              </div>
              <div className="p-4">
                <p className="text-sm text-neutral-600 mb-3">
                  Systematic Investment Plan (SIP) is a disciplined approach to investing where you invest a fixed amount at regular intervals in mutual funds. 
                  It helps in rupee cost averaging and harnesses the power of compounding.
                </p>
                <div className="pt-2 border-t border-neutral-200">
                  <div className="text-neutral-600 text-sm">
                    <strong>Formula:</strong> FV = PMT × [((1 + r)^n - 1) / r] × (1 + r) where FV is future value, PMT is monthly payment, r is monthly rate, and n is number of payments.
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
      </main>

      {/* Save Modal */}
      {showSaveModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold mb-4">Save Calculation</h3>
              <input
                type="text"
                value={calculationName}
                onChange={(e) => setCalculationName(e.target.value)}
                placeholder="Enter calculation name"
                className="w-full p-3 border border-gray-300 rounded-lg mb-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <div className="flex gap-3">
                <button
                  onClick={() => setShowSaveModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveConfirm}
                  disabled={isSaving}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isSaving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        )}

        <Footer 
          categories={categories}
          popularCalculators={popularCalculators}
        />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  const categories = getCategoriesWithCounts(calculators);
  const popularCalculators = getPopularCalculators(calculators);
  const relatedCalculators = calculators.filter(calc => 
    calc.category === 'financial' && calc.slug !== 'sip-calculator'
  ).slice(0, 6);

  return {
    props: {
      calculators,
      relatedCalculators,
      categories,
      popularCalculators,
    },
  };
};

export default SIPCalculator;
