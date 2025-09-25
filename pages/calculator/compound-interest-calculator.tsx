import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticProps } from 'next';
import { FiHome, FiChevronRight, FiPrinter, FiSave, FiShare2, FiBookmark, FiTarget, FiDollarSign, FiPercent, FiCalendar } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import RelatedCalculators from '../../components/RelatedCalculators';
import CompoundChart from '../../components/CompoundChart';
import { Calculator } from '../../types';
import calculatorsData from '../../data/calculators.json';
import { getCategoriesWithCounts } from '../../utils/categories';
import { getPopularCalculators } from '../../utils/search';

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
    let yearlyResults = [];
    let currentAmount = P;
    let totalContrib = 0;
    
    for (let year = 1; year <= t; year++) {
      // For each year, calculate compound interest
      for (let period = 1; period <= n; period++) {
        // Interest for this period
        currentAmount = currentAmount * (1 + r/n);
        
        // Add contributions for this year based on contribution frequency
        if (contributionFrequency !== 'none' && PMT > 0) {
          const contributionsThisPeriod = (contributionPeriods / n);
          for (let i = 0; i < contributionsThisPeriod; i++) {
            currentAmount += PMT;
            totalContrib += PMT;
          }
        }
      }
      
      yearlyResults.push({
        year,
        amount: currentAmount,
        contributions: year === 1 ? P + totalContrib : totalContrib - yearlyResults[year-2]?.contributions || 0,
        interest: year === 1 ? currentAmount - P - totalContrib : currentAmount - yearlyResults[year-2]?.amount - (totalContrib - yearlyResults[year-2]?.contributions || 0)
      });
    }
    
    setYearlyData(yearlyResults);
    setFinalAmount(currentAmount);
    setTotalContributions(P + totalContrib);
    setTotalInterest(currentAmount - P - totalContrib);
    setShowingResult(true);
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    calculateCompoundInterest();
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Head>
        <title>Compound Interest Calculator | Financial Tools</title>
        <meta name="description" content="Calculate compound interest with our easy-to-use calculator. See how your investments grow over time with different compounding frequencies." />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header />

      <main className="flex-grow container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center text-sm text-gray-600 mb-6">
          <Link href="/" className="flex items-center hover:text-blue-600">
            <FiHome className="mr-1" /> Home
          </Link>
          <FiChevronRight className="mx-2" />
          <Link href="/calculator" className="hover:text-blue-600">
            Calculators
          </Link>
          <FiChevronRight className="mx-2" />
          <span className="text-gray-800">Compound Interest Calculator</span>
        </div>

        <h1 className="text-3xl font-bold mb-6">Compound Interest Calculator</h1>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Main content - 2/3 width on large screens */}
          <div className="lg:w-2/3">
            {/* Calculator Form */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
              <h2 className="text-xl font-semibold mb-4">Calculate Compound Interest</h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="principal" className="block text-sm font-medium text-gray-700 mb-1">
                      Initial Investment ($)
                    </label>
                    <input
                      type="number"
                      id="principal"
                      value={principal}
                      onChange={(e) => setPrincipal(Number(e.target.value))}
                      min="1"
                      step="any"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="rate" className="block text-sm font-medium text-gray-700 mb-1">
                      Annual Interest Rate (%)
                    </label>
                    <input
                      type="number"
                      id="rate"
                      value={rate}
                      onChange={(e) => setRate(Number(e.target.value))}
                      min="0.01"
                      step="0.01"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="time" className="block text-sm font-medium text-gray-700 mb-1">
                      Time Period (years)
                    </label>
                    <input
                      type="number"
                      id="time"
                      value={time}
                      onChange={(e) => setTime(Number(e.target.value))}
                      min="1"
                      max="50"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="compoundFrequency" className="block text-sm font-medium text-gray-700 mb-1">
                      Compound Frequency
                    </label>
                    <select
                      id="compoundFrequency"
                      value={compoundFrequency}
                      onChange={(e) => setCompoundFrequency(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="annually">Annually</option>
                      <option value="semi-annually">Semi-Annually</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="monthly">Monthly</option>
                      <option value="daily">Daily</option>
                    </select>
                  </div>
                  
                  <div>
                    <label htmlFor="additionalContribution" className="block text-sm font-medium text-gray-700 mb-1">
                      Additional Contribution ($)
                    </label>
                    <input
                      type="number"
                      id="additionalContribution"
                      value={additionalContribution}
                      onChange={(e) => setAdditionalContribution(Number(e.target.value))}
                      min="0"
                      step="any"
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="contributionFrequency" className="block text-sm font-medium text-gray-700 mb-1">
                      Contribution Frequency
                    </label>
                    <select
                      id="contributionFrequency"
                      value={contributionFrequency}
                      onChange={(e) => setContributionFrequency(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="semi-annually">Semi-Annually</option>
                      <option value="annually">Annually</option>
                      <option value="none">None</option>
                    </select>
                  </div>
                </div>
                
                <div className="flex justify-center">
                  <button
                    type="submit"
                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  >
                    Calculate
                  </button>
                </div>
              </form>
            </div>

            {/* Results Section */}
            {showingResult && (
              <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                <h2 className="text-xl font-semibold mb-4 flex items-center">
                  <FiTarget className="mr-2" /> Compound Interest Results
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-gray-500">Final Amount</h3>
                    <p className="text-2xl font-bold text-blue-600">${finalAmount.toFixed(2)}</p>
                  </div>
                  
                  <div className="bg-green-50 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-gray-500">Total Contributions</h3>
                    <p className="text-2xl font-bold text-green-600">${totalContributions.toFixed(2)}</p>
                  </div>
                  
                  <div className="bg-purple-50 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-gray-500">Total Interest Earned</h3>
                    <p className="text-2xl font-bold text-purple-600">${totalInterest.toFixed(2)}</p>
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
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${data.amount.toFixed(2)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${data.contributions.toFixed(2)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${data.interest.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex space-x-4 mt-6">
                  <button
                    onClick={() => window.print()}
                    className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                  >
                    <FiPrinter className="mr-1" /> Print
                  </button>
                  <button
                    onClick={() => alert('Calculation saved!')}
                    className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                  >
                    <FiSave className="mr-1" /> Save
                  </button>
                  <button
                    onClick={() => alert('Sharing link copied!')}
                    className="flex items-center text-sm text-neutral-600 hover:text-primary transition-colors"
                  >
                    <FiShare2 className="mr-1" /> Share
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
                    Compound interest is the interest on a loan or deposit calculated based on both the initial principal and the accumulated interest from previous periods. It's often described as "interest on interest" and is the reason why saving and investing early is so powerful.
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
                  <p className="text-gray-600 mt-2">
                    Where:
                  </p>
                  <ul className="list-disc list-inside text-gray-600 ml-4">
                    <li>A = Final amount</li>
                    <li>P = Principal (initial investment)</li>
                    <li>r = Annual interest rate (decimal)</li>
                    <li>n = Number of times interest is compounded per year</li>
                    <li>t = Time in years</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="text-lg font-medium mb-2">The Power of Compound Interest</h3>
                  <p className="text-gray-600">
                    Compound interest has a snowball effect. As your investment generates earnings, those earnings generate more earnings. Over time, this can lead to significant growth of your initial investment, especially with higher interest rates and longer time periods.
                  </p>
                </div>
                
                <div>
                  <h3 className="text-lg font-medium mb-2">Compounding Frequency</h3>
                  <p className="text-gray-600">
                    The more frequently interest is compounded, the more your money will grow. Common compounding frequencies include annually, semi-annually, quarterly, monthly, and daily. The difference between these frequencies becomes more significant with higher interest rates and longer time periods.
                  </p>
                </div>
                
                <div>
                  <h3 className="text-lg font-medium mb-2">The Rule of 72</h3>
                  <p className="text-gray-600">
                    The Rule of 72 is a simple way to determine how long an investment will take to double given a fixed annual rate of interest. Divide 72 by the annual rate of return to get the approximate number of years it will take for the investment to double.
                  </p>
                  <p className="text-gray-600 mt-2">
                    For example, if you have an investment that earns 8% per year, it will take approximately 72 ÷ 8 = 9 years to double your money.
                  </p>
                </div>
              </div>
            </div>


          </div>

          {/* Sidebar - 1/3 width on large screens */}
          <div className="lg:w-1/3">
            {/* Related Calculators */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
              <h2 className="text-xl font-semibold mb-4">Related Calculators</h2>
              <RelatedCalculators calculators={relatedCalculators} />
            </div>

            {/* Save Calculation */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
              <h2 className="text-xl font-semibold mb-4">Save Calculation</h2>
              <p className="text-gray-600 mb-4">
                Bookmark this calculation for future reference.
              </p>
              <button className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 w-full justify-center">
                <FiBookmark className="mr-2" /> Bookmark
              </button>
            </div>

            {/* Advertisement */}
            <div className="bg-gradient-to-r from-green-500 to-blue-600 rounded-lg shadow-md p-6 mb-8 text-white">
              <h2 className="text-xl font-semibold mb-2">Investment Planning Tools</h2>
              <p className="mb-4">
                Take your financial planning to the next level with our premium investment tools and resources.
              </p>
              <ul className="mb-4 space-y-2">
                <li className="flex items-start">
                  <span className="text-green-200 mr-2">✓</span> Personalized investment strategies
                </li>
                <li className="flex items-start">
                  <span className="text-green-200 mr-2">✓</span> Retirement planning calculators
                </li>
                <li className="flex items-start">
                  <span className="text-green-200 mr-2">✓</span> Portfolio optimization tools
                </li>
              </ul>
              <button className="bg-white text-blue-600 px-4 py-2 rounded-md font-medium hover:bg-blue-50 w-full">
                Learn More
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  // Get all calculators
  const calculators = calculatorsData;
  
  // Get related calculators (financial calculators)
  const relatedCalculators = calculatorsData.filter(
    calc => calc.category === 'Financial' && calc.slug !== 'compound-calculator'
  ).slice(0, 5);
  
  // Get categories with counts
  const categories = getCategoriesWithCounts(calculatorsData);
  
  // Get popular calculators
  const popularCalculators = getPopularCalculators(calculatorsData, 5);
  
  return {
    props: {
      calculators,
      relatedCalculators,
      categories,
      popularCalculators,
    },
    revalidate: 3600, // Revalidate every hour
  };
};

export default CompoundCalculator;