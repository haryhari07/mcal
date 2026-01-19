import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiTrendingDown, FiDollarSign, FiPercent, FiCalendar, FiDownload } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface SWPCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const SWPCalculator: React.FC<SWPCalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  // State for calculator inputs
  const [initialCorpus, setInitialCorpus] = useState<number>(1000000);
  const [monthlyWithdrawal, setMonthlyWithdrawal] = useState<number>(8000);
  const [expectedReturn, setExpectedReturn] = useState<number>(10);
  const [timePeriod, setTimePeriod] = useState<number>(20);
  const [inflationRate, setInflationRate] = useState<number>(6);
  const [withdrawalFrequency, setWithdrawalFrequency] = useState<string>('monthly');
  const [calculationType, setCalculationType] = useState<string>('duration');
  
  // State for calculation results
  const [totalWithdrawals, setTotalWithdrawals] = useState<number>(0);
  const [remainingCorpus, setRemainingCorpus] = useState<number>(0);
  const [corpusDepletion, setCorpusDepletion] = useState<number>(0);
  const [sustainablePeriod, setSustainablePeriod] = useState<number>(0);
  const [yearlyData, setYearlyData] = useState<any[]>([]);
  const [showingResult, setShowingResult] = useState<boolean>(false);
  
  // State for save modal
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');

  // Helper function to get frequency multiplier
  const getFrequencyMultiplier = (frequency: string): number => {
    switch (frequency) {
      case 'monthly': return 12;
      case 'quarterly': return 4;
      case 'half-yearly': return 2;
      case 'yearly': return 1;
      default: return 12;
    }
  };

  // Calculate SWP
  const calculateSWP = () => {
    if (initialCorpus <= 0 || monthlyWithdrawal <= 0 || expectedReturn < 0 || timePeriod <= 0) {
      alert('Please enter valid values');
      return;
    }

    const frequencyMultiplier = getFrequencyMultiplier(withdrawalFrequency);
    const periodicWithdrawal = withdrawalFrequency === 'monthly' ? monthlyWithdrawal : 
                              monthlyWithdrawal * (12 / frequencyMultiplier);
    const periodicReturn = expectedReturn / 100 / frequencyMultiplier;
    const totalPeriods = timePeriod * frequencyMultiplier;

    let corpus = initialCorpus;
    let totalWithdrawn = 0;
    let currentWithdrawal = periodicWithdrawal;
    let depletionPeriod = 0;
    let sustainablePeriods = 0;

    // Generate year-wise breakdown
    const yearlyResults: Array<{
      year: number;
      startingCorpus: number;
      totalWithdrawn: number;
      endingCorpus: number;
      withdrawalAmount: number;
      returns: number;
      corpusGrowth: number;
    }> = [];

    for (let period = 1; period <= totalPeriods; period++) {
      const startingCorpus = corpus;
      
      // Apply inflation to withdrawal amount
      if (period > 1 && withdrawalFrequency === 'monthly') {
        currentWithdrawal = periodicWithdrawal * Math.pow(1 + inflationRate / 100, (period - 1) / 12);
      } else if (period > 1) {
        currentWithdrawal = periodicWithdrawal * Math.pow(1 + inflationRate / 100, (period - 1) / frequencyMultiplier);
      }

      // Check if corpus can sustain withdrawal
      if (corpus < currentWithdrawal) {
        depletionPeriod = period - 1;
        break;
      }

      // Withdraw amount
      corpus -= currentWithdrawal;
      totalWithdrawn += currentWithdrawal;

      // Apply returns
      const returns = corpus * periodicReturn;
      corpus += returns;

      sustainablePeriods = period;

      // Store yearly data (aggregate by year)
      if (period % frequencyMultiplier === 0 || period === totalPeriods) {
        const year = Math.ceil(period / frequencyMultiplier);
        const yearlyWithdrawn = frequencyMultiplier === 12 ? 
          currentWithdrawal * 12 : 
          currentWithdrawal * frequencyMultiplier;
        
        yearlyResults.push({
          year,
          startingCorpus: Math.round(startingCorpus),
          totalWithdrawn: Math.round(totalWithdrawn),
          endingCorpus: Math.round(corpus),
          withdrawalAmount: Math.round(yearlyWithdrawn),
          returns: Math.round(returns * frequencyMultiplier),
          corpusGrowth: Math.round(corpus - startingCorpus + yearlyWithdrawn)
        });
      }
    }

    setTotalWithdrawals(Math.round(totalWithdrawn));
    setRemainingCorpus(Math.round(corpus));
    setCorpusDepletion(depletionPeriod > 0 ? Math.round(depletionPeriod / frequencyMultiplier * 10) / 10 : 0);
    setSustainablePeriod(Math.round(sustainablePeriods / frequencyMultiplier * 10) / 10);
    setYearlyData(yearlyResults);
    setShowingResult(true);
  };

  // Calculate sustainable withdrawal amount
  const calculateSustainableWithdrawal = () => {
    const frequencyMultiplier = getFrequencyMultiplier(withdrawalFrequency);
    const periodicReturn = expectedReturn / 100 / frequencyMultiplier;
    const totalPeriods = timePeriod * frequencyMultiplier;
    
    // Using PMT formula for annuity
    const presentValue = initialCorpus;
    const futureValue = 0; // Assuming corpus depletes
    
    // PMT = PV * (r * (1 + r)^n) / ((1 + r)^n - 1)
    const sustainablePeriodicWithdrawal = presentValue * 
      (periodicReturn * Math.pow(1 + periodicReturn, totalPeriods)) / 
      (Math.pow(1 + periodicReturn, totalPeriods) - 1);
    
    const sustainableMonthlyWithdrawal = withdrawalFrequency === 'monthly' ? 
      sustainablePeriodicWithdrawal : 
      sustainablePeriodicWithdrawal / (12 / frequencyMultiplier);
    
    return Math.round(sustainableMonthlyWithdrawal);
  };

  // Save calculation
  const saveCalculation = () => {
    if (!calculationName.trim()) return;
    
    const calculation = {
      id: Date.now().toString(),
      name: calculationName,
      initialCorpus,
      monthlyWithdrawal,
      expectedReturn,
      timePeriod,
      inflationRate,
      withdrawalFrequency,
      calculationType,
      totalWithdrawals,
      remainingCorpus,
      corpusDepletion,
      sustainablePeriod,
      createdAt: new Date().toISOString()
    };

    const existingCalculations = JSON.parse(localStorage.getItem('swpCalculations') || '[]');
    existingCalculations.push(calculation);
    localStorage.setItem('swpCalculations', JSON.stringify(existingCalculations));
    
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
        title: 'SWP Calculator Results',
        text: `Initial Corpus: ₹${initialCorpus.toLocaleString()}, Monthly Withdrawal: ₹${monthlyWithdrawal.toLocaleString()}, Sustainable Period: ${sustainablePeriod} years`,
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
    
    const headers = ['Year', 'Starting Corpus', 'Withdrawal Amount', 'Returns', 'Ending Corpus', 'Total Withdrawn'];
    const csvContent = [
      headers.join(','),
      ...yearlyData.map(row => [
        row.year,
        row.startingCorpus,
        row.withdrawalAmount,
        row.returns,
        row.endingCorpus,
        row.totalWithdrawn
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'swp-calculation.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const breadcrumbItems = getCalculatorBreadcrumbs('swp-calculator');

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>SWP Calculator - Systematic Withdrawal Plan Calculator | Free Online Tool</title>
        <meta name="description" content="Calculate systematic withdrawal plan (SWP) for retirement planning. Determine how long your corpus will last with regular withdrawals." />
        <meta name="keywords" content="SWP calculator, systematic withdrawal plan, retirement planning, corpus withdrawal, pension calculator" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href="https://mcalculator.com/calculator/swp-calculator" />
      </Head>

      <Header calculators={calculators} />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Breadcrumb items={breadcrumbItems} />
          
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">SWP Calculator</h1>
            <p className="text-lg text-gray-600">
              Calculate your systematic withdrawal plan to generate regular income from your investments while preserving capital.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Calculate SWP</h2>
                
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
                        <option value="duration">How long will my corpus last?</option>
                        <option value="sustainable">What&apos;s the sustainable withdrawal amount?</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiDollarSign className="inline w-4 h-4 mr-1" />
                        Initial Corpus (₹)
                      </label>
                      <input
                        type="number"
                        value={initialCorpus}
                        onChange={(e) => setInitialCorpus(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="100000"
                        step="50000"
                      />
                    </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiDollarSign className="inline w-4 h-4 mr-1" />
                      Monthly Withdrawal Amount (₹)
                    </label>
                    <input
                      type="number"
                      value={monthlyWithdrawal}
                      onChange={(e) => setMonthlyWithdrawal(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="1000"
                      step="1000"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Withdrawal Frequency
                    </label>
                    <select
                      value={withdrawalFrequency}
                      onChange={(e) => setWithdrawalFrequency(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="half-yearly">Half-Yearly</option>
                      <option value="yearly">Yearly</option>
                    </select>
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
                      max="25"
                      step="0.5"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiCalendar className="inline w-4 h-4 mr-1" />
                      Time Period (Years)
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
                      <FiTrendingDown className="inline w-4 h-4 mr-1" />
                      Inflation Rate (%)
                    </label>
                    <input
                      type="number"
                      value={inflationRate}
                      onChange={(e) => setInflationRate(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="0"
                      max="15"
                      step="0.5"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Withdrawal amount increases with inflation
                    </p>
                  </div>

                    </div>
                    
                    <button
                      onClick={calculateSWP}
                      className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 transition-colors font-medium"
                    >
                      Calculate SWP
                    </button>

                    {calculationType === 'sustainable' && (
                      <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                        <h3 className="text-sm font-medium text-green-800 mb-1">Sustainable Monthly Withdrawal</h3>
                        <p className="text-xl font-bold text-green-900">₹{calculateSustainableWithdrawal().toLocaleString()}</p>
                        <p className="text-xs text-green-700 mt-1">To last {timePeriod} years</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Results Section */}
                {showingResult && (
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">SWP Results</h2>
                    <div className="space-y-6">
                      
                      <div className="grid grid-cols-1 gap-4">
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                          <h3 className="text-sm font-medium text-blue-800 mb-1">Sustainable Period</h3>
                          <p className="text-2xl font-bold text-blue-900">{sustainablePeriod} years</p>
                          <p className="text-xs text-blue-700 mt-1">Corpus will last this long</p>
                        </div>
                        
                        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                          <h3 className="text-sm font-medium text-green-800 mb-1">Total Withdrawals</h3>
                          <p className="text-xl font-bold text-green-900">₹{totalWithdrawals.toLocaleString()}</p>
                          <p className="text-xs text-green-700 mt-1">Over {sustainablePeriod} years</p>
                        </div>
                        
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <h3 className="text-sm font-medium text-purple-800 mb-1">Remaining Corpus</h3>
                          <p className="text-xl font-bold text-purple-900">₹{remainingCorpus.toLocaleString()}</p>
                          <p className="text-xs text-purple-700 mt-1">After {timePeriod} years</p>
                        </div>

                        {corpusDepletion > 0 && (
                          <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                            <h3 className="text-sm font-medium text-red-800 mb-1">Corpus Depletion</h3>
                            <p className="text-xl font-bold text-red-900">{corpusDepletion} years</p>
                            <p className="text-xs text-red-700 mt-1">Corpus will be exhausted</p>
                          </div>
                        )}
                      </div>

                      {/* Performance Analysis */}
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="text-sm font-medium text-gray-800 mb-2">Analysis</h3>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Withdrawal Rate:</span>
                            <span className="font-medium">
                              {((monthlyWithdrawal * 12 / initialCorpus) * 100).toFixed(1)}% annually
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Total Return:</span>
                            <span className="font-medium">
                              ₹{(totalWithdrawals - initialCorpus + remainingCorpus).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Corpus Utilization:</span>
                            <span className="font-medium">
                              {(((initialCorpus - remainingCorpus) / initialCorpus) * 100).toFixed(1)}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Sustainability:</span>
                            <span className={sustainablePeriod >= timePeriod ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                              {sustainablePeriod >= timePeriod ? 'Sustainable' : 'Needs Adjustment'}
                            </span>
                          </div>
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
                  </div>
                )}

              {/* Yearly Breakdown Table */}
              {showingResult && yearlyData.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Year-wise SWP Breakdown</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Starting Corpus</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Withdrawal</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Returns</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ending Corpus</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Withdrawn</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {yearlyData.map((row) => (
                          <tr key={row.year}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{row.year}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{row.startingCorpus.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">₹{row.withdrawalAmount.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">₹{row.returns.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600">₹{row.endingCorpus.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-purple-600">₹{row.totalWithdrawn.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

                {/* Sidebar */}
                <div className="lg:col-span-1">
                  <div className="sticky top-8 space-y-6">
                    {/* Related Calculators */}
                    <RelatedCalculators 
                      calculators={relatedCalculators}
                      currentCalculatorId="swp-calculator"
                    />

                    {/* About SWP */}
                    <div className="bg-gray-50 p-6 rounded-lg">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">About Systematic Withdrawal Plan</h3>
                      
                      <div className="space-y-4 text-gray-700">
                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">What is SWP?</h4>
                          <p className="text-sm">
                            A Systematic Withdrawal Plan allows you to withdraw a fixed amount from your mutual fund investments at regular intervals, providing steady income.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">Key Benefits</h4>
                          <ul className="text-sm list-disc list-inside space-y-1">
                            <li>Regular income stream</li>
                            <li>Tax efficiency</li>
                            <li>Rupee cost averaging</li>
                            <li>Flexibility to modify</li>
                          </ul>
                        </div>

                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">Best Practices</h4>
                          <ul className="text-sm list-disc list-inside space-y-1">
                            <li>Keep withdrawal rate below 6-8%</li>
                            <li>Consider inflation impact</li>
                            <li>Review periodically</li>
                            <li>Maintain emergency fund</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Advertisement Placeholder */}
                    <div className="bg-gray-100 p-6 rounded-lg text-center">
                      <p className="text-sm text-gray-600">Advertisement</p>
                      <div className="h-32 bg-gray-200 rounded mt-2 flex items-center justify-center">
                        <span className="text-gray-500 text-xs">Ad Space</span>
                      </div>
            </div>
          </div>
        </div>
        </div>
        </div>
      </main>

      <Footer 
        categories={categories}
        popularCalculators={popularCalculators}
      />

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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={saveCalculation}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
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
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  const categories = getCategoriesWithCounts(calculators);
  const popularCalculators = getPopularCalculators(calculators);
  const relatedCalculators = calculators.filter(calc => 
    calc.category === 'financial' && calc.slug !== 'swp-calculator'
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

export default SWPCalculator;
