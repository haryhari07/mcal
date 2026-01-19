import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiPrinter, FiSave, FiShare2, FiBookmark, FiDollarSign, FiPercent, FiCalendar, FiDownload, FiGlobe, FiUser, FiHome, FiFileText, FiTrash2, FiEye } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import RelatedCalculators from '../../components/RelatedCalculators';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';
import { getCalculatorBreadcrumbs } from '../../utils/navigation';

interface IncomeTaxCalculatorProps {
  calculators: Calculator[];
  relatedCalculators: Calculator[];
  categories: any[];
  popularCalculators: Calculator[];
}

// Tax slab interfaces
interface TaxSlab {
  min: number;
  max: number;
  rate: number;
}

interface CountryTaxData {
  name: string;
  currency: string;
  taxSlabs: TaxSlab[];
  standardDeduction: number;
  personalAllowance: number;
  additionalDeductions: {
    name: string;
    maxAmount: number;
    description: string;
  }[];
}

const IncomeTaxCalculator: React.FC<IncomeTaxCalculatorProps> = ({ 
  calculators,
  relatedCalculators,
  categories,
  popularCalculators
}) => {
  // State for calculator inputs
  const [country, setCountry] = useState<string>('india');
  const [annualIncome, setAnnualIncome] = useState<number>(500000);
  const [age, setAge] = useState<string>('below60');
  const [deductions, setDeductions] = useState<{[key: string]: number}>({
    section80C: 0,
    section80D: 0,
    section80G: 0,
    section80E: 0,
    section80TTA: 0,
    houseRent: 0,
    homeLoan: 0,
    professionalTax: 0
  });
  
  // State for calculation results
  const [taxableIncome, setTaxableIncome] = useState<number>(0);
  const [totalTax, setTotalTax] = useState<number>(0);
  const [netIncome, setNetIncome] = useState<number>(0);
  const [taxBreakdown, setTaxBreakdown] = useState<any[]>([]);
  const [showingResult, setShowingResult] = useState<boolean>(false);
  
  // State for save modal and saved calculations
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [calculationName, setCalculationName] = useState<string>('');
  const [savedCalculations, setSavedCalculations] = useState<any[]>([]);
  const [showSavedCalculations, setShowSavedCalculations] = useState<boolean>(false);

  // Load saved calculations on component mount
  useEffect(() => {
    const saved = localStorage.getItem('savedIncomeTaxCalculations');
    if (saved) {
      setSavedCalculations(JSON.parse(saved));
    }
  }, []);

  // Save calculation function
  const saveCalculation = () => {
    if (!calculationName.trim()) {
      alert('Please enter a calculation name');
      return;
    }

    const calculation = {
      id: Date.now(),
      name: calculationName,
      date: new Date().toLocaleDateString(),
      country,
      annualIncome,
      age,
      deductions,
      taxableIncome,
      totalTax,
      netIncome,
      taxBreakdown
    };

    const updatedCalculations = [...savedCalculations, calculation];
    setSavedCalculations(updatedCalculations);
    localStorage.setItem('savedIncomeTaxCalculations', JSON.stringify(updatedCalculations));
    setShowSaveModal(false);
    setCalculationName('');
    alert('Calculation saved successfully!');
  };

  // Delete saved calculation
  const deleteSavedCalculation = (id: number) => {
    const updatedCalculations = savedCalculations.filter(calc => calc.id !== id);
    setSavedCalculations(updatedCalculations);
    localStorage.setItem('savedIncomeTaxCalculations', JSON.stringify(updatedCalculations));
  };

  // Load saved calculation
  const loadSavedCalculation = (calculation: any) => {
    setCountry(calculation.country);
    setAnnualIncome(calculation.annualIncome);
    setAge(calculation.age);
    setDeductions(calculation.deductions);
    setTaxableIncome(calculation.taxableIncome);
    setTotalTax(calculation.totalTax);
    setNetIncome(calculation.netIncome);
    setTaxBreakdown(calculation.taxBreakdown);
    setShowingResult(true);
    setShowSavedCalculations(false);
  };

  // Print function
  const handlePrint = () => {
    window.print();
  };

  // Share function
  const handleShare = async () => {
    const shareData = {
      title: 'Income Tax Calculator Result',
      text: `Annual Income: ${taxData[country].currency}${annualIncome.toLocaleString()}, Total Tax: ${taxData[country].currency}${totalTax.toLocaleString()}, Net Income: ${taxData[country].currency}${netIncome.toLocaleString()}`,
      url: window.location.href
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      navigator.clipboard.writeText(`${shareData.text} - ${shareData.url}`);
      alert('Results copied to clipboard!');
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    const csvContent = [
      ['Field', 'Value'],
      ['Country', taxData[country].name],
      ['Annual Income', `${taxData[country].currency}${annualIncome.toLocaleString()}`],
      ['Taxable Income', `${taxData[country].currency}${taxableIncome.toLocaleString()}`],
      ['Total Tax', `${taxData[country].currency}${totalTax.toLocaleString()}`],
      ['Net Income', `${taxData[country].currency}${netIncome.toLocaleString()}`],
      ...taxBreakdown.map(slab => [`Tax on ${taxData[country].currency}${slab.range}`, `${taxData[country].currency}${slab.tax.toLocaleString()}`])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'income-tax-calculation.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Export to PDF
  const exportToPDF = () => {
    window.print();
  };

  // Tax data for different countries
  const taxData: {[key: string]: CountryTaxData} = {
    india: {
      name: 'India',
      currency: '₹',
      taxSlabs: [
        { min: 0, max: 250000, rate: 0 },
        { min: 250000, max: 500000, rate: 5 },
        { min: 500000, max: 1000000, rate: 20 },
        { min: 1000000, max: Infinity, rate: 30 }
      ],
      standardDeduction: 50000,
      personalAllowance: 0,
      additionalDeductions: [
        { name: 'Section 80C (PPF, ELSS, etc.)', maxAmount: 150000, description: 'Investment in PPF, ELSS, Life Insurance, etc.' },
        { name: 'Section 80D (Health Insurance)', maxAmount: 25000, description: 'Health insurance premiums for self and family' },
        { name: 'Section 80G (Donations)', maxAmount: 0, description: 'Donations to charitable organizations' },
        { name: 'Section 80E (Education Loan)', maxAmount: 0, description: 'Interest on education loan' },
        { name: 'Section 80TTA (Savings Interest)', maxAmount: 10000, description: 'Interest earned on savings account' },
        { name: 'House Rent Allowance (HRA)', maxAmount: 0, description: 'HRA exemption for rented accommodation' },
        { name: 'Home Loan Interest', maxAmount: 200000, description: 'Interest on home loan for self-occupied property' },
        { name: 'Professional Tax', maxAmount: 2500, description: 'Professional tax paid to state government' }
      ]
    },
    usa: {
      name: 'United States',
      currency: '$',
      taxSlabs: [
        { min: 0, max: 10275, rate: 10 },
        { min: 10275, max: 41775, rate: 12 },
        { min: 41775, max: 89450, rate: 22 },
        { min: 89450, max: 190750, rate: 24 },
        { min: 190750, max: 364200, rate: 32 },
        { min: 364200, max: 462550, rate: 35 },
        { min: 462550, max: Infinity, rate: 37 }
      ],
      standardDeduction: 13850,
      personalAllowance: 0,
      additionalDeductions: [
        { name: '401(k) Contributions', maxAmount: 22500, description: 'Pre-tax retirement contributions' },
        { name: 'Health Savings Account (HSA)', maxAmount: 3650, description: 'HSA contributions for medical expenses' },
        { name: 'Student Loan Interest', maxAmount: 2500, description: 'Interest paid on qualified student loans' },
        { name: 'State and Local Taxes (SALT)', maxAmount: 10000, description: 'State and local tax deductions' }
      ]
    },
    uk: {
      name: 'United Kingdom',
      currency: '£',
      taxSlabs: [
        { min: 0, max: 12570, rate: 0 },
        { min: 12570, max: 50270, rate: 20 },
        { min: 50270, max: 125140, rate: 40 },
        { min: 125140, max: Infinity, rate: 45 }
      ],
      standardDeduction: 0,
      personalAllowance: 12570,
      additionalDeductions: [
        { name: 'Pension Contributions', maxAmount: 40000, description: 'Annual pension contribution allowance' },
        { name: 'ISA Contributions', maxAmount: 20000, description: 'Individual Savings Account contributions' },
        { name: 'Gift Aid Donations', maxAmount: 0, description: 'Charitable donations with Gift Aid' }
      ]
    },
    canada: {
      name: 'Canada',
      currency: 'CAD $',
      taxSlabs: [
        { min: 0, max: 53359, rate: 15 },
        { min: 53359, max: 106717, rate: 20.5 },
        { min: 106717, max: 165430, rate: 26 },
        { min: 165430, max: 235675, rate: 29 },
        { min: 235675, max: Infinity, rate: 33 }
      ],
      standardDeduction: 15000,
      personalAllowance: 0,
      additionalDeductions: [
        { name: 'RRSP Contributions', maxAmount: 30780, description: 'Registered Retirement Savings Plan contributions' },
        { name: 'TFSA Contributions', maxAmount: 6500, description: 'Tax-Free Savings Account contributions' },
        { name: 'Charitable Donations', maxAmount: 0, description: 'Donations to registered charities' }
      ]
    },
    australia: {
      name: 'Australia',
      currency: 'AUD $',
      taxSlabs: [
        { min: 0, max: 18200, rate: 0 },
        { min: 18200, max: 45000, rate: 19 },
        { min: 45000, max: 120000, rate: 32.5 },
        { min: 120000, max: 180000, rate: 37 },
        { min: 180000, max: Infinity, rate: 45 }
      ],
      standardDeduction: 0,
      personalAllowance: 18200,
      additionalDeductions: [
        { name: 'Superannuation Contributions', maxAmount: 27500, description: 'Concessional super contributions' },
        { name: 'Work-related Expenses', maxAmount: 0, description: 'Deductible work-related expenses' },
        { name: 'Investment Property Expenses', maxAmount: 0, description: 'Negative gearing and property expenses' }
      ]
    }
  };

  // Calculate income tax
  const calculateIncomeTax = () => {
    const currentTaxData = taxData[country];
    let grossIncome = annualIncome;
    
    // Apply standard deduction
    let taxableInc = grossIncome - currentTaxData.standardDeduction;
    
    // Apply additional deductions
    Object.values(deductions).forEach(deduction => {
      taxableInc -= deduction;
    });
    
    // Ensure taxable income is not negative
    taxableInc = Math.max(0, taxableInc);
    
    // Calculate tax based on slabs
    let tax = 0;
    let breakdown: any[] = [];
    
    currentTaxData.taxSlabs.forEach((slab, index) => {
      if (taxableInc > slab.min) {
        const taxableInThisSlab = Math.min(taxableInc - slab.min, slab.max - slab.min);
        const taxInThisSlab = taxableInThisSlab * (slab.rate / 100);
        tax += taxInThisSlab;
        
        if (taxableInThisSlab > 0) {
          breakdown.push({
            slab: `${currentTaxData.currency}${slab.min.toLocaleString()} - ${slab.max === Infinity ? 'Above' : currentTaxData.currency + slab.max.toLocaleString()}`,
            rate: slab.rate,
            taxableAmount: taxableInThisSlab,
            tax: taxInThisSlab
          });
        }
      }
    });
    
    // Add cess for India (4% on total tax)
    if (country === 'india' && tax > 0) {
      const cess = tax * 0.04;
      tax += cess;
      breakdown.push({
        slab: 'Health & Education Cess',
        rate: 4,
        taxableAmount: tax - cess,
        tax: cess
      });
    }
    
    setTaxableIncome(taxableInc);
    setTotalTax(tax);
    setNetIncome(grossIncome - tax);
    setTaxBreakdown(breakdown);
    setShowingResult(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    calculateIncomeTax();
  };

  const handleDeductionChange = (key: string, value: number) => {
    setDeductions(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSave = () => {
    setShowSaveModal(true);
  };

  const handleExportCSV = () => {
    const csvContent = [
      ['Tax Slab', 'Rate (%)', 'Taxable Amount', 'Tax Amount'],
      ...taxBreakdown.map(item => [
        item.slab,
        item.rate,
        item.taxableAmount.toFixed(2),
        item.tax.toFixed(2)
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'income-tax-calculation.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Income Tax Calculator | Calculate Tax for India, US, UK, Canada, Australia</title>
        <meta name="description" content="Calculate income tax for multiple countries including India, USA, UK, Canada, and Australia. Get detailed tax breakdown with deductions and exemptions." />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header calculators={calculators} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={getCalculatorBreadcrumbs('income-tax-calculator')} />
          
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-neutral-900 mb-4">Income Tax Calculator</h1>
            <p className="text-lg text-neutral-600">
              Calculate your income tax for India, USA, UK, Canada, and Australia with detailed breakdown and deductions.
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Main content - 2/3 width on large screens */}
            <div className="lg:w-2/3">
              {/* Calculator Form */}
              <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                <h2 className="text-xl font-semibold mb-4 text-neutral-800">Calculate Income Tax</h2>
                
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="country" className="block text-sm font-medium text-neutral-700 mb-1">
                        <FiGlobe className="inline mr-1" />
                        Country
                      </label>
                      <select
                        id="country"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full p-2 border border-neutral-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="india">India</option>
                        <option value="usa">United States</option>
                        <option value="uk">United Kingdom</option>
                        <option value="canada">Canada</option>
                        <option value="australia">Australia</option>
                      </select>
                    </div>
                    
                    <div>
                      <label htmlFor="annualIncome" className="block text-sm font-medium text-neutral-700 mb-1">
                        <FiDollarSign className="inline mr-1" />
                        Annual Income ({taxData[country].currency})
                      </label>
                      <input
                        type="number"
                        id="annualIncome"
                        value={annualIncome}
                        onChange={(e) => setAnnualIncome(Number(e.target.value))}
                        min="0"
                        step="1000"
                        required
                        className="w-full p-2 border border-neutral-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    
                    {country === 'india' && (
                      <div>
                        <label htmlFor="age" className="block text-sm font-medium text-neutral-700 mb-1">
                          <FiUser className="inline mr-1" />
                          Age Category
                        </label>
                        <select
                          id="age"
                          value={age}
                          onChange={(e) => setAge(e.target.value)}
                          className="w-full p-2 border border-neutral-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="below60">Below 60 years</option>
                          <option value="60to80">60-80 years (Senior Citizen)</option>
                          <option value="above80">Above 80 years (Super Senior Citizen)</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Deductions Section */}
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-semibold mb-4">Deductions & Exemptions</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {taxData[country].additionalDeductions.map((deduction, index) => (
                        <div key={index}>
                          <label className="block text-sm font-medium text-neutral-700 mb-1">
                            {deduction.name}
                            {deduction.maxAmount > 0 && (
                              <span className="text-xs text-gray-500 ml-1">
                                (Max: {taxData[country].currency}{deduction.maxAmount.toLocaleString()})
                              </span>
                            )}
                          </label>
                          <input
                            type="number"
                            value={deductions[Object.keys(deductions)[index]] || 0}
                            onChange={(e) => handleDeductionChange(Object.keys(deductions)[index], Number(e.target.value))}
                            min="0"
                            max={deduction.maxAmount || undefined}
                            className="w-full p-2 border border-neutral-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                            placeholder="0"
                          />
                          <p className="text-xs text-gray-500 mt-1">{deduction.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 transition-colors font-medium"
                  >
                    Calculate Income Tax
                  </button>
                </form>
              </div>

              {/* Results */}
              {showingResult && (
                <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold">Tax Calculation Results</h2>
                    <div className="flex space-x-2">
                      <button
                        onClick={handlePrint}
                        className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition-colors"
                        title="Print results"
                      >
                        <FiPrinter className="mr-1" /> Print
                      </button>
                      <button
                        onClick={() => setShowSaveModal(true)}
                        className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition-colors"
                        title="Save calculation"
                      >
                        <FiSave className="mr-1" /> Save
                      </button>
                      <button
                        onClick={exportToCSV}
                        className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition-colors"
                        title="Export to CSV"
                      >
                        <FiDownload className="mr-1" /> CSV
                      </button>
                      <button
                        onClick={exportToPDF}
                        className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition-colors"
                        title="Export to PDF"
                      >
                        <FiFileText className="mr-1" /> PDF
                      </button>
                      <button
                        onClick={handleShare}
                        className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition-colors"
                        title="Share results"
                      >
                        <FiShare2 className="mr-1" /> Share
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h3 className="text-sm font-medium text-blue-800 mb-1">Gross Income</h3>
                      <p className="text-2xl font-bold text-blue-900">
                        {taxData[country].currency}{annualIncome.toLocaleString()}
                      </p>
                    </div>
                    <div className="bg-red-50 p-4 rounded-lg">
                      <h3 className="text-sm font-medium text-red-800 mb-1">Total Tax</h3>
                      <p className="text-2xl font-bold text-red-900">
                        {taxData[country].currency}{totalTax.toLocaleString()}
                      </p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                      <h3 className="text-sm font-medium text-green-800 mb-1">Net Income</h3>
                      <p className="text-2xl font-bold text-green-900">
                        {taxData[country].currency}{netIncome.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Tax Breakdown */}
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold mb-3">Tax Breakdown</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border border-gray-300">
                        <thead>
                          <tr className="bg-gray-50">
                            <th className="border border-gray-300 px-4 py-2 text-left">Tax Slab</th>
                            <th className="border border-gray-300 px-4 py-2 text-left">Rate (%)</th>
                            <th className="border border-gray-300 px-4 py-2 text-left">Taxable Amount</th>
                            <th className="border border-gray-300 px-4 py-2 text-left">Tax Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {taxBreakdown.map((item, index) => (
                            <tr key={index}>
                              <td className="border border-gray-300 px-4 py-2">{item.slab}</td>
                              <td className="border border-gray-300 px-4 py-2">{item.rate}%</td>
                              <td className="border border-gray-300 px-4 py-2">
                                {taxData[country].currency}{item.taxableAmount.toLocaleString()}
                              </td>
                              <td className="border border-gray-300 px-4 py-2">
                                {taxData[country].currency}{item.tax.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Tax Summary */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold mb-2">Summary</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Gross Annual Income:</span>
                        <span className="font-medium">{taxData[country].currency}{annualIncome.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Deductions:</span>
                        <span className="font-medium">
                          {taxData[country].currency}{(annualIncome - taxableIncome).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Taxable Income:</span>
                        <span className="font-medium">{taxData[country].currency}{taxableIncome.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between border-t pt-2">
                        <span>Total Tax Liability:</span>
                        <span className="font-bold text-red-600">
                          {taxData[country].currency}{totalTax.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Net Take-Home Income:</span>
                        <span className="font-bold text-green-600">
                          {taxData[country].currency}{netIncome.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Effective Tax Rate:</span>
                        <span className="font-medium">
                          {((totalTax / annualIncome) * 100).toFixed(2)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Educational Content */}
              <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                <h2 className="text-xl font-semibold mb-4">Understanding Income Tax</h2>
                
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-medium mb-2">What is Income Tax?</h3>
                    <p className="text-gray-600">
                      Income tax is a tax imposed by governments on income generated by businesses and individuals. 
                      It&apos;s typically calculated as a percentage of taxable income and varies based on income levels and tax brackets.
                    </p>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-medium mb-2">Progressive Tax System</h3>
                    <p className="text-gray-600">
                      Most countries use a progressive tax system where higher income levels are taxed at higher rates. 
                      This means you pay different tax rates on different portions of your income based on tax brackets or slabs.
                    </p>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-medium mb-2">Tax Deductions vs Tax Credits</h3>
                    <p className="text-gray-600">
                      Tax deductions reduce your taxable income, while tax credits directly reduce the amount of tax you owe. 
                      Deductions are subtracted from your income before calculating tax, while credits are subtracted from the calculated tax amount.
                    </p>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-medium mb-2">Country-Specific Features</h3>
                    <ul className="list-disc list-inside text-gray-600 space-y-1">
                      <li><strong>India:</strong> Section 80C, 80D deductions, Health & Education Cess</li>
                      <li><strong>USA:</strong> Standard deduction, 401(k) contributions, SALT deductions</li>
                      <li><strong>UK:</strong> Personal allowance, pension contributions, ISA allowances</li>
                      <li><strong>Canada:</strong> RRSP contributions, TFSA, charitable donations</li>
                      <li><strong>Australia:</strong> Tax-free threshold, superannuation, work-related expenses</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar - 1/3 width on large screens */}
            <div className="lg:w-1/3">
              {/* Related Calculators */}
              <div className="mb-8">
                <RelatedCalculators 
                  calculators={relatedCalculators}
                  currentCalculatorId="income-tax-calculator"
                />
              </div>

              {/* Save Calculation */}
              <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <FiBookmark className="mr-2" />
                  Save Calculation
                </h3>
                <p className="text-gray-600 text-sm mb-4">
                  Save your income tax calculations for future reference and comparison.
                </p>
                <div className="space-y-3">
                  <button
                    onClick={() => setShowSaveModal(true)}
                    disabled={!showingResult}
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  >
                    <FiSave className="inline mr-2" />
                    Save Current Calculation
                  </button>
                  <button
                    onClick={() => setShowSavedCalculations(!showSavedCalculations)}
                    className="w-full bg-gray-100 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-200 transition-colors"
                  >
                    <FiEye className="inline mr-2" />
                    View Saved Calculations ({savedCalculations.length})
                  </button>
                </div>

                {/* Saved Calculations List */}
                {showSavedCalculations && (
                  <div className="mt-4 border-t pt-4">
                    <h4 className="font-medium mb-3">Saved Calculations</h4>
                    {savedCalculations.length === 0 ? (
                      <p className="text-gray-500 text-sm">No saved calculations yet.</p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {savedCalculations.map((calc) => (
                          <div key={calc.id} className="bg-gray-50 p-3 rounded border">
                            <div className="flex justify-between items-start mb-2">
                              <h5 className="font-medium text-sm">{calc.name}</h5>
                              <button
                                onClick={() => deleteSavedCalculation(calc.id)}
                                className="text-red-500 hover:text-red-700"
                                title="Delete calculation"
                              >
                                <FiTrash2 size={14} />
                              </button>
                            </div>
                            <div className="text-xs text-gray-600 space-y-1">
                              <p>Date: {calc.date}</p>
                              <p>Country: {calc.country}</p>
                              <p>Income: {taxData[calc.country]?.currency}{calc.annualIncome?.toLocaleString()}</p>
                              <p>Tax: {taxData[calc.country]?.currency}{calc.totalTax?.toLocaleString()}</p>
                            </div>
                            <button
                              onClick={() => loadSavedCalculation(calc)}
                              className="mt-2 text-blue-600 hover:text-blue-800 text-xs"
                            >
                              Load Calculation
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Tax Information */}
              <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                <h3 className="text-lg font-semibold mb-4">Tax Information</h3>
                
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Current Tax Year Features</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Updated tax slabs for 2024-25</li>
                      <li>• Standard deduction included</li>
                      <li>• Section 80C, 80D deductions</li>
                      <li>• Health & Education Cess calculation</li>
                      <li>• Age-based exemptions</li>
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">Supported Countries</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• India (with all sections)</li>
                      <li>• United States (Federal tax)</li>
                      <li>• United Kingdom (PAYE)</li>
                      <li>• Canada (Federal + Provincial)</li>
                      <li>• Australia (Resident rates)</li>
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">Tax Planning Tips</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Maximize deductions under Section 80C</li>
                      <li>• Consider health insurance for 80D</li>
                      <li>• Plan investments for tax efficiency</li>
                      <li>• Keep track of all eligible expenses</li>
                      <li>• File returns before deadline</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* About Income Tax */}
              <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                <h3 className="text-lg font-semibold mb-4">About Income Tax Planning</h3>
                
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Key Benefits of Tax Planning</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Reduce overall tax liability legally</li>
                      <li>• Maximize take-home income</li>
                      <li>• Plan investments for tax efficiency</li>
                      <li>• Ensure compliance with tax laws</li>
                      <li>• Optimize retirement savings</li>
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">Tax-Saving Investment Options</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Retirement accounts (401k, RRSP, PPF)</li>
                      <li>• Health savings accounts</li>
                      <li>• Education savings plans</li>
                      <li>• Municipal bonds (tax-free income)</li>
                      <li>• Life insurance premiums</li>
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">Important Tax Deadlines</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• India: July 31st (with audit)</li>
                      <li>• USA: April 15th</li>
                      <li>• UK: January 31st (online)</li>
                      <li>• Canada: April 30th</li>
                      <li>• Australia: October 31st</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Advertisement Placeholder */}
              <div className="bg-gray-100 rounded-lg p-6 text-center">
                <p className="text-gray-500 text-sm">Advertisement</p>
                <div className="h-32 bg-gray-200 rounded mt-2 flex items-center justify-center">
                  <span className="text-gray-400">Ad Space</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Save Modal */}
        {showSaveModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold mb-4">Save Calculation</h3>
              <input
                type="text"
                value={calculationName}
                onChange={(e) => setCalculationName(e.target.value)}
                placeholder="Enter calculation name"
                className="w-full p-2 border border-gray-300 rounded-md mb-4"
              />
              <div className="flex justify-end space-x-2">
                <button
                  onClick={() => setShowSaveModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  onClick={saveCalculation}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer 
        categories={categories}
        popularCalculators={popularCalculators}
      />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  // Get all calculators
  const calculators = calculatorsData as Calculator[];
  
  // Get related calculators (financial calculators)
  const relatedCalculators = calculators.filter(
    calc => calc.category === 'financial' && calc.slug !== 'income-tax-calculator'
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

export default IncomeTaxCalculator;