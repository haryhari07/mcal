import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiTrendingUp, FiDollarSign, FiPercent, FiCalendar, FiDownload, FiBarChart } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface ROICalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

const ROICalculator: React.FC<ROICalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  // State for calculator inputs
  const [calculationType, setCalculationType] = useState<string>('simple');
  const [initialInvestment, setInitialInvestment] = useState<number>(100000);
  const [finalValue, setFinalValue] = useState<number>(120000);
  const [additionalInvestment, setAdditionalInvestment] = useState<number>(0);
  const [timePeriod, setTimePeriod] = useState<number>(1);
  const [timePeriodUnit, setTimePeriodUnit] = useState<string>('years');
  const [dividendsReceived, setDividendsReceived] = useState<number>(0);
  
  // State for calculation results
  const [roi, setROI] = useState<number>(0);
  const [absoluteReturn, setAbsoluteReturn] = useState<number>(0);
  const [annualizedReturn, setAnnualizedReturn] = useState<number>(0);
  const [totalGain, setTotalGain] = useState<number>(0);
  const [totalInvestment, setTotalInvestment] = useState<number>(0);
  const [profitLoss, setProfitLoss] = useState<number>(0);
  const [showingResult, setShowingResult] = useState<boolean>(false);
  
  // State for save modal
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');

  // Calculate ROI
  const calculateROI = () => {
    if (initialInvestment <= 0 || finalValue < 0 || timePeriod <= 0) {
      alert('Please enter valid values');
      return;
    }

    const totalInvest = initialInvestment + additionalInvestment;
    const totalReturn = finalValue + dividendsReceived;
    const netGain = totalReturn - totalInvest;
    const absReturn = (netGain / totalInvest) * 100;
    
    // Convert time period to years for annualized calculation
    let timeInYears = timePeriod;
    if (timePeriodUnit === 'months') {
      timeInYears = timePeriod / 12;
    } else if (timePeriodUnit === 'days') {
      timeInYears = timePeriod / 365;
    }

    // Calculate annualized return (CAGR)
    let annualizedRet = 0;
    if (timeInYears > 0 && totalReturn > 0 && totalInvest > 0) {
      annualizedRet = (Math.pow(totalReturn / totalInvest, 1 / timeInYears) - 1) * 100;
    }

    setTotalInvestment(totalInvest);
    setTotalGain(Math.round(netGain));
    setROI(Math.round(absReturn * 100) / 100);
    setAbsoluteReturn(Math.round(absReturn * 100) / 100);
    setAnnualizedReturn(Math.round(annualizedRet * 100) / 100);
    setProfitLoss(netGain);
    setShowingResult(true);
  };

  // Calculate required final value for target ROI
  const calculateTargetValue = (targetROI: number): number => {
    const totalInvest = initialInvestment + additionalInvestment;
    return totalInvest * (1 + targetROI / 100) - dividendsReceived;
  };

  // Calculate required investment for target return
  const calculateRequiredInvestment = (targetReturn: number): number => {
    const totalReturn = finalValue + dividendsReceived;
    return totalReturn / (1 + targetReturn / 100) - additionalInvestment;
  };

  // Save calculation
  const saveCalculation = () => {
    if (!calculationName.trim()) return;
    
    const calculation = {
      id: Date.now().toString(),
      name: calculationName,
      calculationType,
      initialInvestment,
      finalValue,
      additionalInvestment,
      timePeriod,
      timePeriodUnit,
      dividendsReceived,
      roi,
      absoluteReturn,
      annualizedReturn,
      totalGain,
      totalInvestment,
      profitLoss,
      createdAt: new Date().toISOString()
    };

    const existingCalculations = JSON.parse(localStorage.getItem('roiCalculations') || '[]');
    existingCalculations.push(calculation);
    localStorage.setItem('roiCalculations', JSON.stringify(existingCalculations));
    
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
        title: 'ROI Calculator Results',
        text: `Investment: ₹${totalInvestment.toLocaleString()}, Final Value: ₹${finalValue.toLocaleString()}, ROI: ${roi}%, Annualized Return: ${annualizedReturn}%`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard!');
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    if (!showingResult) return;
    
    const data = [
      ['Metric', 'Value'],
      ['Initial Investment', `₹${initialInvestment.toLocaleString()}`],
      ['Additional Investment', `₹${additionalInvestment.toLocaleString()}`],
      ['Total Investment', `₹${totalInvestment.toLocaleString()}`],
      ['Final Value', `₹${finalValue.toLocaleString()}`],
      ['Dividends Received', `₹${dividendsReceived.toLocaleString()}`],
      ['Total Return', `₹${(finalValue + dividendsReceived).toLocaleString()}`],
      ['Profit/Loss', `₹${profitLoss.toLocaleString()}`],
      ['ROI (%)', `${roi}%`],
      ['Absolute Return (%)', `${absoluteReturn}%`],
      ['Annualized Return (%)', `${annualizedReturn}%`],
      ['Time Period', `${timePeriod} ${timePeriodUnit}`]
    ];
    
    const csvContent = data.map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'roi-calculation.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const breadcrumbItems = getCalculatorBreadcrumbs('roi-calculator');

  return (
    <>
      <Head>
        <title>ROI Calculator - Return on Investment Calculator | Free Online Tool</title>
        <meta name="description" content="Calculate ROI, profit percentage, and annualized returns on your investments. Free return on investment calculator with detailed analysis." />
        <meta name="keywords" content="ROI calculator, return on investment, profit calculator, investment returns, annualized return" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href="https://mcalculator.com/calculator/roi-calculator" />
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
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <FiBarChart className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">ROI Calculator</h1>
                      <p className="text-gray-600">Return on Investment & Profit Calculator</p>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => setShowSaveModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <FiBookmark className="w-4 h-4" />
                    Save Calculation
                  </button>
                </div>
              </div>

            <div className="p-6">
              <div className="grid lg:grid-cols-2 gap-8">
                {/* Input Section */}
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Investment Details</h2>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Calculation Type
                    </label>
                    <select
                      value={calculationType}
                      onChange={(e) => setCalculationType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="simple">Simple ROI</option>
                      <option value="detailed">Detailed Analysis</option>
                      <option value="comparison">Investment Comparison</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiDollarSign className="inline w-4 h-4 mr-1" />
                      Initial Investment (₹)
                    </label>
                    <input
                      type="number"
                      value={initialInvestment}
                      onChange={(e) => setInitialInvestment(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="1"
                      step="1000"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Amount invested initially
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiDollarSign className="inline w-4 h-4 mr-1" />
                      Current/Final Value (₹)
                    </label>
                    <input
                      type="number"
                      value={finalValue}
                      onChange={(e) => setFinalValue(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="0"
                      step="1000"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Current market value or selling price
                    </p>
                  </div>

                  {calculationType !== 'simple' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <FiDollarSign className="inline w-4 h-4 mr-1" />
                          Additional Investment (₹)
                        </label>
                        <input
                          type="number"
                          value={additionalInvestment}
                          onChange={(e) => setAdditionalInvestment(Number(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          min="0"
                          step="1000"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Any additional investments made (optional)
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <FiDollarSign className="inline w-4 h-4 mr-1" />
                          Dividends/Income Received (₹)
                        </label>
                        <input
                          type="number"
                          value={dividendsReceived}
                          onChange={(e) => setDividendsReceived(Number(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          min="0"
                          step="100"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Dividends, interest, or rental income received
                        </p>
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FiCalendar className="inline w-4 h-4 mr-1" />
                      Time Period
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        value={timePeriod}
                        onChange={(e) => setTimePeriod(Number(e.target.value))}
                        className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="1"
                      />
                      <select
                        value={timePeriodUnit}
                        onChange={(e) => setTimePeriodUnit(e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="days">Days</option>
                        <option value="months">Months</option>
                        <option value="years">Years</option>
                      </select>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Investment holding period
                    </p>
                  </div>

                  <button
                    onClick={calculateROI}
                    className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 transition-colors font-medium"
                  >
                    Calculate ROI
                  </button>
                </div>

                {/* Results Section */}
                <div className="space-y-6">
                  {showingResult && (
                    <>
                      <h2 className="text-xl font-semibold text-gray-900 mb-4">ROI Results</h2>
                      
                      <div className="grid grid-cols-1 gap-4">
                        <div className={`p-4 rounded-lg border ${profitLoss >= 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                          <h3 className={`text-sm font-medium mb-1 ${profitLoss >= 0 ? 'text-green-800' : 'text-red-800'}`}>
                            ROI (Return on Investment)
                          </h3>
                          <p className={`text-2xl font-bold ${profitLoss >= 0 ? 'text-green-900' : 'text-red-900'}`}>
                            {roi}%
                          </p>
                          <p className={`text-xs mt-1 ${profitLoss >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                            {profitLoss >= 0 ? 'Profit' : 'Loss'}: ₹{Math.abs(profitLoss).toLocaleString()}
                          </p>
                        </div>
                        
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                          <h3 className="text-sm font-medium text-blue-800 mb-1">Annualized Return</h3>
                          <p className="text-xl font-bold text-blue-900">{annualizedReturn}%</p>
                          <p className="text-xs text-blue-700 mt-1">CAGR equivalent</p>
                        </div>
                        
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <h3 className="text-sm font-medium text-purple-800 mb-1">Total Investment</h3>
                          <p className="text-xl font-bold text-purple-900">₹{totalInvestment.toLocaleString()}</p>
                          <p className="text-xs text-purple-700 mt-1">Including additional investments</p>
                        </div>

                        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                          <h3 className="text-sm font-medium text-orange-800 mb-1">Total Return</h3>
                          <p className="text-xl font-bold text-orange-900">₹{(finalValue + dividendsReceived).toLocaleString()}</p>
                          <p className="text-xs text-orange-700 mt-1">Final value + dividends</p>
                        </div>
                      </div>

                      {/* Investment Analysis */}
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="text-sm font-medium text-gray-800 mb-2">Investment Analysis</h3>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Initial Investment:</span>
                            <span className="font-medium">₹{initialInvestment.toLocaleString()}</span>
                          </div>
                          {additionalInvestment > 0 && (
                            <div className="flex justify-between">
                              <span>Additional Investment:</span>
                              <span className="font-medium">₹{additionalInvestment.toLocaleString()}</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span>Final Value:</span>
                            <span className="font-medium">₹{finalValue.toLocaleString()}</span>
                          </div>
                          {dividendsReceived > 0 && (
                            <div className="flex justify-between">
                              <span>Dividends/Income:</span>
                              <span className="font-medium text-green-600">₹{dividendsReceived.toLocaleString()}</span>
                            </div>
                          )}
                          <div className="flex justify-between border-t pt-2">
                            <span>Net Gain/Loss:</span>
                            <span className={`font-medium ${profitLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              ₹{profitLoss.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Return Multiple:</span>
                            <span className="font-medium">
                              {((finalValue + dividendsReceived) / totalInvestment).toFixed(2)}x
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Holding Period:</span>
                            <span className="font-medium">{timePeriod} {timePeriodUnit}</span>
                          </div>
                        </div>
                      </div>

                      {/* Performance Benchmarks */}
                      <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                        <h3 className="text-sm font-medium text-yellow-800 mb-2">Performance Benchmarks</h3>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>vs Fixed Deposit (7%):</span>
                            <span className={annualizedReturn > 7 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                              {annualizedReturn > 7 ? 'Outperformed' : 'Underperformed'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>vs Inflation (6%):</span>
                            <span className={annualizedReturn > 6 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                              {annualizedReturn > 6 ? 'Beat Inflation' : 'Below Inflation'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>vs Equity Market (12%):</span>
                            <span className={annualizedReturn > 12 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                              {annualizedReturn > 12 ? 'Outperformed' : 'Underperformed'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Risk Category:</span>
                            <span className="font-medium">
                              {annualizedReturn < 6 ? 'Conservative' : 
                               annualizedReturn < 12 ? 'Moderate' : 'Aggressive'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Target Scenarios */}
                      {calculationType !== 'simple' && (
                        <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-200">
                          <h3 className="text-sm font-medium text-indigo-800 mb-2">Target Scenarios</h3>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span>For 15% ROI, need value:</span>
                              <span className="font-medium">₹{calculateTargetValue(15).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>For 20% ROI, need value:</span>
                              <span className="font-medium">₹{calculateTargetValue(20).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>For 25% ROI, need value:</span>
                              <span className="font-medium">₹{calculateTargetValue(25).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                      )}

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
          </div>

          {/* Information Section */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">About ROI (Return on Investment)</h2>
              <div className="prose max-w-none text-gray-600">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">What is ROI?</h3>
                    <p className="mb-4">
                      Return on Investment (ROI) is a performance measure used to evaluate the efficiency 
                      or profitability of an investment. It measures the amount of return on an investment 
                      relative to the investment&apos;s cost.
                    </p>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">ROI Formula:</h3>
                    <div className="bg-gray-100 p-3 rounded-md mb-4 font-mono text-sm">
                      ROI = (Final Value - Initial Investment) / Initial Investment × 100
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Types of Returns:</h3>
                    <ul className="list-disc pl-6 mb-4">
                      <li><strong>Absolute Return:</strong> Total percentage gain/loss</li>
                      <li><strong>Annualized Return:</strong> CAGR over the holding period</li>
                      <li><strong>Real Return:</strong> Return adjusted for inflation</li>
                      <li><strong>Risk-adjusted Return:</strong> Return per unit of risk</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">ROI Interpretation:</h3>
                    <ul className="list-disc pl-6 mb-4">
                      <li><strong>Positive ROI:</strong> Investment gained value</li>
                      <li><strong>Negative ROI:</strong> Investment lost value</li>
                      <li><strong>0% ROI:</strong> Break-even (no gain or loss)</li>
                      <li><strong>High ROI:</strong> Efficient use of capital</li>
                    </ul>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">ROI Benchmarks:</h3>
                    <ul className="list-disc pl-6 mb-4">
                      <li><strong>Conservative (5-8%):</strong> Fixed deposits, bonds</li>
                      <li><strong>Moderate (8-12%):</strong> Balanced funds, REITs</li>
                      <li><strong>Aggressive (12%+):</strong> Equity, growth stocks</li>
                      <li><strong>Inflation Rate:</strong> Minimum to preserve purchasing power</li>
                    </ul>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Factors Affecting ROI:</h3>
                    <ul className="list-disc pl-6">
                      <li>Market conditions and economic cycles</li>
                      <li>Investment duration and timing</li>
                      <li>Risk level and asset class</li>
                      <li>Fees, taxes, and transaction costs</li>
                      <li>Inflation and currency fluctuations</li>
                    </ul>
                  </div>
                </div>
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Using ROI for Investment Decisions:</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-semibold text-gray-800 mb-2">Compare Investments:</h4>
                      <ul className="list-disc pl-6 text-sm">
                        <li>Use annualized returns for different time periods</li>
                        <li>Consider risk-adjusted returns (Sharpe ratio)</li>
                        <li>Factor in liquidity and tax implications</li>
                        <li>Evaluate consistency of returns</li>
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-800 mb-2">Portfolio Management:</h4>
                      <ul className="list-disc pl-6 text-sm">
                        <li>Rebalance based on performance</li>
                        <li>Set target returns for different assets</li>
                        <li>Monitor against benchmarks</li>
                        <li>Consider opportunity costs</li>
                      </ul>
                    </div>
                  </div>
                  <p className="mt-4">
                    This calculator helps you analyze investment performance, compare different opportunities, 
                    and make informed decisions about your portfolio allocation and investment strategy.
                  </p>
                </div>
              </div>
            </div>
            {/* End Left Column */}
            </div>

            {/* Right Sidebar */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                <RelatedCalculators 
                  currentCalculatorId="roi-calculator"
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
    calc.category === 'financial' && calc.slug !== 'roi-calculator'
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

export default ROICalculator;
