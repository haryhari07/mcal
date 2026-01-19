import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { FiHome, FiChevronRight, FiPercent, FiDivideCircle, FiClock, FiCalendar, FiBookmark, FiTrendingUp, FiRefreshCw } from 'react-icons/fi';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import RelatedCalculators from '../../components/RelatedCalculators';
import Breadcrumb from '../../components/Breadcrumb';
import { Calculator, CategoryInfo } from '../../types';

interface MathCalculatorsProps {
  calculators: Calculator[];
  categories: CategoryInfo[];
  popularCalculators: Calculator[];
}

export default function MathCalculators({ calculators, categories, popularCalculators }: MathCalculatorsProps) {
  // Filter calculators to only show math ones
  const mathCalculators = calculators.filter(calc => calc.category === 'math');

  // Group calculators by type with improved filtering
  const basicMathCalculators = mathCalculators.filter(calc => 
    calc.tags.some(tag => ['basic', 'arithmetic', 'fraction', 'percentage', 'decimal', 'square', 'root', 'average', 'mean', 'median', 'mode', 'ratio', 'rounding', 'factorial'].includes(tag)) ||
    calc.slug.includes('basic-arithmetic') || calc.slug.includes('fraction') || calc.slug.includes('percentage') || 
    calc.slug.includes('decimal') || calc.slug.includes('square-root') || calc.slug.includes('average') || 
    calc.slug.includes('ratio') || calc.slug.includes('rounding') || calc.slug.includes('factorial')
  );
  
  const algebraCalculators = mathCalculators.filter(calc => 
    calc.tags.some(tag => ['algebra', 'equation', 'quadratic', 'linear', 'polynomial', 'matrix', 'inequality', 'exponential', 'logarithmic', 'absolute', 'expression'].includes(tag)) ||
    calc.slug.includes('equation') || calc.slug.includes('quadratic') || calc.slug.includes('polynomial') || 
    calc.slug.includes('matrix') || calc.slug.includes('inequality') || calc.slug.includes('exponential') || 
    calc.slug.includes('logarithmic') || calc.slug.includes('absolute') || calc.slug.includes('expression')
  );
  
  const geometryCalculators = mathCalculators.filter(calc => 
    calc.tags.some(tag => ['geometry', 'area', 'volume', 'triangle', 'circle', 'perimeter', 'surface', 'pythagorean', 'coordinate', 'trigonometric', 'angle', 'polygon'].includes(tag)) ||
    calc.slug.includes('area') || calc.slug.includes('volume') || calc.slug.includes('triangle') || 
    calc.slug.includes('circle') || calc.slug.includes('perimeter') || calc.slug.includes('pythagorean') || 
    calc.slug.includes('coordinate') || calc.slug.includes('trigonometric') || calc.slug.includes('angle') || calc.slug.includes('polygon')
  );
  
  const advancedMathCalculators = mathCalculators.filter(calc => 
    calc.tags.some(tag => ['statistics', 'probability', 'permutation', 'combination', 'z-score', 't-score', 'correlation', 'regression', 'integral', 'derivative', 'limit', 'continuity', 'standard-deviation', 'variance'].includes(tag)) ||
    calc.slug.includes('standard-deviation') || calc.slug.includes('variance') || calc.slug.includes('probability') || 
    calc.slug.includes('permutation') || calc.slug.includes('combination') || calc.slug.includes('z-score') || 
    calc.slug.includes('t-score') || calc.slug.includes('correlation') || calc.slug.includes('regression') || 
    calc.slug.includes('integral') || calc.slug.includes('derivative') || calc.slug.includes('limit')
  );
  
  const conversionCalculators = mathCalculators.filter(calc => 
    calc.tags.some(tag => ['conversion', 'binary', 'octal', 'hexadecimal', 'roman', 'scientific-notation', 'prime', 'lcm', 'gcd', 'hcf', 'modulo', 'exponent', 'power', 'time', 'date'].includes(tag)) ||
    calc.slug.includes('converter') || calc.slug.includes('binary') || calc.slug.includes('roman') || 
    calc.slug.includes('scientific-notation') || calc.slug.includes('prime') || calc.slug.includes('lcm') || 
    calc.slug.includes('gcd') || calc.slug.includes('modulo') || calc.slug.includes('exponent') || 
    calc.slug.includes('time-date') || calc.slug.includes('percentage-difference')
  );

  // Define related calculators for sidebar - filter from actual calculator data
  const relatedCalculatorSlugs = [
    'fraction-calculator', 'percentage-calculator', 'area-calculator', 
    'volume-calculator', 'triangle-calculator', 'circle-calculator'
  ];
  const relatedCalculators = calculators.filter(calc => 
    relatedCalculatorSlugs.includes(calc.slug)
  ).slice(0, 6);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Math Calculators | Modern Calculator</title>
        <meta name="description" content="Free online math calculators for fractions, percentages, geometry, and more." />
        <meta name="keywords" content="math calculator, fraction calculator, percentage calculator, geometry calculator" />
        <link rel="icon" href="/favicon.svg" />
      </Head>

      <Header calculators={calculators} />

      <main className="flex-grow pt-24 pb-16">
        {/* Hero Section - Full Width */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-16 mb-8">
          <div className="container-custom">
            <div className="text-center px-4">
              <h1 className="text-4xl font-bold mb-4">Math Calculators</h1>
              <p className="text-xl max-w-3xl mx-auto">
                Solve mathematical problems quickly and accurately with our comprehensive collection 
                of math calculators for students, teachers, and professionals.
              </p>
            </div>
          </div>
        </div>

        <div className="container-custom">
          {/* Breadcrumb Navigation */}
          <Breadcrumb 
            items={[
              { label: 'Math Calculators', isActive: true }
            ]} 
          />

          {/* Calculators Grid */}
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Main Content Area - 2/3 width on large screens */}
            <div className="w-full lg:w-2/3">
              {/* Basic Math Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiPercent className="mr-2 text-primary" /> Basic Math Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {basicMathCalculators.length > 0 ? (
                    basicMathCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No basic math calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Algebra & Equation Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiCalendar className="mr-2 text-primary" /> Algebra & Equation Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {algebraCalculators.length > 0 ? (
                    algebraCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No algebra calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Geometry & Trigonometry Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiDivideCircle className="mr-2 text-primary" /> Geometry & Trigonometry Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {geometryCalculators.length > 0 ? (
                    geometryCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No geometry calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Advanced Math & Statistics Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiTrendingUp className="mr-2 text-primary" /> Advanced Math & Statistics Calculators
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {advancedMathCalculators.length > 0 ? (
                    advancedMathCalculators.map(calc => (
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
                    <p className="text-gray-500 italic">No advanced math calculators available at this time.</p>
                  )}
                </div>
              </div>

              {/* Conversion & Miscellaneous Calculators */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center">
                  <FiRefreshCw className="mr-2 text-primary" /> Conversion & Miscellaneous Calculators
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

              {/* Educational Section */}
              <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 mb-8">
                <h2 className="text-xl font-bold mb-4">Why Use Math Calculators?</h2>
                <p className="text-gray-700 mb-4">
                  Math calculators are essential tools for students, teachers, and professionals who need 
                  quick and accurate mathematical computations. They help verify calculations and save time.
                </p>
                <p className="text-gray-700">
                  Whether you&apos;re working on homework, preparing for exams, or solving real-world problems, 
                  our calculators provide reliable results you can trust.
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

              {/* Math Tips */}
              <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                <h3 className="text-xl font-bold mb-4">Math Tips</h3>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <span className="text-primary mr-2">•</span>
                    <span className="text-gray-700">Always double-check your calculations</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-primary mr-2">•</span>
                    <span className="text-gray-700">Break complex problems into smaller steps</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-primary mr-2">•</span>
                    <span className="text-gray-700">Use estimation to verify your answers</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-primary mr-2">•</span>
                    <span className="text-gray-700">Practice regularly to improve your skills</span>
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