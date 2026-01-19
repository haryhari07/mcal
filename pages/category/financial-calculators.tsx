import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { FiHome, FiChevronRight, FiDollarSign, FiPercent, FiTrendingUp, FiCreditCard, FiPieChart, FiBookmark } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import RelatedCalculators from '../../components/RelatedCalculators';
import Breadcrumb from '../../components/Breadcrumb';
import { Calculator, CategoryInfo } from '../../types';

interface FinancialCalculatorsProps {
  calculators: Calculator[];
  categories: CategoryInfo[];
  popularCalculators: Calculator[];
}

export default function FinancialCalculators({ calculators, categories, popularCalculators }: FinancialCalculatorsProps) {
  // Filter calculators to only show financial ones
  const financialCalculators = calculators.filter(calc => calc.category === 'financial');

  // Group calculators by type
  const investmentCalculators = financialCalculators.filter(calc => 
    calc.tags.some(tag => ['investment', 'compound', 'interest', 'retirement', '401k'].includes(tag)) &&
    calc.slug !== 'loan-vs-investment-calculator'
  );
  
  const mortgageCalculators = financialCalculators.filter(calc => 
    calc.tags.some(tag => ['mortgage', 'loan', 'home', 'debt'].includes(tag))
  );
  
  const taxCalculators = financialCalculators.filter(calc => 
    calc.tags.some(tag => ['tax', 'income'].includes(tag))
  );
  
  const currencyCalculators = financialCalculators.filter(calc => 
    calc.tags.some(tag => ['currency', 'international', 'inflation', 'economics'].includes(tag))
  );
  
  const otherFinancialCalculators = financialCalculators.filter(calc => 
    !calc.tags.some(tag => 
      ['investment', 'compound', 'interest', 'retirement', '401k', 'mortgage', 'loan', 'home', 'debt', 'tax', 'income', 'currency', 'international', 'inflation', 'economics'].includes(tag)
    )
  );

  // Define related calculators for sidebar - filter from actual calculator data
  const relatedCalculatorSlugs = [
    'compound-interest-calculator', 'mortgage-calculator', 'loan-calculator', 
    'retirement-calculator', 'investment-calculator', 'tax-calculator'
  ];
  const relatedCalculators = calculators.filter(calc => 
    relatedCalculatorSlugs.includes(calc.slug)
  ).slice(0, 6);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Financial Calculators | Modern Calculator</title>
        <meta name="description" content="Free online financial calculators for mortgage, investment, retirement, loan, and more." />
        <meta name="keywords" content="financial calculator, mortgage calculator, investment calculator, compound interest, retirement calculator" />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header calculators={calculators} />

      <main className="flex-grow pt-24 pb-16">
        {/* Hero Section - Full Width */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-16 mb-8">
          <div className="container-custom">
            <div className="text-center px-4">
              <h1 className="text-4xl font-bold mb-4">Financial Calculators</h1>
              <p className="text-xl max-w-3xl mx-auto">
                Free online financial calculators to help you make informed decisions about investments, 
                mortgages, loans, retirement planning, and more.
              </p>
            </div>
          </div>
        </div>

        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb 
            items={[
              { label: 'Financial Calculators', isActive: true }
            ]} 
          />

          {/* Calculators Grid */}
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Main Content Area - 2/3 width on large screens */}
            <div className="w-full lg:w-2/3">
              {/* Investment Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiTrendingUp className="mr-2 text-primary" /> Investment Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {investmentCalculators.length > 0 ? (
                    investmentCalculators.map(calc => (
                      <Link 
                        href={`/calculator/${calc.slug}`} 
                        key={calc.id}
                        className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 border border-gray-200"
                      >
                        <h3 className="text-lg font-semibold mb-2">{calc.title}</h3>
                        <p className="text-gray-600 mb-4">{calc.shortDescription}</p>
                        <div className="flex items-center text-primary">
                          <span>Calculate Now</span>
                          <FiChevronRight className="ml-1" />
                        </div>
                      </Link>
                    ))
                  ) : (
                    <>
                      {/* Compound Interest Calculator */}
                      <Link 
                        href="/calculator/compound-interest-calculator" 
                        className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 border border-gray-200"
                      >
                        <h3 className="text-lg font-semibold mb-2">Compound Interest Calculator</h3>
                        <p className="text-gray-600 mb-4">
                          Calculate how your investments will grow over time with compound interest.
                        </p>
                        <div className="flex items-center text-primary">
                          <span>Calculate Now</span>
                          <FiChevronRight className="ml-1" />
                        </div>
                      </Link>
                      
                      {/* Retirement Calculator */}
                      <Link 
                        href="#" 
                        className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 border border-gray-200"
                      >
                        <h3 className="text-lg font-semibold mb-2">Retirement Calculator</h3>
                        <p className="text-gray-600 mb-4">
                          Plan for your retirement by calculating how much you need to save.
                        </p>
                        <div className="flex items-center text-primary">
                          <span>Coming Soon</span>
                        </div>
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {/* Mortgage & Loan Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiHome className="mr-2 text-primary" /> Mortgage & Loan Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {mortgageCalculators.length > 0 ? (
                    mortgageCalculators.map(calc => (
                      <Link 
                        href={`/calculator/${calc.slug}`} 
                        key={calc.id}
                        className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 border border-gray-200"
                      >
                        <h3 className="text-lg font-semibold mb-2">{calc.title}</h3>
                        <p className="text-gray-600 mb-4">{calc.shortDescription}</p>
                        <div className="flex items-center text-primary">
                          <span>Calculate Now</span>
                          <FiChevronRight className="ml-1" />
                        </div>
                      </Link>
                    ))
                  ) : (
                    <p className="text-gray-500 italic">No mortgage calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Tax Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiPercent className="mr-2 text-primary" /> Tax Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {taxCalculators.length > 0 ? (
                    taxCalculators.map(calc => (
                      <Link 
                        href={`/calculator/${calc.slug}`} 
                        key={calc.id}
                        className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 border border-gray-200"
                      >
                        <h3 className="text-lg font-semibold mb-2">{calc.title}</h3>
                        <p className="text-gray-600 mb-4">{calc.shortDescription}</p>
                        <div className="flex items-center text-primary">
                          <span>Calculate Now</span>
                          <FiChevronRight className="ml-1" />
                        </div>
                      </Link>
                    ))
                  ) : (
                    <p className="text-gray-500 italic">No tax calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Currency & Inflation Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiCreditCard className="mr-2 text-primary" /> Currency & Inflation Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {currencyCalculators.length > 0 ? (
                    currencyCalculators.map(calc => (
                      <Link 
                        href={`/calculator/${calc.slug}`} 
                        key={calc.id}
                        className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 border border-gray-200"
                      >
                        <h3 className="text-lg font-semibold mb-2">{calc.title}</h3>
                        <p className="text-gray-600 mb-4">{calc.shortDescription}</p>
                        <div className="flex items-center text-primary">
                          <span>Calculate Now</span>
                          <FiChevronRight className="ml-1" />
                        </div>
                      </Link>
                    ))
                  ) : (
                    <p className="text-gray-500 italic">No currency calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Other Financial Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiDollarSign className="mr-2 text-primary" /> Other Financial Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {otherFinancialCalculators.length > 0 ? (
                    otherFinancialCalculators.map(calc => (
                      <Link 
                        href={`/calculator/${calc.slug}`} 
                        key={calc.id}
                        className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 border border-gray-200"
                      >
                        <h3 className="text-lg font-semibold mb-2">{calc.title}</h3>
                        <p className="text-gray-600 mb-4">{calc.shortDescription}</p>
                        <div className="flex items-center text-primary">
                          <span>Calculate Now</span>
                          <FiChevronRight className="ml-1" />
                        </div>
                      </Link>
                    ))
                  ) : (
                    <p className="text-gray-500 italic">No other financial calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Educational Content */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-semibold mb-4">Financial Education</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-3 flex items-center">
                      <FiTrendingUp className="mr-2 text-primary" /> Investment Basics
                    </h3>
                    <p className="text-gray-600">
                      Understanding investment fundamentals is crucial for building wealth. 
                      Learn about different investment vehicles, risk management, and how 
                      to create a diversified portfolio.
                    </p>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold mb-3 flex items-center">
                      <FiPercent className="mr-2 text-primary" /> Interest & Compound Growth
                    </h3>
                    <p className="text-gray-600">
                      The power of compound interest can significantly impact your financial future. 
                      Learn how your money can grow exponentially over time when returns are reinvested.
                    </p>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold mb-3 flex items-center">
                      <FiPieChart className="mr-2 text-primary" /> Budgeting & Saving
                    </h3>
                    <p className="text-gray-600">
                      Creating a budget and establishing savings habits are the foundation of 
                      financial health. Discover strategies to manage your income, reduce expenses, 
                      and build emergency funds.
                    </p>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold mb-3 flex items-center">
                      <FiCreditCard className="mr-2 text-primary" /> Debt Management
                    </h3>
                    <p className="text-gray-600">
                      Learn effective strategies for managing and reducing debt. Understand 
                      how to prioritize debt repayment and avoid common pitfalls that can 
                      lead to financial stress.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar - 1/3 width on large screens */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 mb-6">
                  <RelatedCalculators 
                    calculators={relatedCalculators} 
                    currentCalculatorId="financial-calculators" 
                  />
                </div>

                {/* Save Calculation */}
                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 mb-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Save Favorites</h3>
                    <button 
                      className="flex items-center text-sm text-blue-600 hover:text-blue-800"
                    >
                      <FiBookmark className="mr-1" /> Save
                    </button>
                  </div>
                  <p className="text-sm text-gray-600 mt-2">
                    Save your favorite calculators to access them quickly in the future.
                  </p>
                </div>

                {/* Advertisement */}
                <div className="bg-neutral-100 rounded-lg p-6 border border-dashed border-neutral-300 flex items-center justify-center mb-6">
                  <p className="text-neutral-500 text-center">Advertisement Placeholder</p>
                </div>

                {/* Financial Tips */}
                <div className="bg-gradient-to-r from-blue-500 to-blue-700 rounded-lg shadow-md p-6 text-white">
                  <h3 className="text-lg font-semibold mb-2">Financial Tips</h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>Start investing early to maximize compound growth</span>
                    </li>
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>Build an emergency fund covering 3-6 months of expenses</span>
                    </li>
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>Pay off high-interest debt before focusing on investments</span>
                    </li>
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>Diversify your investment portfolio to manage risk</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* SEO Content Section */}
          <div className="mt-12 bg-white rounded-lg shadow-md p-8">
            <div className="prose max-w-none">
              <h2 className="text-2xl font-bold mb-6">Why Use Our Financial Calculators?</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                <div>
                  <h3 className="text-xl font-semibold mb-3">Accurate Financial Planning</h3>
                  <p className="text-gray-600 mb-4">
                    Our comprehensive suite of financial calculators helps you make informed decisions 
                    about your money. Whether you&apos;re planning for retirement, calculating mortgage payments, 
                    or analyzing investment returns, our tools provide accurate results based on proven 
                    financial formulas.
                  </p>
                </div>
                
                <div>
                  <h3 className="text-xl font-semibold mb-3">Easy to Use</h3>
                  <p className="text-gray-600 mb-4">
                    All our financial calculators are designed with simplicity in mind. Simply enter 
                    your values, and get instant results with detailed breakdowns and explanations. 
                    No complex financial knowledge required.
                  </p>
                </div>
              </div>

              <h3 className="text-xl font-semibold mb-4">Popular Financial Calculations</h3>
              <ul className="list-disc list-inside space-y-2 text-gray-600 mb-6">
                <li><strong>Compound Interest:</strong> Calculate how your investments grow over time</li>
                <li><strong>Mortgage Payments:</strong> Determine monthly payments and total interest</li>
                <li><strong>Retirement Planning:</strong> Plan how much you need to save for retirement</li>
                <li><strong>Loan Calculations:</strong> Compare different loan options and terms</li>
                <li><strong>Investment Returns:</strong> Analyze potential returns on various investments</li>
                <li><strong>Tax Planning:</strong> Estimate your tax obligations and plan accordingly</li>
              </ul>

              <h3 className="text-xl font-semibold mb-4">Financial Planning Tips</h3>
              <div className="bg-blue-50 p-6 rounded-lg">
                <ul className="space-y-3 text-gray-700">
                  <li className="flex items-start">
                    <span className="font-semibold mr-2">1.</span>
                    <span><strong>Start Early:</strong> The earlier you start saving and investing, the more time compound interest has to work in your favor.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="font-semibold mr-2">2.</span>
                    <span><strong>Emergency Fund:</strong> Build an emergency fund covering 3-6 months of living expenses before focusing on investments.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="font-semibold mr-2">3.</span>
                    <span><strong>Diversify:</strong> Don&apos;t put all your eggs in one basket. Diversify your investments across different asset classes.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="font-semibold mr-2">4.</span>
                    <span><strong>Regular Reviews:</strong> Review and adjust your financial plan regularly as your circumstances change.</span>
                  </li>
                </ul>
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
    </div>
  );
}

export async function getStaticProps() {
  // Import calculators data
  const calculatorsData = require('../../data/calculators.json');
  const { Calculator } = require('../../types');
  
  // Import categories
  const { getCategoriesWithCounts } = require('../../utils/categories');
  
  // Type assert the data
  const typedCalculators = calculatorsData as Calculator[];
  
  // Get popular calculators (top 5 by popularity score)
  const popularCalculators = [...typedCalculators]
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .slice(0, 5);
  
  return {
    props: {
      calculators: typedCalculators,
      categories: getCategoriesWithCounts(typedCalculators),
      popularCalculators,
    },
  };
}