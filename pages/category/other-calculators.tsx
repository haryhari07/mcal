import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { FiHome, FiChevronRight, FiTool, FiClock, FiCalendar, FiBookmark, FiRefreshCw, FiSettings, FiHeart, FiBriefcase, FiCpu } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import Breadcrumb from '../../components/Breadcrumb';
import { Calculator, CategoryInfo } from '../../types';

interface OtherCalculatorsProps {
  calculators: Calculator[];
  categories: CategoryInfo[];
  popularCalculators: Calculator[];
}

export default function OtherCalculators({ calculators, categories, popularCalculators }: OtherCalculatorsProps) {
  // Filter calculators to only show other ones
  const otherCalculators = calculators.filter(calc => 
    calc.category === 'other'
  );

  // Group calculators by type
  const conversionCalculators = otherCalculators.filter(calc => 
    calc.tags.some(tag => ['conversion', 'unit', 'measurement', 'temperature', 'length', 'weight', 'volume', 'area', 'speed', 'currency'].includes(tag)) ||
    ['unit-converter', 'currency-converter', 'temperature-converter', 'length-converter', 'weight-converter', 'volume-converter', 'area-converter', 'speed-converter'].includes(calc.slug)
  );
  
  const utilityCalculators = otherCalculators.filter(calc => 
    calc.tags.some(tag => ['utility', 'date', 'time', 'age', 'bill', 'split', 'gas', 'mileage', 'square', 'footage'].includes(tag)) ||
    ['age-calculator', 'tip-calculator', 'time-calculator', 'gas-mileage-calculator', 'square-footage-calculator', 'bill-splitter'].includes(calc.slug)
  );
  
  const lifestyleCalculators = otherCalculators.filter(calc => 
    calc.tags.some(tag => ['fun', 'love', 'compatibility', 'entertainment', 'novelty', 'random', 'generator', 'construction', 'concrete', 'building', 'security', 'password', 'design', 'color'].includes(tag)) ||
    ['love-calculator', 'random-number-generator', 'concrete-calculator', 'password-generator', 'color-code-converter'].includes(calc.slug)
  );
  
  const businessCalculators = otherCalculators.filter(calc => 
    calc.tags.some(tag => ['business', 'tax', 'gst', 'vat', 'invoice', 'billing', 'markup', 'discount', 'pricing', 'project', 'estimation', 'planning', 'management', 'break-even', 'profit', 'cost', 'analysis', 'startup', 'retail', 'wholesale'].includes(tag)) ||
    ['gst-calculator', 'invoice-calculator', 'project-time-estimator', 'break-even-calculator', 'markup-calculator'].includes(calc.slug)
  );
  
  const scientificCalculators = otherCalculators.filter(calc => 
    calc.tags.some(tag => ['scientific', 'engineering', 'physics', 'formula', 'force', 'motion', 'energy', 'velocity', 'material', 'electrical', 'voltage', 'current', 'resistance', 'power', 'circuit', 'fluid', 'mechanics', 'flow', 'pressure', 'pipe', 'dynamics', 'heat', 'transfer', 'thermal', 'conductivity'].includes(tag)) ||
    ['scientific-unit-converter', 'physics-calculator', 'material-cost-calculator', 'electrical-calculator', 'fluid-mechanics-calculator', 'heat-transfer-calculator'].includes(calc.slug)
  );
  
  const miscCalculators = otherCalculators.filter(calc => 
    !calc.tags.some(tag => 
      ['conversion', 'unit', 'measurement', 'temperature', 'length', 'weight', 'volume', 'area', 'speed', 'currency',
       'utility', 'date', 'time', 'age', 'bill', 'split', 'gas', 'mileage', 'square', 'footage',
       'fun', 'love', 'compatibility', 'entertainment', 'novelty', 'random', 'generator', 'construction', 'concrete', 'building', 'security', 'password', 'design', 'color',
       'business', 'tax', 'gst', 'vat', 'invoice', 'billing', 'markup', 'discount', 'pricing', 'project', 'estimation', 'planning', 'management', 'break-even', 'profit', 'cost', 'analysis', 'startup', 'retail', 'wholesale',
       'scientific', 'engineering', 'physics', 'formula', 'force', 'motion', 'energy', 'velocity', 'material', 'electrical', 'voltage', 'current', 'resistance', 'power', 'circuit', 'fluid', 'mechanics', 'flow', 'pressure', 'pipe', 'dynamics', 'heat', 'transfer', 'thermal', 'conductivity'].includes(tag)
    ) &&
    !['unit-converter', 'currency-converter', 'temperature-converter', 'length-converter', 'weight-converter', 'volume-converter', 'area-converter', 'speed-converter',
      'age-calculator', 'tip-calculator', 'time-calculator', 'gas-mileage-calculator', 'square-footage-calculator', 'bill-splitter',
      'love-calculator', 'random-number-generator', 'concrete-calculator', 'password-generator', 'color-code-converter',
      'gst-calculator', 'invoice-calculator', 'project-time-estimator', 'break-even-calculator', 'markup-calculator',
      'scientific-unit-converter', 'physics-calculator', 'material-cost-calculator', 'electrical-calculator', 'fluid-mechanics-calculator', 'heat-transfer-calculator'].includes(calc.slug)
  );

  // Define related calculators for sidebar - filter from actual calculator data
  const relatedCalculatorSlugs = [
    'age-calculator', 'unit-converter', 'temperature-converter', 
    'gas-mileage-calculator', 'tip-calculator', 'love-calculator',
    'gst-calculator', 'scientific-unit-converter'
  ];
  const relatedCalculators = calculators.filter(calc => 
    relatedCalculatorSlugs.includes(calc.slug)
  ).slice(0, 6);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Other Calculators | Modern Calculator</title>
        <meta name="description" content="Free online utility calculators for date, time, conversions, and more." />
        <meta name="keywords" content="utility calculator, date calculator, time calculator, conversion calculator" />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header calculators={calculators} />

      <main className="flex-grow pt-24 pb-16">
        {/* Hero Section - Full Width */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-16 mb-8">
          <div className="container-custom">
            <div className="text-center px-4">
              <h1 className="text-4xl font-bold mb-4">Other Calculators</h1>
              <p className="text-xl max-w-3xl mx-auto">
                Discover specialized calculators for conversions, utility tools, lifestyle needs, 
                business calculations, and scientific applications.
              </p>
            </div>
          </div>
        </div>

        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb 
            items={[
              { label: 'Other Calculators', isActive: true }
            ]} 
          />

          {/* Calculators Grid */}
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Main Content Area - 2/3 width on large screens */}
            <div className="w-full lg:w-2/3">
              {/* Conversions & Units */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiRefreshCw className="mr-2 text-primary" /> Conversions & Units
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {conversionCalculators.length > 0 ? (
                    conversionCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No conversion calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Utility Tools / Daily Life */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiSettings className="mr-2 text-primary" /> Utility Tools / Daily Life
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {utilityCalculators.length > 0 ? (
                    utilityCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No utility calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Lifestyle / Fun / Misc */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiHeart className="mr-2 text-primary" /> Lifestyle / Fun / Misc
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {lifestyleCalculators.length > 0 ? (
                    lifestyleCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No lifestyle calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Business / Work Tools */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiBriefcase className="mr-2 text-primary" /> Business / Work Tools
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {businessCalculators.length > 0 ? (
                    businessCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No business calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Scientific / Engineering Tools */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiCpu className="mr-2 text-primary" /> Scientific / Engineering Tools
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {scientificCalculators.length > 0 ? (
                    scientificCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No scientific calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Miscellaneous Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiCalendar className="mr-2 text-primary" /> Miscellaneous Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {miscCalculators.length > 0 ? (
                    miscCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No miscellaneous calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Educational Section */}
              <div className="bg-gray-50 rounded-lg p-6 mb-12 border border-gray-200">
                <h2 className="text-2xl font-bold mb-4">Why Use Our Utility Calculators?</h2>
                <p className="mb-4">
                  Our utility calculators are designed to help you with everyday tasks, from calculating dates and times 
                  to converting between different units of measurement. These tools save you time and ensure accuracy 
                  for all your calculation needs.
                </p>
                <p>
                  All of our calculators are free to use, with no registration required. Simply select the calculator 
                  you need, input your values, and get instant results.
                </p>
              </div>
            </div>

            {/* Sidebar - 1/3 width on large screens */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-md p-6 mb-6 border border-gray-200">
                <h3 className="text-xl font-bold mb-4 flex items-center">
                  <FiBookmark className="mr-2 text-primary" /> Related Calculators
                </h3>
                <ul className="space-y-2">
                  {relatedCalculators.map(calc => (
                    <li key={calc.id}>
                      <Link href={`/calculator/${calc.slug}`} className="text-gray-700 hover:text-primary flex items-center">
                        <FiChevronRight className="mr-1 text-sm" />
                        <span>{calc.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Save Favorites */}
              <div className="bg-white rounded-lg shadow-md p-6 mb-6 border border-gray-200">
                <h3 className="text-xl font-bold mb-4">Save Your Favorites</h3>
                <p className="text-gray-600 mb-4">
                  Create an account to save your favorite calculators and access them quickly from any device.
                </p>
                <button className="bg-primary text-white py-2 px-4 rounded hover:bg-primary-dark transition-colors w-full">
                  Sign Up - It&apos;s Free
                </button>
              </div>

              {/* Advertisement Placeholder */}
              <div className="bg-gray-100 rounded-lg p-6 mb-6 border border-gray-200 text-center">
                <div className="text-gray-500 italic">Advertisement</div>
                <div className="h-48 flex items-center justify-center border-2 border-dashed border-gray-300 rounded mt-2">
                  <span className="text-gray-400">Ad Space</span>
                </div>
              </div>

              {/* Utility Tips */}
              <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                <h3 className="text-xl font-bold mb-4">Utility Tips</h3>
                <ul className="space-y-4">
                  <li className="pb-4 border-b border-gray-100">
                    <h4 className="font-semibold mb-1">Date Calculations</h4>
                    <p className="text-gray-600 text-sm">
                      When planning projects, use our date calculator to accurately determine deadlines and timeframes.
                    </p>
                  </li>
                  <li className="pb-4 border-b border-gray-100">
                    <h4 className="font-semibold mb-1">Unit Conversions</h4>
                    <p className="text-gray-600 text-sm">
                      For cooking recipes from different countries, use our conversion calculators to switch between metric and imperial measurements.
                    </p>
                  </li>
                  <li>
                    <h4 className="font-semibold mb-1">Time Management</h4>
                    <p className="text-gray-600 text-sm">
                      Use our time calculators to track work hours, plan meetings across time zones, or calculate age precisely.
                    </p>
                  </li>
                </ul>
              </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer 
        categories={categories} 
        popularCalculators={popularCalculators.map(calc => ({ title: calc.title, slug: calc.slug }))} 
      />
    </div>
  );
}

export async function getStaticProps() {
  // Import data
  const calculators = require('../../data/calculators.json');
  const { categories } = require('../../data/categories.js');
  
  // Get popular calculators (top 5 by popularity)
  const popularCalculators = [...calculators]
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .slice(0, 5);
  
  return {
    props: {
      calculators,
      categories,
      popularCalculators,
    },
  };
}