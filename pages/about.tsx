import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { FiArrowRight } from 'react-icons/fi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import Breadcrumb from '../components/Breadcrumb';
import { Calculator, CategoryInfo } from '../types';
import calculatorsData from '../data/calculators.json';
import { getCategoriesWithCounts } from '../utils/categories';
import { getPopularCalculators } from '../utils/search';

interface AboutProps {
  calculators: Calculator[];
  categories: CategoryInfo[];
  popularCalculators: Calculator[];
}

export default function About({ calculators, categories, popularCalculators }: AboutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head>
        <title>About Modern Calculator - Free Online Calculators</title>
        <meta name="description" content="Learn about Modern Calculator, your trusted source for free, accurate online calculators for finance, health, math, and more." />
        <meta property="og:title" content="About Modern Calculator - Free Online Calculators" />
        <meta property="og:description" content="Learn about Modern Calculator, your trusted source for free, accurate online calculators for finance, health, math, and more." />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://calculatorhub.com/about" />
      </Head>

      <Header calculators={calculators} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-32 pb-16 bg-gradient-to-r from-blue-600 to-blue-800 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl font-bold mb-6">About Modern Calculator</h1>
              <p className="text-xl text-blue-100 mb-8">
                Your trusted source for free, accurate online calculators designed to simplify complex calculations and help you make informed decisions.
              </p>
            </div>
          </div>
        </section>

        {/* Breadcrumb Navigation */}
        <div className="container-custom pt-8">
          <Breadcrumb 
            items={[
              { label: 'About', isActive: true }
            ]} 
          />
        </div>

        {/* Main Content */}
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto text-center">
              <h2 className="text-3xl font-bold mb-6">Our Mission</h2>
              <p className="text-xl text-gray-600 mb-8">
                To provide everyone with access to powerful, accurate, and easy-to-use calculators that help solve real-world problems and make informed decisions.
              </p>
              
              <div className="flex flex-wrap justify-center gap-4">
                <Link 
                  href="/all-calculators"
                  className="inline-flex items-center bg-blue-600 text-white hover:bg-blue-700 font-semibold px-6 py-3 rounded-lg transition-all duration-200"
                >
                  Browse All Calculators
                  <FiArrowRight className="ml-2 w-4 h-4" />
                </Link>
                <Link 
                  href="/how-it-works"
                  className="inline-flex items-center border border-blue-600 text-blue-600 hover:bg-blue-50 font-semibold px-6 py-3 rounded-lg transition-all duration-200"
                >
                  How It Works
                </Link>
              </div>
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

export async function getStaticProps() {
  // Type assertion to ensure calculatorsData is treated as Calculator[]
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
}