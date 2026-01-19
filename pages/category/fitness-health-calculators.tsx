import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { FiHome, FiChevronRight, FiActivity, FiHeart, FiClock, FiCalendar, FiBookmark } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import RelatedCalculators from '../../components/RelatedCalculators';
import Breadcrumb from '../../components/Breadcrumb';
import { Calculator, CategoryInfo } from '../../types';

interface FitnessHealthCalculatorsProps {
  calculators: Calculator[];
  categories: CategoryInfo[];
  popularCalculators: Calculator[];
}

export default function FitnessHealthCalculators({ calculators, categories, popularCalculators }: FitnessHealthCalculatorsProps) {
  // Filter calculators to show both fitness and health ones
  const fitnessCalculators = calculators.filter(calc => calc.category === 'fitness' || calc.category === 'health');

  // Group calculators by type
  const weightCalculators = fitnessCalculators.filter(calc => 
    calc.tags.some(tag => ['weight', 'bmi', 'body'].includes(tag))
  );
  
  const nutritionCalculators = fitnessCalculators.filter(calc => 
    calc.tags.some(tag => ['nutrition', 'diet', 'calorie'].includes(tag))
  );
  
  const healthCalculators = fitnessCalculators.filter(calc => 
    calc.tags.some(tag => ['health'].includes(tag)) && 
    !calc.tags.some(tag => ['pregnancy'].includes(tag))
  );
  
  const pregnancyCalculators = fitnessCalculators.filter(calc => 
    calc.tags.some(tag => ['pregnancy', 'fertility', 'ovulation'].includes(tag))
  );
  
  const otherFitnessCalculators = fitnessCalculators.filter(calc => 
    !calc.tags.some(tag => 
      ['weight', 'bmi', 'body', 'nutrition', 'diet', 'calorie', 'health', 'pregnancy', 'fertility', 'ovulation'].includes(tag)
    )
  );

  // Define related calculators for sidebar - filter from actual calculator data
  const relatedCalculatorSlugs = [
    'bmi-calculator', 'calorie-calculator', 'body-fat-calculator', 
    'ideal-weight-calculator'
  ];
  const relatedCalculators = calculators.filter(calc => 
    relatedCalculatorSlugs.includes(calc.slug)
  ).slice(0, 6);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Fitness & Health Calculators | Modern Calculator</title>
        <meta name="description" content="Free online fitness and health calculators for BMI, calories, nutrition, and more." />
        <meta name="keywords" content="fitness calculator, health calculator, BMI calculator, calorie calculator, nutrition calculator" />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header calculators={calculators} />

      <main className="flex-grow pt-24 pb-16">
        {/* Hero Section - Full Width */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-16 mb-8">
          <div className="container-custom">
            <div className="text-center px-4">
              <h1 className="text-4xl font-bold mb-4">Fitness & Health Calculators</h1>
              <p className="text-xl max-w-3xl mx-auto">
                Track your health metrics, calculate calorie needs, and monitor your fitness progress 
                with our comprehensive health and fitness calculators.
              </p>
            </div>
          </div>
        </div>

        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb 
            items={[
              { label: 'Fitness & Health Calculators', isActive: true }
            ]} 
          />

          {/* Calculators Grid */}
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Main Content Area - 2/3 width on large screens */}
            <div className="w-full lg:w-2/3">
              {/* Weight Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiActivity className="mr-2 text-primary" /> Weight & Body Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {weightCalculators.length > 0 ? (
                    weightCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No weight calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Nutrition Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiHeart className="mr-2 text-primary" /> Nutrition Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {nutritionCalculators.length > 0 ? (
                    nutritionCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No nutrition calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Health Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiCalendar className="mr-2 text-primary" /> Health Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {healthCalculators.length > 0 ? (
                    healthCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No health calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Pregnancy / Fertility Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiHeart className="mr-2 text-primary" /> Pregnancy / Fertility Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {pregnancyCalculators.length > 0 ? (
                    pregnancyCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No pregnancy/fertility calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Other Fitness Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiClock className="mr-2 text-primary" /> Other Fitness Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {otherFitnessCalculators.length > 0 ? (
                    otherFitnessCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No other fitness calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Educational Section */}
              <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 mb-8">
                <h2 className="text-xl font-bold mb-4">Why Fitness & Health Calculators Matter</h2>
                <p className="text-gray-700 mb-4">
                  Tracking your fitness and health metrics is essential for maintaining a healthy lifestyle. 
                  Our calculators help you monitor your BMI, caloric needs, and other important health indicators.
                </p>
                <p className="text-gray-700">
                  Regular use of these tools can help you set realistic goals, track your progress, 
                  and make informed decisions about your diet and exercise routines.
                </p>
              </div>
            </div>

            {/* Sidebar - 1/3 width on large screens */}
            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                {/* Related Calculators */}
                <div className="bg-white rounded-lg shadow-md p-6 mb-6 border border-gray-200">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <FiBookmark className="mr-2 text-primary" /> Related Calculators
                </h3>
                <RelatedCalculators calculators={relatedCalculators} currentCalculatorId="" />
              </div>

              {/* Save Favorites */}
              <div className="bg-white rounded-lg shadow-md p-6 mb-6 border border-gray-200">
                <h3 className="text-lg font-semibold mb-4">Save Your Favorites</h3>
                <p className="text-gray-600 mb-4">
                  Create an account to save your favorite calculators and access them quickly.
                </p>
                <button className="bg-primary text-white py-2 px-4 rounded hover:bg-primary-dark transition-colors">
                  Sign Up - It&apos;s Free
                </button>
              </div>

              {/* Ad Placeholder */}
              <div className="bg-gray-100 rounded-lg p-6 mb-6 border border-gray-200 text-center">
                <div className="text-gray-500 mb-2 text-sm">Advertisement</div>
                <div className="bg-gray-200 h-60 flex items-center justify-center">
                  <span className="text-gray-400">Ad Placeholder</span>
                </div>
              </div>

              {/* Fitness Tips */}
              <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                <h3 className="text-lg font-semibold mb-4">Fitness Tips</h3>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <span className="text-primary mr-2">•</span>
                    <span className="text-gray-700">Aim for at least 150 minutes of moderate exercise weekly</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-primary mr-2">•</span>
                    <span className="text-gray-700">Stay hydrated by drinking at least 8 glasses of water daily</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-primary mr-2">•</span>
                    <span className="text-gray-700">Include strength training exercises at least twice a week</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-primary mr-2">•</span>
                    <span className="text-gray-700">Get 7-9 hours of quality sleep each night</span>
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