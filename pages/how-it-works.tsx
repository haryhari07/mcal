import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { FiArrowLeft } from 'react-icons/fi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import Breadcrumb from '../components/Breadcrumb';
import { GetStaticProps } from 'next';
import { Calculator, CategoryInfo } from '../types';
import { getCategoriesWithCounts } from '../utils/categories';
import { getPopularCalculators } from '../utils/search';
import calculatorsData from '../data/calculators.json';

interface HowItWorksProps {
  categories: CategoryInfo[];
  popularCalculators: Calculator[];
}

export default function HowItWorks({ categories, popularCalculators }: HowItWorksProps) {
  const steps = [
    {
      number: "1",
      title: "Choose Your Calculator",
      description: "Browse our categories or search for the specific calculator you need. We have tools for finance, health, math, and more."
    },
    {
      number: "2",
      title: "Enter Your Values",
      description: "Input your numbers into the calculator fields. Our tools provide helpful hints and validation to ensure accurate results."
    },
    {
      number: "3",
      title: "Get Instant Results",
      description: "See your calculations immediately with detailed breakdowns, charts, and explanations to help you understand the results."
    },
    {
      number: "4",
      title: "Save & Share",
      description: "Save your calculations for future reference or share them with others. No account required for basic usage."
    }
  ];

  const features = [
    "100% Free to use",
    "No registration required",
    "Mobile-friendly design",
    "Accurate calculations",
    "Detailed explanations",
    "Save calculations locally",
    "Print-friendly results",
    "Regular updates"
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>How It Works - Modern Calculator</title>
        <meta name="description" content="Learn how to use our free online calculators. Simple steps to get accurate calculations for finance, health, math, and more." />
        <meta property="og:title" content="How It Works - Modern Calculator" />
        <meta property="og:description" content="Learn how to use our free online calculators. Simple steps to get accurate calculations for finance, health, math, and more." />
        <link rel="canonical" href="https://calculatorhub.com/how-it-works" />
      </Head>

      <Header calculators={calculatorsData as Calculator[]} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-32 pb-16 bg-gradient-to-r from-blue-600 to-blue-800 text-white">
          <div className="container-custom">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl font-bold mb-6">How It Works</h1>
              <p className="text-xl text-blue-100 mb-8">
                Get accurate calculations in just a few simple steps. Our calculators are designed to be intuitive and provide detailed results.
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
              { label: 'How This Works', isActive: true }
            ]} 
          />
        </div>

        {/* Steps Section */}
        <section className="py-16 bg-white">
          <div className="container-custom">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-3xl font-bold text-center mb-12">Simple Steps to Get Started</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {steps.map((step, index) => (
                  <div key={index} className="text-center">
                    <div className="bg-blue-600 text-white rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                      {step.number}
                    </div>
                    <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
                    <p className="text-neutral-600">{step.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16 bg-neutral-50">
          <div className="container-custom">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-3xl font-bold text-center mb-12">Why Choose Our Calculators?</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {features.map((feature, index) => (
                  <div key={index} className="flex items-center bg-white p-4 rounded-lg shadow-sm">
                    <div className="w-5 h-5 text-green-500 mr-3 flex-shrink-0">✓</div>
                    <span className="font-medium">{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 bg-white">
          <div className="container-custom">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="text-3xl font-bold mb-6">Ready to Get Started?</h2>
              <p className="text-xl text-neutral-600 mb-8">
                Choose from our wide selection of calculators and get accurate results instantly.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Link href="/" className="inline-flex items-center justify-center px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors">
                  Browse Calculators
                </Link>
                <Link href="/category/financial-calculators" className="inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors">
                  Financial Tools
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

export const getStaticProps: GetStaticProps = async () => {
  const calculators = calculatorsData as Calculator[];
  const categories = getCategoriesWithCounts(calculators);
  const popularCalculators = getPopularCalculators(calculators, 5);

  return {
    props: {
      categories,
      popularCalculators,
    },
  };
};