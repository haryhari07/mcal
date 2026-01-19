import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import { GetStaticProps } from 'next';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import SavedCalculations from '../../components/SavedCalculations';
import { FiPrinter, FiBookmark, FiShare2 } from 'react-icons/fi';

interface EMICalculatorProps {
  calculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

type LoanType = 'home' | 'personal' | 'car';

interface LoanTypeConfig {
  name: string;
  defaultAmount: string;
  defaultRate: string;
  defaultTenure: string;
  maxAmount: number;
  minRate: number;
  maxRate: number;
  maxTenure: number;
  description: string;
}

const loanTypeConfigs: Record<LoanType, LoanTypeConfig> = {
  home: {
    name: 'Home Loan',
    defaultAmount: '5000000',
    defaultRate: '8.5',
    defaultTenure: '20',
    maxAmount: 50000000,
    minRate: 6.5,
    maxRate: 12,
    maxTenure: 30,
    description: 'Calculate EMI for home loans with competitive interest rates'
  },
  personal: {
    name: 'Personal Loan',
    defaultAmount: '500000',
    defaultRate: '12',
    defaultTenure: '5',
    maxAmount: 2000000,
    minRate: 10,
    maxRate: 24,
    maxTenure: 7,
    description: 'Calculate EMI for personal loans with flexible terms'
  },
  car: {
    name: 'Car Loan',
    defaultAmount: '800000',
    defaultRate: '9.5',
    defaultTenure: '7',
    maxAmount: 5000000,
    minRate: 7,
    maxRate: 15,
    maxTenure: 10,
    description: 'Calculate EMI for car loans with attractive rates'
  }
};

const EMICalculator: React.FC<EMICalculatorProps> = ({ 
  calculators,
  categories,
  popularCalculators
}) => {
  const [loanType, setLoanType] = useState<LoanType>('home');
  const [loanAmount, setLoanAmount] = useState<string>('5000000');
  const [interestRate, setInterestRate] = useState<string>('8.5');
  const [loanTenure, setLoanTenure] = useState<string>('20');
  const [emi, setEmi] = useState<number>(0);
  const [totalInterest, setTotalInterest] = useState<number>(0);
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  const breadcrumbs = getCalculatorBreadcrumbs('emi-calculator');

  const handleLoanTypeChange = (type: LoanType) => {
    const config = loanTypeConfigs[type];
    setLoanType(type);
    setLoanAmount(config.defaultAmount);
    setInterestRate(config.defaultRate);
    setLoanTenure(config.defaultTenure);
    setIsCalculated(false);
  };

  const calculateEMI = () => {
    const principal = parseFloat(loanAmount) || 0;
    const rate = (parseFloat(interestRate) || 0) / 100 / 12;
    const tenure = (parseFloat(loanTenure) || 0) * 12;

    if (principal > 0 && rate > 0 && tenure > 0) {
      const emiValue = (principal * rate * Math.pow(1 + rate, tenure)) / (Math.pow(1 + rate, tenure) - 1);
      const totalAmountValue = emiValue * tenure;
      const totalInterestValue = totalAmountValue - principal;
      
      setEmi(emiValue);
      setTotalAmount(totalAmountValue);
      setTotalInterest(totalInterestValue);
      setIsCalculated(true);
    } else {
      setEmi(0);
      setTotalAmount(0);
      setTotalInterest(0);
      setIsCalculated(false);
    }
  };

  useEffect(() => {
    calculateEMI();
  }, [loanAmount, interestRate, loanTenure]);

  const handlePrint = () => {
    window.print();
  };

  const handleSave = () => {
    const calculation = {
      type: 'EMI Calculator',
      loanType: loanTypeConfigs[loanType].name,
      loanAmount: parseFloat(loanAmount),
      interestRate: parseFloat(interestRate),
      loanTenure: parseFloat(loanTenure),
      emi,
      totalInterest,
      totalAmount,
      date: new Date().toISOString()
    };
    
    const saved = JSON.parse(localStorage.getItem('savedCalculations') || '[]');
    saved.push(calculation);
    localStorage.setItem('savedCalculations', JSON.stringify(saved));
    alert('Calculation saved successfully!');
  };

  const handleShare = () => {
    const shareText = `EMI Calculator Result:\nLoan Type: ${loanTypeConfigs[loanType].name}\nLoan Amount: ₹${parseFloat(loanAmount).toLocaleString('en-IN')}\nInterest Rate: ${interestRate}%\nTenure: ${loanTenure} years\nMonthly EMI: ₹${emi.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
    
    if (navigator.share) {
      navigator.share({
        title: 'EMI Calculator Result',
        text: shareText,
      });
    } else {
      navigator.clipboard.writeText(shareText);
      alert('Result copied to clipboard!');
    }
  };

  const currentConfig = loanTypeConfigs[loanType];

  return (
    <>
      <Head>
        <title>EMI Calculator - Calculate Home, Personal & Car Loan EMI | Free Online Tool</title>
        <meta name="description" content="Calculate EMI for home loans, personal loans, and car loans with our free online EMI calculator. Get instant results with detailed breakdown of interest and total amount." />
        <meta name="keywords" content="EMI calculator, home loan EMI, personal loan EMI, car loan EMI, loan calculator, monthly installment" />
        <link rel="canonical" href="https://mcalculator.com/calculator/emi-calculator" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />
      <Breadcrumb items={breadcrumbs} />

      <main className="min-h-screen bg-gray-50 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-center mb-8">EMI Calculator</h1>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Calculator Card */}
              <div className="lg:col-span-2">
                <div className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-semibold">Calculate Your EMI</h2>
                    <button
                      onClick={handleSave}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <FiBookmark className="w-4 h-4" />
                      Save
                    </button>
                  </div>

                  {/* Loan Type Tabs */}
                  <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
                    {(Object.keys(loanTypeConfigs) as LoanType[]).map((type) => (
                      <button
                        key={type}
                        onClick={() => handleLoanTypeChange(type)}
                        className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                          loanType === type
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-800'
                        }`}
                      >
                        {loanTypeConfigs[type].name}
                      </button>
                    ))}
                  </div>

                  <p className="text-gray-600 mb-6">{currentConfig.description}</p>

                  {/* Input Form */}
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Loan Amount (₹)
                      </label>
                      <input
                        type="number"
                        value={loanAmount}
                        onChange={(e) => setLoanAmount(e.target.value)}
                        max={currentConfig.maxAmount}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder={`Enter amount up to ₹${currentConfig.maxAmount.toLocaleString('en-IN')}`}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Interest Rate (% per annum)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={interestRate}
                        onChange={(e) => setInterestRate(e.target.value)}
                        min={currentConfig.minRate}
                        max={currentConfig.maxRate}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder={`Rate between ${currentConfig.minRate}% - ${currentConfig.maxRate}%`}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Loan Tenure (Years)
                      </label>
                      <input
                        type="number"
                        value={loanTenure}
                        onChange={(e) => setLoanTenure(e.target.value)}
                        max={currentConfig.maxTenure}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder={`Tenure up to ${currentConfig.maxTenure} years`}
                      />
                    </div>
                  </div>

                  {/* Results */}
                  {isCalculated && emi > 0 && (
                    <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-gray-800">Your EMI Details</h3>
                        <div className="flex gap-2">
                          <button
                            onClick={handlePrint}
                            className="p-2 text-gray-600 hover:text-gray-800 transition-colors"
                            title="Print"
                          >
                            <FiPrinter className="w-5 h-5" />
                          </button>
                          <button
                            onClick={handleShare}
                            className="p-2 text-gray-600 hover:text-gray-800 transition-colors"
                            title="Share"
                          >
                            <FiShare2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">
                            ₹{emi.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                          </div>
                          <div className="text-sm text-gray-600">Monthly EMI</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">
                            ₹{totalInterest.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                          </div>
                          <div className="text-sm text-gray-600">Total Interest</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-purple-600">
                            ₹{totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                          </div>
                          <div className="text-sm text-gray-600">Total Amount</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* EMI Information */}
                <div className="mt-8 bg-white rounded-lg shadow-md p-6">
                  <h2 className="text-xl font-semibold mb-4">Understanding EMI</h2>
                  <div className="prose max-w-none">
                    <p className="text-gray-600 mb-4">
                      EMI (Equated Monthly Installment) is the fixed amount you pay every month towards your loan. 
                      It includes both principal and interest components.
                    </p>
                    
                    <h3 className="text-lg font-semibold mb-2">EMI Formula</h3>
                    <div className="bg-gray-50 p-4 rounded-lg mb-4">
                      <code className="text-sm">
                        EMI = [P × R × (1+R)^N] / [(1+R)^N - 1]
                      </code>
                      <div className="text-sm text-gray-600 mt-2">
                        Where: P = Principal, R = Monthly Interest Rate, N = Number of Months
                      </div>
                    </div>

                    <h3 className="text-lg font-semibold mb-2">Loan Type Comparison</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border border-gray-300">
                        <thead>
                          <tr className="bg-gray-50">
                            <th className="border border-gray-300 px-4 py-2 text-left">Loan Type</th>
                            <th className="border border-gray-300 px-4 py-2 text-left">Interest Rate Range</th>
                            <th className="border border-gray-300 px-4 py-2 text-left">Max Tenure</th>
                            <th className="border border-gray-300 px-4 py-2 text-left">Max Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="border border-gray-300 px-4 py-2">Home Loan</td>
                            <td className="border border-gray-300 px-4 py-2">6.5% - 12%</td>
                            <td className="border border-gray-300 px-4 py-2">30 years</td>
                            <td className="border border-gray-300 px-4 py-2">₹5 Crore</td>
                          </tr>
                          <tr>
                            <td className="border border-gray-300 px-4 py-2">Personal Loan</td>
                            <td className="border border-gray-300 px-4 py-2">10% - 24%</td>
                            <td className="border border-gray-300 px-4 py-2">7 years</td>
                            <td className="border border-gray-300 px-4 py-2">₹20 Lakh</td>
                          </tr>
                          <tr>
                            <td className="border border-gray-300 px-4 py-2">Car Loan</td>
                            <td className="border border-gray-300 px-4 py-2">7% - 15%</td>
                            <td className="border border-gray-300 px-4 py-2">10 years</td>
                            <td className="border border-gray-300 px-4 py-2">₹50 Lakh</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                <RelatedCalculators 
                    currentCalculatorId="emi-calculator"
                    calculators={calculators}
                  />
                
                <div className="bg-white rounded-lg shadow-md p-6">
                  <h3 className="text-lg font-semibold mb-4">Save Calculation</h3>
                  <p className="text-gray-600 text-sm mb-4">
                    Save your EMI calculations for future reference and comparison.
                  </p>
                  <button
                    onClick={handleSave}
                    className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Save Current Calculation
                  </button>
                </div>

                <SavedCalculations />

                <div className="bg-white rounded-lg shadow-md p-6">
                  <h3 className="text-lg font-semibold mb-4">Tips for Better EMI</h3>
                  <ul className="text-sm text-gray-600 space-y-2">
                    <li>• Compare interest rates from multiple lenders</li>
                    <li>• Consider making a higher down payment</li>
                    <li>• Choose the right loan tenure</li>
                    <li>• Maintain a good credit score</li>
                    <li>• Consider prepayment options</li>
                  </ul>
                </div>

                <div className="bg-gray-100 rounded-lg p-6 text-center">
                  <p className="text-sm text-gray-600">Advertisement</p>
                  <div className="h-32 bg-gray-200 rounded mt-2 flex items-center justify-center">
                    <span className="text-gray-400">Ad Placeholder</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer 
        categories={categories} 
        popularCalculators={popularCalculators.map(calc => ({ 
          title: calc.title, 
          slug: calc.slug 
        }))}
      />
    </>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  const categories = getCategoriesWithCounts(calculators);
  const popularCalculators = getPopularCalculators(calculators);

  return {
    props: {
      calculators,
      categories,
      popularCalculators,
    },
  };
};

export default EMICalculator;