import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiTrendingUp, FiDollarSign, FiPercent, FiCalendar, FiDownload, FiUser } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface NPSCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const NPSCalculator: React.FC<NPSCalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  // State for calculator inputs
  const [currentAge, setCurrentAge] = useState<number>(30);
  const [retirementAge, setRetirementAge] = useState<number>(60);
  const [monthlyContribution, setMonthlyContribution] = useState<number>(5000);
  const [currentCorpus, setCurrentCorpus] = useState<number>(0);
  const [expectedReturn, setExpectedReturn] = useState<number>(10);
  const [inflationRate, setInflationRate] = useState<number>(6);
  const [annuityRate, setAnnuityRate] = useState<number>(6);
  const [calculationType, setCalculationType] = useState<string>('nps');
  
  // State for calculation results
  const [maturityCorpus, setMaturityCorpus] = useState<number>(0);
  const [totalContribution, setTotalContribution] = useState<number>(0);
  const [totalReturns, setTotalReturns] = useState<number>(0);
  const [annuityAmount, setAnnuityAmount] = useState<number>(0);
  const [lumpSumAmount, setLumpSumAmount] = useState<number>(0);
  const [monthlyPension, setMonthlyPension] = useState<number>(0);
  const [yearlyData, setYearlyData] = useState<any[]>([]);
  const [showingResult, setShowingResult] = useState<boolean>(false);
  
  // State for save modal
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');

  // Calculate NPS/Pension
  const calculateNPS = () => {
    if (currentAge >= retirementAge || monthlyContribution <= 0 || expectedReturn <= 0) {
      alert('Please enter valid values');
      return;
    }

    const yearsToRetirement = retirementAge - currentAge;
    const totalMonths = yearsToRetirement * 12;
    const monthlyReturn = expectedReturn / 100 / 12;

    // Calculate future value of monthly contributions (SIP)
    const sipFutureValue = monthlyContribution * 
      (Math.pow(1 + monthlyReturn, totalMonths) - 1) / monthlyReturn;

    // Calculate future value of current corpus (lump sum)
    const lumpSumFutureValue = currentCorpus * Math.pow(1 + expectedReturn / 100, yearsToRetirement);

    const totalMaturityCorpus = sipFutureValue + lumpSumFutureValue;
    const totalContrib = monthlyContribution * totalMonths + currentCorpus;
    const totalRet = totalMaturityCorpus - totalContrib;

    // NPS specific calculations
    let annuityCorpus = 0;
    let lumpSum = 0;
    let monthlyPens = 0;

    if (calculationType === 'nps') {
      // NPS rules: 60% can be withdrawn as lump sum, 40% must be used for annuity
      lumpSum = totalMaturityCorpus * 0.6;
      annuityCorpus = totalMaturityCorpus * 0.4;
      
      // Calculate monthly pension from annuity
      monthlyPens = (annuityCorpus * annuityRate / 100) / 12;
    } else {
      // General retirement planning: assume 80% annuity, 20% lump sum
      lumpSum = totalMaturityCorpus * 0.2;
      annuityCorpus = totalMaturityCorpus * 0.8;
      monthlyPens = (annuityCorpus * annuityRate / 100) / 12;
    }

    setMaturityCorpus(Math.round(totalMaturityCorpus));
    setTotalContribution(Math.round(totalContrib));
    setTotalReturns(Math.round(totalRet));
    setAnnuityAmount(Math.round(annuityCorpus));
    setLumpSumAmount(Math.round(lumpSum));
    setMonthlyPension(Math.round(monthlyPens));

    // Generate year-wise breakdown
    const yearlyResults: Array<{
      year: number;
      age: number;
      yearlyContribution: number;
      corpus: number;
      totalContribution: number;
      returns: number;
    }> = [];

    let runningCorpus = currentCorpus;
    let runningContribution = currentCorpus;

    for (let year = 1; year <= yearsToRetirement; year++) {
      const yearlyContrib = monthlyContribution * 12;
      runningContribution += yearlyContrib;
      
      // Add yearly contribution and apply returns
      runningCorpus += yearlyContrib;
      const yearlyReturns = runningCorpus * expectedReturn / 100;
      runningCorpus += yearlyReturns;
      
      yearlyResults.push({
        year,
        age: currentAge + year,
        yearlyContribution: yearlyContrib,
        corpus: Math.round(runningCorpus),
        totalContribution: Math.round(runningContribution),
        returns: Math.round(yearlyReturns)
      });
    }

    setYearlyData(yearlyResults);
    setShowingResult(true);
  };

  // Calculate required monthly contribution for target corpus
  const calculateRequiredContribution = (targetCorpus: number): number => {
    const yearsToRetirement = retirementAge - currentAge;
    const totalMonths = yearsToRetirement * 12;
    const monthlyReturn = expectedReturn / 100 / 12;
    
    // Future value of current corpus
    const currentCorpusFV = currentCorpus * Math.pow(1 + expectedReturn / 100, yearsToRetirement);
    
    // Required SIP amount
    const requiredSipFV = targetCorpus - currentCorpusFV;
    
    if (requiredSipFV <= 0) return 0;
    
    const requiredSip = requiredSipFV * monthlyReturn / 
      (Math.pow(1 + monthlyReturn, totalMonths) - 1);
    
    return Math.round(requiredSip);
  };

  // Save calculation
  const saveCalculation = () => {
    if (!calculationName.trim()) return;
    
    const calculation = {
      id: Date.now().toString(),
      name: calculationName,
      currentAge,
      retirementAge,
      monthlyContribution,
      currentCorpus,
      expectedReturn,
      inflationRate,
      annuityRate,
      calculationType,
      maturityCorpus,
      totalContribution,
      totalReturns,
      annuityAmount,
      lumpSumAmount,
      monthlyPension,
      createdAt: new Date().toISOString()
    };

    const existingCalculations = JSON.parse(localStorage.getItem('npsCalculations') || '[]');
    existingCalculations.push(calculation);
    localStorage.setItem('npsCalculations', JSON.stringify(existingCalculations));
    
    setShowSaveModal(false);
    setCalculationName('');
    alert('Calculation saved successfully!');
  };

  // Print functionality
  const handlePrint = () => {
    window.print();
  };

  // Share functionality
  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'NPS Calculator Results',
        text: `Monthly Contribution: ₹${monthlyContribution.toLocaleString()}, Maturity Corpus: ₹${maturityCorpus.toLocaleString()}, Monthly Pension: ₹${monthlyPension.toLocaleString()}`,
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
    
    const headers = ['Year', 'Age', 'Yearly Contribution', 'Total Contribution', 'Returns', 'Corpus'];
    const csvContent = [
      headers.join(','),
      ...yearlyData.map(row => [
        row.year,
        row.age,
        row.yearlyContribution,
        row.totalContribution,
        row.returns,
        row.corpus
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nps-calculation.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const breadcrumbItems = getCalculatorBreadcrumbs('nps-calculator');

  return (
    <>
      <Head>
        <title>NPS Calculator - National Pension System & Retirement Planning | Free Online Tool</title>
        <meta name="description" content="Calculate NPS returns, pension amount, and retirement corpus. Plan your retirement with National Pension System calculator." />
        <meta name="keywords" content="NPS calculator, national pension system, retirement planning, pension calculator, retirement corpus" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href="https://mcalculator.com/calculator/nps-calculator" />
      </Head>

      <Header 
        calculators={calculators}
      />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Breadcrumb items={breadcrumbItems} />
          
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">NPS Calculator</h1>
            <p className="text-lg text-gray-600">
              Calculate your National Pension System returns, retirement corpus, and monthly pension amount for effective retirement planning.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Calculate NPS Returns</h2>
                
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Calculation Type
                      </label>
                      <select
                        value={calculationType}
                        onChange={(e) => setCalculationType(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="nps">NPS (National Pension System)</option>
                        <option value="general">General Retirement Planning</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiUser className="inline w-4 h-4 mr-1" />
                        Current Age
                      </label>
                      <input
                        type="number"
                        value={currentAge}
                        onChange={(e) => setCurrentAge(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="18"
                        max="65"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiCalendar className="inline w-4 h-4 mr-1" />
                        Retirement Age
                      </label>
                      <input
                        type="number"
                        value={retirementAge}
                        onChange={(e) => setRetirementAge(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="50"
                        max="75"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiDollarSign className="inline w-4 h-4 mr-1" />
                        Monthly Contribution (₹)
                      </label>
                      <input
                        type="number"
                        value={monthlyContribution}
                        onChange={(e) => setMonthlyContribution(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="500"
                        step="500"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {calculationType === 'nps' ? 'Minimum ₹500, Maximum ₹2,00,000 per year' : 'Recommended: 10-15% of income'}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiDollarSign className="inline w-4 h-4 mr-1" />
                        Current Retirement Corpus (₹)
                      </label>
                      <input
                        type="number"
                        value={currentCorpus}
                        onChange={(e) => setCurrentCorpus(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="0"
                        step="10000"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Existing retirement savings (if any)
                      </p>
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
                        min="6"
                        max="15"
                        step="0.5"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {calculationType === 'nps' ? 'NPS historical returns: 8-12%' : 'Conservative: 8-10%, Aggressive: 10-12%'}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiPercent className="inline w-4 h-4 mr-1" />
                        Annuity Rate (%)
                      </label>
                      <input
                        type="number"
                        value={annuityRate}
                        onChange={(e) => setAnnuityRate(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="4"
                        max="10"
                        step="0.5"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Rate for converting corpus to monthly pension
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiTrendingUp className="inline w-4 h-4 mr-1" />
                        Inflation Rate (%)
                      </label>
                      <input
                        type="number"
                        value={inflationRate}
                        onChange={(e) => setInflationRate(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="3"
                        max="10"
                        step="0.5"
                    />
                  </div>

                  <button
                    onClick={calculateNPS}
                    className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 transition-colors font-medium"
                  >
                    Calculate NPS
                  </button>
                </div>

                {/* Results Section */}
                {showingResult && (
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">NPS Results</h2>
                      
                      <div className="grid grid-cols-1 gap-4">
                        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                          <h3 className="text-sm font-medium text-green-800 mb-1">Maturity Corpus</h3>
                          <p className="text-2xl font-bold text-green-900">₹{maturityCorpus.toLocaleString()}</p>
                          <p className="text-xs text-green-700 mt-1">At age {retirementAge}</p>
                        </div>
                        
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                          <h3 className="text-sm font-medium text-blue-800 mb-1">Monthly Pension</h3>
                          <p className="text-xl font-bold text-blue-900">₹{monthlyPension.toLocaleString()}</p>
                          <p className="text-xs text-blue-700 mt-1">From annuity corpus</p>
                        </div>
                        
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <h3 className="text-sm font-medium text-purple-800 mb-1">Lump Sum Withdrawal</h3>
                          <p className="text-xl font-bold text-purple-900">₹{lumpSumAmount.toLocaleString()}</p>
                          <p className="text-xs text-purple-700 mt-1">
                            {calculationType === 'nps' ? '60% of corpus (tax-free)' : '20% of corpus'}
                          </p>
                        </div>

                        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                          <h3 className="text-sm font-medium text-orange-800 mb-1">Annuity Corpus</h3>
                          <p className="text-xl font-bold text-orange-900">₹{annuityAmount.toLocaleString()}</p>
                          <p className="text-xs text-orange-700 mt-1">
                            {calculationType === 'nps' ? '40% for pension (mandatory)' : '80% for pension'}
                          </p>
                        </div>
                      </div>

                      {/* Investment Analysis */}
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="text-sm font-medium text-gray-800 mb-2">Investment Analysis</h3>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Total Contribution:</span>
                            <span className="font-medium">₹{totalContribution.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Total Returns:</span>
                            <span className="font-medium text-green-600">₹{totalReturns.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Return Multiple:</span>
                            <span className="font-medium">{(maturityCorpus / totalContribution).toFixed(1)}x</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Years to Retirement:</span>
                            <span className="font-medium">{retirementAge - currentAge} years</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Pension Replacement Ratio:</span>
                            <span className="font-medium">
                              {((monthlyPension / (monthlyContribution * 12 / 12)) * 100).toFixed(0)}%
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Retirement Adequacy */}
                      <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                        <h3 className="text-sm font-medium text-yellow-800 mb-2">Retirement Adequacy</h3>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Current Monthly Income (Est.):</span>
                            <span className="font-medium">₹{(monthlyContribution * 6).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Pension as % of Income:</span>
                            <span className={monthlyPension / (monthlyContribution * 6) > 0.7 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                              {((monthlyPension / (monthlyContribution * 6)) * 100).toFixed(0)}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Adequacy Status:</span>
                            <span className={monthlyPension / (monthlyContribution * 6) > 0.7 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                              {monthlyPension / (monthlyContribution * 6) > 0.7 ? 'Adequate' : 'Needs Improvement'}
                            </span>
                          </div>
                          <p className="text-xs text-yellow-700 mt-2">
                            Target: 70-80% of pre-retirement income for comfortable retirement
                          </p>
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
                    </div>
                  )}
                </div>

              {/* Yearly Breakdown Table */}
              {showingResult && yearlyData.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Year-wise Retirement Planning</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Age</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Yearly Contribution</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Contribution</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Returns</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Corpus</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {yearlyData.map((row) => (
                          <tr key={row.year}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{row.year}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.age}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600">₹{row.yearlyContribution.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-purple-600">₹{row.totalContribution.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">₹{row.returns.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-orange-600">₹{row.corpus.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* NPS Formula Section */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">NPS Formula</h3>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Maturity Corpus = </strong>
                    FV of Monthly Contributions + FV of Current Corpus
                  </p>
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Monthly Pension = </strong>
                    (Annuity Corpus × Annuity Rate) ÷ 12
                  </p>
                  <p className="text-sm text-gray-700">
                    <strong>Lump Sum = </strong>
                    60% of Corpus (at 60) or 20% (before 60)
                  </p>
                </div>
              </div>

              {/* Power of NPS Section */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Power of NPS</h3>
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 text-sm font-semibold">1</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">Tax Benefits</h4>
                      <p className="text-sm text-gray-600">Triple tax benefit with deductions under 80C, 80CCD(1B), and tax-free lump sum</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 text-sm font-semibold">2</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">Market-Linked Returns</h4>
                      <p className="text-sm text-gray-600">Potential for higher returns through equity and debt fund investments</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 text-sm font-semibold">3</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">Low Cost</h4>
                      <p className="text-sm text-gray-600">One of the lowest cost retirement products with minimal fees</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="lg:col-span-1">
              <div className="space-y-6">
                <RelatedCalculators 
                  currentCalculatorId="nps-calculator"
                  calculators={relatedCalculators}
                />

                {/* About NPS Section */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">About National Pension System (NPS)</h3>
                  
                  <div className="space-y-4 text-sm text-gray-600">
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">What is NPS?</h4>
                      <p>National Pension System is a government-sponsored retirement savings scheme that helps build a retirement corpus through regular contributions and market-linked returns.</p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Key Features:</h4>
                      <ul className="list-disc pl-5 space-y-1">
                        <li>Minimum contribution: ₹500 per year</li>
                        <li>Maximum contribution: ₹2,00,000 per year</li>
                        <li>Tax benefits under Section 80C and 80CCD</li>
                        <li>Market-linked returns with professional fund management</li>
                        <li>Low cost structure with minimal fees</li>
                      </ul>
                    </div>

                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Withdrawal Rules:</h4>
                      <ul className="list-disc pl-5 space-y-1">
                        <li><strong>At 60 years:</strong> 60% lump sum (tax-free), 40% annuity</li>
                        <li><strong>Before 60:</strong> 20% lump sum, 80% annuity</li>
                        <li><strong>Partial withdrawal:</strong> Allowed after 3 years</li>
                        <li><strong>Death benefit:</strong> Nominee gets entire corpus</li>
                      </ul>
                    </div>

                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Best Practices:</h4>
                      <ul className="list-disc pl-5 space-y-1">
                        <li>Start early to maximize compounding benefits</li>
                        <li>Choose appropriate asset allocation based on age</li>
                        <li>Review and rebalance portfolio annually</li>
                        <li>Combine with other retirement instruments</li>
                        <li>Consider employer NPS for additional benefits</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Advertisement Placeholder */}
                <div className="bg-gray-100 rounded-lg p-6 text-center">
                  <p className="text-gray-500 text-sm">Advertisement</p>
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
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Save Calculation</h3>
            <input
              type="text"
              value={calculationName}
              onChange={(e) => setCalculationName(e.target.value)}
              placeholder="Enter calculation name"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={saveCalculation}
                className="flex-1 bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors"
              >
                Save
              </button>
              <button
                onClick={() => setShowSaveModal(false)}
                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer 
        categories={categories}
        popularCalculators={popularCalculators}
      />
    </>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  const categories = getCategoriesWithCounts(calculators);
  const popularCalculators = getPopularCalculators(calculators);
  const relatedCalculators = calculators.filter(calc => 
    calc.category === 'financial' && calc.slug !== 'nps-calculator'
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

export default NPSCalculator;
