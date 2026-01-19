import React, { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { useRouter } from 'next/router';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiTarget, FiDollarSign, FiPercent, FiCalendar, FiDownload } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import CompoundChart from '../../components/CompoundChart';
import SavedCalculations, { SavedCalculationsRef } from '../../components/SavedCalculations';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';
import { useAuth } from '../../contexts/AuthContext';

interface CompoundCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const CompoundCalculator: React.FC<CompoundCalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  
  // State for calculator inputs
  const [principal, setPrincipal] = useState<number>(1000);
  const [rate, setRate] = useState<number>(5);
  const [time, setTime] = useState<number>(5);
  const [compoundFrequency, setCompoundFrequency] = useState<string>('annually');
  const [additionalContribution, setAdditionalContribution] = useState<number>(0);
  const [contributionFrequency, setContributionFrequency] = useState<string>('monthly');
  
  // State for calculation results
  const [finalAmount, setFinalAmount] = useState<number>(0);
  const [totalInterest, setTotalInterest] = useState<number>(0);
  const [totalContributions, setTotalContributions] = useState<number>(0);
  const [yearlyData, setYearlyData] = useState<any[]>([]);
  const [showingResult, setShowingResult] = useState<boolean>(false);
  
  // State for save modal
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  
  // Ref for saved calculations
  const savedCalculationsRef = useRef<SavedCalculationsRef>(null);

  // Helper function to format currency in Indian format
  const formatIndianCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Helper function to get compound frequency number
  const getCompoundFrequencyNumber = (frequency: string): number => {
    switch (frequency) {
      case 'annually': return 1;
      case 'semi-annually': return 2;
      case 'quarterly': return 4;
      case 'monthly': return 12;
      case 'daily': return 365;
      default: return 1;
    }
  };

  // Helper function to get contribution frequency number
  const getContributionFrequencyNumber = (frequency: string): number => {
    switch (frequency) {
      case 'annually': return 1;
      case 'semi-annually': return 2;
      case 'quarterly': return 4;
      case 'monthly': return 12;
      default: return 12;
    }
  };

  // Calculate compound interest
  const calculateCompoundInterest = () => {
    const P = principal;
    const r = rate / 100;
    const t = time;
    const n = getCompoundFrequencyNumber(compoundFrequency);
    const PMT = additionalContribution;
    const contributionPeriods = getContributionFrequencyNumber(contributionFrequency);
    
    // Calculate compound interest with additional contributions
    let yearlyResults: Array<{
      year: number;
      amount: number;
      contributions: number;
      interest: number;
    }> = [];
    
    let currentAmount = P; // Start with principal
    let totalContributionsSoFar = 0; // Track total contributions made so far
    
    for (let year = 1; year <= t; year++) {
      const startingBalance = currentAmount;
      let yearlyContributions = 0;
      let yearlyInterest = 0;
      
      // Calculate for each compounding period in the year
      for (let period = 1; period <= n; period++) {
        // Calculate interest for this period
        const periodInterest = currentAmount * (r / n);
        currentAmount += periodInterest;
        yearlyInterest += periodInterest;
        
        // Add contributions for this period based on contribution frequency
        if (contributionFrequency !== 'none' && PMT > 0) {
          const contributionsPerCompoundingPeriod = contributionPeriods / n;
          const contributionsThisPeriod = contributionsPerCompoundingPeriod;
          
          // Add the contributions for this period
          const periodContributions = PMT * contributionsThisPeriod;
          currentAmount += periodContributions;
          yearlyContributions += periodContributions;
          totalContributionsSoFar += periodContributions;
        }
      }
      
      // For year 1, include the principal as part of contributions for display
      const displayContributions = year === 1 ? P + yearlyContributions : yearlyContributions;
      
      yearlyResults.push({
        year,
        amount: currentAmount,
        contributions: displayContributions,
        interest: yearlyInterest
      });
    }
    
    setYearlyData(yearlyResults);
    setFinalAmount(currentAmount);
    setTotalContributions(P + totalContributionsSoFar);
    setTotalInterest(currentAmount - P - totalContributionsSoFar);
    setShowingResult(true);
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    calculateCompoundInterest();
  };

  // Handle print, save, and share actions

  // Save calculation
  const handleSave = () => {
    if (!showingResult || !finalAmount) {
      alert('Please calculate your compound interest first before saving.');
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
        principal,
        rate,
        time,
        compoundFrequency,
        additionalContribution,
        contributionFrequency,
        finalAmount,
        totalInterest,
        totalContributions,
        yearlyData
      };

      const response = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          calculatorType: 'compound-interest-calculator',
          calculationData,
          title: calculationName.trim() || `Compound Interest: ${formatIndianCurrency(finalAmount)}`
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



  // Export as CSV
  const handleExportCSV = () => {
    if (!showingResult || !finalAmount) {
      alert("Please calculate your compound interest first before exporting.");
      return;
    }

    const csvData = [
      ['Compound Interest Calculation Results'],
      [''],
      ['Input Parameters'],
      ['Principal Amount', `$${principal.toLocaleString()}`],
      ['Annual Interest Rate', `${rate}%`],
      ['Time Period', `${time} years`],
      ['Compound Frequency', compoundFrequency],
      ['Additional Contribution', `$${additionalContribution.toLocaleString()}`],
      ['Contribution Frequency', contributionFrequency],
      [''],
      ['Results'],
      ['Final Amount', `$${finalAmount.toLocaleString()}`],
      ['Total Interest Earned', `$${totalInterest.toLocaleString()}`],
      ['Total Contributions', `$${totalContributions.toLocaleString()}`],
      [''],
      ['Year-by-Year Breakdown'],
      ['Year', 'Principal', 'Interest', 'Total Amount']
    ];

    // Add yearly data
    yearlyData.forEach(data => {
      csvData.push([
        data.year.toString(),
        `$${data.principal.toLocaleString()}`,
        `$${data.interest.toLocaleString()}`,
        `$${data.amount.toLocaleString()}`
      ]);
    });

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `compound-interest-calculation-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Export as PDF (using browser print)
  const handleExportPDF = () => {
    if (!showingResult || !finalAmount) {
      alert("Please calculate your compound interest first before exporting.");
      return;
    }
    
    window.print();
  };

  // Print results
  const handlePrint = () => {
    if (!showingResult || !finalAmount) {
      alert("Please calculate your compound interest first before printing.");
      return;
    }
    window.print();
  };

  // Share results
  const handleShare = () => {
    if (!showingResult || !finalAmount) {
      alert("Please calculate your compound interest first before sharing.");
      return;
    }

    const shareText = `Compound Interest Calculation: $${principal.toLocaleString()} at ${rate}% for ${time} years = $${finalAmount.toLocaleString()} (Interest: $${totalInterest.toLocaleString()})`;
    const shareUrl = `${window.location.origin}/calculator/compound-interest-calculator`;

    if (navigator.share) {
      navigator.share({
        title: 'Compound Interest Calculation',
        text: shareText,
        url: shareUrl
      });
    } else {
      navigator.clipboard.writeText(`${shareText}\n\nCalculate your own: ${shareUrl}`);
      alert('Results copied to clipboard!');
    }
  };



  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Compound Interest Calculator | Financial Tools</title>
        <meta name="description" content="Calculate compound interest with our easy-to-use calculator. See how your investments grow over time with different compounding frequencies." />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header calculators={calculators} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('compound-interest-calculator')} />
          
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-neutral-900 mb-4">Compound Interest Calculator</h1>
            <p className="text-lg text-neutral-600">
              Calculate how your investments grow over time with compound interest and regular contributions.
            </p>
          </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Main content - 2/3 width on large screens */}
          <div className="lg:w-2/3">
            {/* Calculator Form */}
            <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 mb-8 relative">
              <div className="absolute top-4 right-4">
                <button 
                  onClick={handleSave}
                  className="text-neutral-400 hover:text-primary transition-colors"
                  aria-label="Save this calculation"
                >
                  <FiBookmark className="w-5 h-5" />
                </button>
              </div>
              
              <h2 className="text-xl font-semibold mb-6 text-neutral-800 flex items-center">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                  <FiDollarSign className="w-4 h-4 text-blue-600" />
                </div>
                Calculate Compound Interest
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="principal" className="block text-sm font-medium text-neutral-700">
                      <span className="flex items-center">
                        <span className="text-lg mr-1">₹</span>
                        Initial Investment
                        <span className="ml-1 text-xs text-neutral-500">(Principal Amount)</span>
                      </span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-500 text-lg">₹</span>
                      <input
                        type="number"
                        id="principal"
                        value={principal}
                        onChange={(e) => setPrincipal(Number(e.target.value))}
                        min="1"
                        step="any"
                        required
                        placeholder="10,000"
                        className="w-full pl-8 pr-3 py-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      />
                    </div>
                    <p className="text-xs text-neutral-500">Enter your starting investment amount</p>
                  </div>
                  
                  <div className="space-y-2">
                    <label htmlFor="rate" className="block text-sm font-medium text-neutral-700">
                      <span className="flex items-center">
                        <FiPercent className="mr-1" />
                        Annual Interest Rate
                        <span className="ml-1 text-xs text-neutral-500">(% per year)</span>
                      </span>
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        id="rate"
                        value={rate}
                        onChange={(e) => setRate(Number(e.target.value))}
                        min="0.01"
                        step="0.01"
                        required
                        placeholder="8.5"
                        className="w-full px-3 py-3 pr-8 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      />
                      <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-neutral-500">%</span>
                    </div>
                    <p className="text-xs text-neutral-500">Expected annual return rate</p>
                  </div>
                  
                  <div className="space-y-2">
                    <label htmlFor="time" className="block text-sm font-medium text-neutral-700">
                      <span className="flex items-center">
                        <FiCalendar className="mr-1" />
                        Investment Period
                        <span className="ml-1 text-xs text-neutral-500">(in years)</span>
                      </span>
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        id="time"
                        value={time}
                        onChange={(e) => setTime(Number(e.target.value))}
                        min="1"
                        max="50"
                        required
                        placeholder="10"
                        className="w-full px-3 py-3 pr-16 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      />
                      <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-neutral-500 text-sm">years</span>
                    </div>
                    <p className="text-xs text-neutral-500">How long will you invest?</p>
                  </div>
                  
                  <div className="space-y-2">
                    <label htmlFor="compoundFrequency" className="block text-sm font-medium text-neutral-700">
                      <span className="flex items-center">
                        <FiTarget className="mr-1" />
                        Compounding Frequency
                        <span className="ml-1 text-xs text-neutral-500">(how often)</span>
                      </span>
                    </label>
                    <select
                      id="compoundFrequency"
                      value={compoundFrequency}
                      onChange={(e) => setCompoundFrequency(e.target.value)}
                      className="w-full px-3 py-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white"
                    >
                      <option value="annually">Annually (1x per year)</option>
                      <option value="semi-annually">Semi-Annually (2x per year)</option>
                      <option value="quarterly">Quarterly (4x per year)</option>
                      <option value="monthly">Monthly (12x per year)</option>
                      <option value="daily">Daily (365x per year)</option>
                    </select>
                    <p className="text-xs text-neutral-500">How often interest is calculated</p>
                  </div>
                  
                  <div className="space-y-2">
                    <label htmlFor="additionalContribution" className="block text-sm font-medium text-neutral-700">
                      <span className="flex items-center">
                        <span className="text-lg mr-1">₹</span>
                        Regular Contribution
                        <span className="ml-1 text-xs text-neutral-500">(optional)</span>
                      </span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-500 text-lg">₹</span>
                      <input
                        type="number"
                        id="additionalContribution"
                        value={additionalContribution}
                        onChange={(e) => setAdditionalContribution(Number(e.target.value))}
                        min="0"
                        step="any"
                        placeholder="1,000"
                        className="w-full pl-8 pr-3 py-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      />
                    </div>
                    <p className="text-xs text-neutral-500">Monthly/yearly additional investment</p>
                  </div>
                  
                  <div className="space-y-2">
                    <label htmlFor="contributionFrequency" className="block text-sm font-medium text-neutral-700">
                      <span className="flex items-center">
                        <FiCalendar className="mr-1" />
                        Contribution Frequency
                        <span className="ml-1 text-xs text-neutral-500">(how often)</span>
                      </span>
                    </label>
                    <select
                      id="contributionFrequency"
                      value={contributionFrequency}
                      onChange={(e) => setContributionFrequency(e.target.value)}
                      className="w-full px-3 py-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white"
                    >
                      <option value="monthly">Monthly (12x per year)</option>
                      <option value="quarterly">Quarterly (4x per year)</option>
                      <option value="semi-annually">Semi-Annually (2x per year)</option>
                      <option value="annually">Annually (1x per year)</option>
                      <option value="none">None</option>
                    </select>
                    <p className="text-xs text-neutral-500">How often you add money</p>
                  </div>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 px-6 rounded-lg hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 font-medium flex items-center justify-center"
                  >
                    <FiTarget className="mr-2" />
                    Calculate Returns
                  </button>
                  
                  {isAuthenticated && (
                    <button
                      type="button"
                      onClick={() => setShowSaveModal(true)}
                      className="flex-1 sm:flex-none bg-gradient-to-r from-green-600 to-green-700 text-white py-3 px-6 rounded-lg hover:from-green-700 hover:to-green-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all duration-200 font-medium flex items-center justify-center"
                    >
                      <FiSave className="mr-2" />
                      Save Calculation
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Results Section */}
            {showingResult && (
              <div className="bg-white rounded-lg shadow-lg p-6 mb-8 border border-gray-100">
                <h2 className="text-2xl font-semibold mb-6 flex items-center text-gray-800">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center mr-3">
                    <FiTarget className="w-4 h-4 text-green-600" />
                  </div>
                  Your Investment Results
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-medium text-blue-700">Final Portfolio Value</h3>
                      <div className="w-6 h-6 bg-blue-200 rounded-full flex items-center justify-center">
                        <FiDollarSign className="w-3 h-3 text-blue-600" />
                      </div>
                    </div>
                    <p className="text-3xl font-bold text-blue-600 mb-1">{formatIndianCurrency(finalAmount)}</p>
                    <p className="text-xs text-blue-600">Total value after {time} years</p>
                  </div>
                  
                  <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl border border-green-200">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-medium text-green-700">Your Contributions</h3>
                      <div className="w-6 h-6 bg-green-200 rounded-full flex items-center justify-center">
                        <FiTarget className="w-3 h-3 text-green-600" />
                      </div>
                    </div>
                    <p className="text-3xl font-bold text-green-600 mb-1">{formatIndianCurrency(totalContributions)}</p>
                    <p className="text-xs text-green-600">Money you invested</p>
                  </div>
                  
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-medium text-purple-700">Interest Earned</h3>
                      <div className="w-6 h-6 bg-purple-200 rounded-full flex items-center justify-center">
                        <FiPercent className="w-3 h-3 text-purple-600" />
                      </div>
                    </div>
                    <p className="text-3xl font-bold text-purple-600 mb-1">{formatIndianCurrency(totalInterest)}</p>
                    <p className="text-xs text-purple-600">Profit from compound growth</p>
                  </div>
                </div>
                
                {/* Quick Stats */}
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div>
                      <p className="text-sm text-gray-600">Growth Multiple</p>
                      <p className="text-lg font-semibold text-gray-800">{(finalAmount / principal).toFixed(2)}x</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Annual Return</p>
                      <p className="text-lg font-semibold text-gray-800">{rate}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Investment Period</p>
                      <p className="text-lg font-semibold text-gray-800">{time} years</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Compounding</p>
                      <p className="text-lg font-semibold text-gray-800 capitalize">{compoundFrequency.replace('-', ' ')}</p>
                    </div>
                  </div>
                </div>
                
                {/* Chart */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium mb-2">Growth Visualization</h3>
                  <div className="h-80">
                    <CompoundChart 
                      yearlyData={yearlyData}
                      principal={principal}
                      totalContributions={totalContributions - principal}
                      totalInterest={totalInterest}
                    />
                  </div>
                </div>
                
                {/* Yearly Breakdown */}
                <div>
                  <h3 className="text-lg font-medium mb-2">Yearly Breakdown</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Balance</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contributions</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Interest</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {yearlyData.map((data, index) => (
                          <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{data.year}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatIndianCurrency(data.amount)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatIndianCurrency(data.contributions)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatIndianCurrency(data.interest)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Export Options */}
                <div className="flex flex-wrap gap-3 mt-6 pt-4 border-t border-gray-200">
                  <button
                    onClick={handleExportCSV}
                    className="flex items-center px-4 py-2 text-sm text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Export as CSV"
                  >
                    <FiDownload className="mr-2" /> Export CSV
                  </button>
                  <button
                    onClick={handleExportPDF}
                    className="flex items-center px-4 py-2 text-sm text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Export as PDF"
                  >
                    <FiPrinter className="mr-2" /> Export PDF
                  </button>
                  <button
                    onClick={handlePrint}
                    className="flex items-center px-4 py-2 text-sm text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Print results"
                  >
                    <FiPrinter className="mr-2" /> Print
                  </button>
                  <button
                    onClick={handleShare}
                    className="flex items-center px-4 py-2 text-sm text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Share results"
                  >
                    <FiShare2 className="mr-2" /> Share
                  </button>
                </div>
              </div>
            )}

            {/* Educational Content */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
              <h2 className="text-xl font-semibold mb-4">Understanding Compound Interest</h2>
              
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-medium mb-2">What is Compound Interest?</h3>
                  <p className="text-gray-600">
                    Compound interest is the interest on a loan or deposit calculated based on both the initial principal and the accumulated interest from previous periods. It&apos;s often described as &quot;interest on interest&quot; and is the reason why saving and investing early is so powerful.
                  </p>
                </div>
                
                <div>
                  <h3 className="text-lg font-medium mb-2">The Compound Interest Formula</h3>
                  <p className="text-gray-600 mb-2">
                    The basic compound interest formula is:
                  </p>
                  <div className="bg-gray-100 p-3 rounded-md">
                    <p className="font-mono">A = P(1 + r/n)^(nt)</p>
                  </div>
                  <p className="text-neutral-600 mt-2">
                    Where:
                  </p>
                  <ul className="list-disc list-inside text-neutral-600 ml-4">
                    <li>A = Final amount</li>
                    <li>P = Principal (initial investment)</li>
                    <li>r = Annual interest rate (decimal)</li>
                    <li>n = Number of times interest is compounded per year</li>
                    <li>t = Time in years</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="text-lg font-medium mb-2">The Power of Compound Interest</h3>
                  <p className="text-neutral-600">
                    Compound interest has a snowball effect. As your investment generates earnings, those earnings generate more earnings. Over time, this can lead to significant growth of your initial investment, especially with higher interest rates and longer time periods.
                  </p>
                </div>
                
                <div>
                  <h3 className="text-lg font-medium mb-2">Compounding Frequency</h3>
                  <p className="text-neutral-600">
                    The more frequently interest is compounded, the more your money will grow. Common compounding frequencies include annually, semi-annually, quarterly, monthly, and daily. The difference between these frequencies becomes more significant with higher interest rates and longer time periods.
                  </p>
                </div>
                
                <div>
                  <h3 className="text-lg font-medium mb-2">The Rule of 72</h3>
                  <p className="text-neutral-600">
                    The Rule of 72 is a simple way to determine how long an investment will take to double given a fixed annual rate of interest. Divide 72 by the annual rate of return to get the approximate number of years it will take for the investment to double.
                  </p>
                  <p className="text-neutral-600 mt-2">
                    For example, if you have an investment that earns 8% per year, it will take approximately 72 ÷ 8 = 9 years to double your money.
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
                    currentCalculatorId="compound-interest-calculator" 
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
                  Save your compound interest calculation to track your investment progress over time.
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
                    <strong>Tip:</strong> Your calculations are saved locally on your device for privacy and quick access.
                  </div>
                </div>
              </div>
            </div>

            {/* Saved Calculations */}
            <SavedCalculations 
              ref={savedCalculationsRef}
              calculatorType="compound-interest-calculator"
              className="bg-white rounded-lg shadow-md border border-neutral-200"
            />

            {/* About Compound Interest */}
            <div className="bg-white rounded-lg shadow-md border border-neutral-200">
              <div className="p-4 border-b border-neutral-200">
                <h3 className="text-lg font-semibold">About Compound Interest</h3>
              </div>
              <div className="p-4">
                <p className="text-sm text-neutral-600 mb-3">
                  Compound interest is the addition of interest to the principal sum of a loan or deposit, or in other words, interest on interest. 
                  It is the result of reinvesting interest, rather than paying it out, so that interest in the next period is then earned on the principal sum plus previously accumulated interest.
                </p>
                <div className="pt-2 border-t border-neutral-200">
                  <div className="text-neutral-600 text-sm">
                    <strong>Formula:</strong> A = P(1 + r/n)^(nt) where A is final amount, P is principal, r is annual rate, n is compound frequency, and t is time in years.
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
              className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent mb-4"
            />
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowSaveModal(false)}
                className="px-4 py-2 text-neutral-600 hover:text-neutral-800"
              >
                Cancel
              </button>
              <button
                 onClick={handleSaveConfirm}
                 disabled={isSaving}
                 className={`px-4 py-2 text-white rounded-md ${
                   isSaving 
                     ? 'bg-gray-400 cursor-not-allowed' 
                     : 'bg-primary hover:bg-primary-dark'
                 }`}
               >
                 {isSaving ? 'Saving...' : 'Save'}
               </button>
            </div>
          </div>
        </div>
      )}

      <Footer 
        categories={categories} 
        popularCalculators={popularCalculators.map(calc => ({ 
          title: calc.title, 
          slug: calc.slug 
        }))}
      />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  // Get all calculators
  const calculators = calculatorsData as Calculator[];
  
  // Get related calculators (financial calculators)
  const relatedCalculators = calculators.filter(
    calc => calc.category === 'financial' && calc.slug !== 'compound-calculator'
  ).slice(0, 5);
  
  // Get categories with counts
  const categories = getCategoriesWithCounts(calculators);
  
  // Get popular calculators
  const popularCalculators = getPopularCalculators(calculators, 5);
  
  return {
    props: {
      calculators,
      relatedCalculators,
      categories,
      popularCalculators,
    },
  };
};

export default CompoundCalculator;
