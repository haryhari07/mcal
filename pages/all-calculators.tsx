import React, { useState, useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { FiArrowLeft, FiSearch, FiDollarSign, FiHeart, FiGrid, FiPlusSquare } from 'react-icons/fi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import Breadcrumb from '../components/Breadcrumb';
import { GetStaticProps } from 'next/types';
import { Calculator, CategoryInfo } from '../types';
import { getCategoriesWithCounts } from '../utils/categories';
import { getPopularCalculators } from '../utils/search';
import calculatorsData from '../data/calculators.json';

interface AllCalculatorsProps {
  calculators: Calculator[];
  categories: CategoryInfo[];
  popularCalculators: Calculator[];
}

export default function AllCalculators({ calculators, categories, popularCalculators }: AllCalculatorsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Function to get the appropriate icon for each calculator based on category
  const getCalculatorIcon = (category: string) => {
    switch (category) {
      case 'financial':
        return <FiDollarSign className="w-5 h-5 text-primary" />;
      case 'fitness':
        return <FiHeart className="w-5 h-5 text-secondary" />;
      case 'math':
        return <FiPlusSquare className="w-5 h-5 text-primary" />;
      case 'other':
      default:
        return <FiGrid className="w-5 h-5 text-primary" />;
    }
  };

  // Filter calculators based on search term and category
  const filteredCalculators = useMemo(() => {
    return calculators.filter(calculator => {
      const matchesSearch = calculator.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           calculator.shortDescription.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || calculator.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [calculators, searchTerm, selectedCategory]);

  // Group calculators by category
  const calculatorsByCategory = useMemo(() => {
    const grouped: { [key: string]: Calculator[] } = {};
    filteredCalculators.forEach(calculator => {
      if (!grouped[calculator.category]) {
        grouped[calculator.category] = [];
      }
      grouped[calculator.category].push(calculator);
    });
    return grouped;
  }, [filteredCalculators]);

  const categoryNames: { [key: string]: string } = {
    financial: 'Financial Calculators',
    fitness: 'Fitness & Health Calculators',
    math: 'Math Calculators',
    other: 'Other Calculators'
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>All Calculators - Modern Calculator</title>
        <meta name="description" content="Browse all our free online calculators. Find tools for finance, health, math, and more. No registration required." />
        <meta property="og:title" content="All Calculators - Modern Calculator" />
        <meta property="og:description" content="Browse all our free online calculators. Find tools for finance, health, math, and more. No registration required." />
        <link rel="canonical" href="https://calculatorhub.com/all-calculators" />
      </Head>

      <Header calculators={calculators} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-32 pb-16 bg-gradient-to-r from-blue-600 to-blue-800 text-white">
          <div className="container-custom">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl font-bold mb-6">All Calculators</h1>
              <p className="text-xl text-blue-100 mb-8">
                Browse our complete collection of {calculators.length} free online calculators. Find the perfect tool for your calculations.
              </p>
              <Link 
                href="/"
                className="inline-flex items-center text-blue-100 hover:text-white font-medium"
              >
                <FiArrowLeft className="mr-2 w-4 h-4" />
                Back to Home
              </Link>
            </div>
          </div>
        </section>

        {/* Breadcrumb Navigation */}
        <div className="container-custom pt-8">
          <Breadcrumb 
            items={[
              { label: 'All Calculators', isActive: true }
            ]} 
          />
        </div>

        {/* Search and Filter Section */}
        <section className="py-8 bg-white border-b border-neutral-200">
          <div className="container-custom">
            <div className="max-w-4xl mx-auto">
              <div className="flex flex-col md:flex-row gap-4">
                {/* Search Input */}
                <div className="flex-1 relative">
                  <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Search calculators..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>
                
                {/* Category Filter */}
                <div className="md:w-64">
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-4 py-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  >
                    <option value="all">All Categories</option>
                    <option value="financial">Financial</option>
                    <option value="fitness">Fitness & Health</option>
                    <option value="math">Math</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              
              <div className="mt-4 text-sm text-neutral-600">
                Showing {filteredCalculators.length} of {calculators.length} calculators
              </div>
            </div>
          </div>
        </section>

        {/* Calculators Grid */}
        <section className="py-16 bg-white">
          <div className="container-custom">
            <div className="max-w-6xl mx-auto">
              {selectedCategory === 'all' ? (
                // Show grouped by category
                Object.entries(calculatorsByCategory).map(([category, categoryCalculators]) => (
                  <div key={category} className="mb-12">
                    <h2 className="text-2xl font-bold mb-6 flex items-center">
                      {getCalculatorIcon(category)}
                      <span className="ml-3">{categoryNames[category]}</span>
                      <span className="ml-2 text-sm font-normal text-neutral-500">
                        ({categoryCalculators.length})
                      </span>
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {categoryCalculators.map((calculator) => (
                        <Link
                          key={calculator.id}
                          href={`/calculator/${calculator.slug}`}
                          className="group block"
                        >
                          <div className="bg-white border border-neutral-200 rounded-lg p-6 h-full transition-all duration-300 group-hover:shadow-md group-hover:border-primary">
                            <div className="flex items-start mb-4">
                              <div className="mr-3 mt-1">
                                {getCalculatorIcon(calculator.category)}
                              </div>
                              <div className="flex-1">
                                <h3 className="font-semibold group-hover:text-primary transition-colors">
                                  {calculator.title}
                                </h3>
                              </div>
                            </div>
                            <p className="text-neutral-600 text-sm">
                              {calculator.shortDescription}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                // Show filtered results in a single grid
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredCalculators.map((calculator) => (
                    <Link
                      key={calculator.id}
                      href={`/calculator/${calculator.slug}`}
                      className="group block"
                    >
                      <div className="bg-white border border-neutral-200 rounded-lg p-6 h-full transition-all duration-300 group-hover:shadow-md group-hover:border-primary">
                        <div className="flex items-start mb-4">
                          <div className="mr-3 mt-1">
                            {getCalculatorIcon(calculator.category)}
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold group-hover:text-primary transition-colors">
                              {calculator.title}
                            </h3>
                          </div>
                        </div>
                        <p className="text-neutral-600 text-sm">
                          {calculator.shortDescription}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {filteredCalculators.length === 0 && (
                <div className="text-center py-12">
                  <FiSearch className="w-12 h-12 text-neutral-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">No calculators found</h3>
                  <p className="text-neutral-600 mb-6">
                    Try adjusting your search terms or category filter.
                  </p>
                  <button
                    onClick={() => {
                      setSearchTerm('');
                      setSelectedCategory('all');
                    }}
                    className="btn-primary"
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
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

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  const categories = getCategoriesWithCounts(calculators);
  const popularCalculators = getPopularCalculators(calculators, 5);

  return {
    props: {
      calculators,
      categories,
      popularCalculators,
    },
  };
};