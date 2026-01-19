import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiTarget, FiDollarSign, FiPercent, FiCalendar, FiDownload } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface FDRDCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const FDRDCalculator: React.FC<FDRDCalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  // State for calculator inputs
  const [depositType, setDepositType] = useState<string>('fd');
  const [principalAmount, setPrincipalAmount] = useState<number>(100000);
  const [monthlyDeposit, setMonthlyDeposit] = useState<number>(5000);
  const [interestRate, setInterestRate] = useState<number>(6.5);
  const [timePeriod, setTimePeriod] = useState<number>(5);
  const [compoundingFrequency, setCompoundingFrequency] = useState<string>('quarterly');
  
  // State for calculation results
  const [maturityAmount, setMaturityAmount] = useState<number>(0);
  const [totalDeposit, setTotalDeposit] = useState<number>(0);
  const [totalInterest, setTotalInterest] = useState<number>(0);
  const [yearlyData, setYearlyData] = useState<any[]>([]);
  const [showingResult, setShowingResult] = useState<boolean>(false);
  
  // State for save modal
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');

  // Helper function to get compounding frequency number
  const getCompoundingFrequencyNumber = (frequency: string): number => {
    switch (frequency) {
      case 'annually': return 1;
      case 'semi-annually': return 2;
      case 'quarterly': return 4;
      case 'monthly': return 12;
      default: return 4;
    }
  };

  // Calculate FD/RD returns
  const calculateFDRD = () => {
    const rate = interestRate / 100;
    const time = timePeriod;
    const n = getCompoundingFrequencyNumber(compoundingFrequency);
    
    let maturityValue = 0;
    let totalDepositAmount = 0;
    const yearlyResults: Array<{
      year: number;
      yearEndValue: number;
      yearlyDeposit: number;
      cumulativeDeposit: number;
      interest: number;
    }> = [];

    if (depositType === 'fd') {
      // Fixed Deposit Calculation: A = P(1 + r/n)^(nt)
      maturityValue = principalAmount * Math.pow((1 + rate/n), n * time);
      totalDepositAmount = principalAmount;
      
      // Year-wise breakdown for FD
      for (let year = 1; year <= time; year++) {
        const yearEndValue = principalAmount * Math.pow((1 + rate/n), n * year);
        const interest = yearEndValue - principalAmount;
        
        yearlyResults.push({
          year,
          yearEndValue: Math.round(yearEndValue),
          yearlyDeposit: year === 1 ? principalAmount : 0,
          cumulativeDeposit: principalAmount,
          interest: Math.round(interest)
        });
      }
    } else {
      // Recurring Deposit Calculation
      const monthlyRate = rate / 12;
      const totalMonths = time * 12;
      
      // RD Formula: M = R * [((1 + i)^n - 1) / i] * (1 + i)
      // Where R = monthly deposit, i = monthly interest rate, n = number of months
      maturityValue = monthlyDeposit * (Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate * (1 + monthlyRate);
      totalDepositAmount = monthlyDeposit * totalMonths;
      
      // Year-wise breakdown for RD
      for (let year = 1; year <= time; year++) {
        const monthsCompleted = year * 12;
        const yearEndValue = monthlyDeposit * (Math.pow(1 + monthlyRate, monthsCompleted) - 1) / monthlyRate * (1 + monthlyRate);
        const cumulativeDeposit = monthlyDeposit * monthsCompleted;
        const interest = yearEndValue - cumulativeDeposit;
        
        yearlyResults.push({
          year,
          yearEndValue: Math.round(yearEndValue),
          yearlyDeposit: monthlyDeposit * 12,
          cumulativeDeposit: Math.round(cumulativeDeposit),
          interest: Math.round(interest)
        });
      }
    }

    setMaturityAmount(Math.round(maturityValue));
    setTotalDeposit(Math.round(totalDepositAmount));
    setTotalInterest(Math.round(maturityValue - totalDepositAmount));
    setYearlyData(yearlyResults);
    setShowingResult(true);
  };

  // Save calculation
  const saveCalculation = () => {
    if (!calculationName.trim()) return;
    
    const calculation = {
      id: Date.now().toString(),
      name: calculationName,
      depositType,
      principalAmount,
      monthlyDeposit,
      interestRate,
      timePeriod,
      compoundingFrequency,
      maturityAmount,
      totalDeposit,
      totalInterest,
      createdAt: new Date().toISOString()
    };

    const existingCalculations = JSON.parse(localStorage.getItem('fdrdCalculations') || '[]');
    existingCalculations.push(calculation);
    localStorage.setItem('fdrdCalculations', JSON.stringify(existingCalculations));
    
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
    const depositText = depositType === 'fd' 
      ? `Principal: ₹${principalAmount.toLocaleString()}`
      : `Monthly Deposit: ₹${monthlyDeposit.toLocaleString()}`;
    
    if (navigator.share) {
      navigator.share({
        title: `${depositType.toUpperCase()} Calculator Results`,
        text: `${depositText}, Interest Rate: ${interestRate}%, Time Period: ${timePeriod} years, Maturity Amount: ₹${maturityAmount.toLocaleString()}`,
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
    
    const headers = ['Year', 'Year End Value', 'Yearly Deposit', 'Cumulative Deposit', 'Interest'];
    const csvContent = [
      headers.join(','),
      ...yearlyData.map(row => [
        row.year,
        row.yearEndValue,
        row.yearlyDeposit,
        row.cumulativeDeposit,
        row.interest
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${depositType}-calculation.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const breadcrumbItems = getCalculatorBreadcrumbs('fd-rd-calculator');

  return (
    <>
      <Head>
        <title>FD/RD Calculator - Calculate Fixed Deposit & Recurring Deposit Returns | Free Online Tool</title>
        <meta name="description" content="Calculate your Fixed Deposit (FD) and Recurring Deposit (RD) returns with our free online calculator. Compare maturity amounts and plan your savings." />
        <meta name="keywords" content="FD calculator, RD calculator, fixed deposit calculator, recurring deposit calculator, bank deposit calculator" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href="https://mcalculator.com/calculator/fd-rd-calculator" />
      </Head>

      <Header 
        calculators={calculators}
      />

      <main className="min-h-screen bg-gray-50">
        <div className="container-custom py-8">
          <Breadcrumb items={breadcrumbItems} />
          
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Calculator */}
            <div className="w-full lg:w-2/3">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
                <div className="p-6 border-b border-gray-200">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-indigo-100 rounded-lg">
                      <FiTarget className="w-6 h-6 text-indigo-600" />
                    </div>
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">FD/RD Calculator</h1>
                      <p className="text-gray-600">Calculate Fixed Deposit and Recurring Deposit returns</p>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => setShowSaveModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                  >
                    <FiBookmark className="w-4 h-4" />
                    Save Calculation
                  </button>
                </div>

            <div className="p-6">
              <div className="grid lg:grid-cols-2 gap-8">
                {/* Input Section */}
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Deposit Details</h2>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Deposit Type
                    </label>
                    <select
                      value={depositType}
                      onChange={(e) => setDepositType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="fd">Fixed Deposit (FD)</option>
                      <option value="rd">Recurring Deposit (RD)</option>
                    </select>
                  </div>

                  {depositType === 'fd' ? (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiDollarSign className="inline w-4 h-4 mr-1" />
                        Principal Amount (₹)
                      </label>
                      <input
                        type="number"
                        value={principalAmount}
                        onChange={(e) => setPrincipalAmount(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        min="1000"
                        step="1000"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiDollarSign className="inline w-4 h-4 mr-1" />
                        Monthly Deposit (₹)
                      </label>
                      <input
                        type="number"
                        value={monthlyDeposit}
                        onChange={(e) => setMonthlyDeposit(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        min="500"
                        step="500"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiPercent className="inline w-4 h-4 mr-1" />
                      Annual Interest Rate (%)
                    </label>
                    <input
                      type="number"
                      value={interestRate}
                      onChange={(e) => setInterestRate(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      min="1"
                      max="15"
                      step="0.25"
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
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      min="1"
                      max="20"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Compounding Frequency
                    </label>
                    <select
                      value={compoundingFrequency}
                      onChange={(e) => setCompoundingFrequency(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="annually">Annually</option>
                      <option value="semi-annually">Semi-annually</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>

                  <button
                    onClick={calculateFDRD}
                    className="w-full bg-indigo-600 text-white py-3 px-4 rounded-md hover:bg-indigo-700 transition-colors font-medium"
                  >
                    Calculate {depositType.toUpperCase()} Returns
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
                          <h3 className="text-sm font-medium text-blue-800 mb-1">Total Deposit</h3>
                          <p className="text-xl font-bold text-blue-900">₹{totalDeposit.toLocaleString()}</p>
                        </div>
                        
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <h3 className="text-sm font-medium text-purple-800 mb-1">Total Interest</h3>
                          <p className="text-xl font-bold text-purple-900">₹{totalInterest.toLocaleString()}</p>
                        </div>

                        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                          <h3 className="text-sm font-medium text-orange-800 mb-1">Interest Rate</h3>
                          <p className="text-xl font-bold text-orange-900">{((totalInterest / totalDeposit) * 100).toFixed(2)}%</p>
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
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Yearly Deposit</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cumulative Deposit</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Interest Earned</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {yearlyData.map((row) => (
                          <tr key={row.year}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{row.year}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{row.yearEndValue.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{row.yearlyDeposit.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{row.cumulativeDeposit.toLocaleString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">₹{row.interest.toLocaleString()}</td>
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
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">About FD/RD Calculator</h2>
              <div className="prose max-w-none text-gray-600">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Fixed Deposit (FD):</h3>
                    <ul className="list-disc pl-6 mb-4">
                      <li>One-time lump sum investment</li>
                      <li>Fixed interest rate for entire tenure</li>
                      <li>Higher interest rates for longer tenures</li>
                      <li>Safe and guaranteed returns</li>
                      <li>Penalty for premature withdrawal</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Recurring Deposit (RD):</h3>
                    <ul className="list-disc pl-6 mb-4">
                      <li>Regular monthly deposits</li>
                      <li>Disciplined saving habit</li>
                      <li>Lower minimum investment amount</li>
                      <li>Flexible deposit amounts</li>
                      <li>Good for systematic savings</li>
                    </ul>
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Key Features:</h3>
                <ul className="list-disc pl-6 mb-4">
                  <li>Compound Interest Calculation with various frequencies</li>
                  <li>Year-wise breakdown of growth</li>
                  <li>Compare FD vs RD returns</li>
                  <li>Export calculations for record keeping</li>
                  <li>Safe investment option with guaranteed returns</li>
                </ul>
                <p>
                  Both FD and RD are traditional banking products offering guaranteed returns. 
                  Choose FD if you have a lump sum to invest, or RD if you prefer regular monthly savings.
                </p>
              </div>
            </div>
          </div>
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                <RelatedCalculators 
                  currentCalculatorId="fd-rd-calculator"
                  calculators={relatedCalculators}
                />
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={saveCalculation}
                className="flex-1 bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 transition-colors"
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
    calc.category === 'financial' && calc.slug !== 'fd-rd-calculator'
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

export default FDRDCalculator;
