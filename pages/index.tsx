import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Fuse from 'fuse.js';
import { GetStaticProps } from 'next';
import { FiArrowRight } from 'react-icons/fi';
import { Calculator, CategoryInfo } from '../types';
import Header from '../components/Header';
import CategoryGrid from '../components/CategoryGrid';
import FeaturedList from '../components/FeaturedList';
import SiteIntro from '../components/SiteIntro';
import Footer from '../components/Footer';
import { initializeSearch, getPopularCalculators } from '../utils/search';
import { getCategoriesWithCounts } from '../utils/categories';

// Import calculator data
import calculatorsData from '../data/calculators.json';

interface HomeProps {
  calculators: Calculator[];
  categories: CategoryInfo[];
  popularCalculators: Calculator[];
}

export default function Home({ calculators, categories, popularCalculators }: HomeProps) {
  const [searchIndex, setSearchIndex] = useState<Fuse<Calculator> | null>(null);

  // Initialize search index on client side
  useEffect(() => {
    setSearchIndex(initializeSearch(calculators));
  }, [calculators]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>Modern Calculator - Free Online Calculators</title>
        <meta name="description" content="Free online calculators for math, finance, health, and more. Calculate BMI, mortgage payments, compound interest, and other calculations easily." />
        <meta property="og:title" content="Modern Calculator - Free Online Calculators" />
        <meta property="og:description" content="Free online calculators for math, finance, health, and more. Calculate BMI, mortgage payments, compound interest, and other calculations easily." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://calculatorhub.com" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Modern Calculator - Free Online Calculators" />
        <meta name="twitter:description" content="Free online calculators for math, finance, health, and more. Calculate BMI, mortgage payments, compound interest, and other calculations easily." />
        <link rel="canonical" href="https://calculatorhub.com" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'Modern Calculator',
              url: 'https://calculatorhub.com',
              description: 'Free online calculators for math, finance, health, and more.',
              potentialAction: {
                '@type': 'SearchAction',
                target: 'https://calculatorhub.com/search?q={search_term_string}',
                'query-input': 'required name=search_term_string'
              }
            })
          }}
        />
      </Head>

      <Header searchIndex={searchIndex || undefined} calculators={calculators} />

      <main>
        {/* Hero Banner - Full Width */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-16 mt-16">
          <div className="container-custom">
            <div className="text-center px-4">
              <h1 className="text-4xl md:text-5xl font-bold mb-4">Free Online Calculators</h1>
              <p className="text-xl max-w-3xl mx-auto text-blue-100 mb-8">
                Fast, accurate calculators for finance, fitness, math and more. No signup required.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Link href="/all-calculators" className="inline-flex items-center bg-white text-blue-600 hover:bg-gray-100 font-semibold px-6 py-3 rounded-lg transition-all duration-200">
                  All Calculators
                </Link>
                <Link href="/how-it-works" className="inline-flex items-center border border-white text-white hover:bg-white hover:text-blue-600 font-semibold px-6 py-3 rounded-lg transition-all duration-200">
                  How this works
                  <FiArrowRight className="ml-2 w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Categories Section */}
        <section className="py-16 bg-gradient-to-b from-background to-white">
          <div className="container-custom">
            <div className="mt-12">
              <CategoryGrid categories={categories} />
            </div>
          </div>
        </section>

        {/* Featured Calculators and Site Intro */}
        <section className="py-16 bg-white">
          <div className="container-custom">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              <FeaturedList calculators={popularCalculators} />
              <SiteIntro />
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
  // Type assertion to ensure calculatorsData is treated as Calculator[]
  const calculators = calculatorsData as Calculator[];
  
  // Get categories with calculator counts
  const categories = getCategoriesWithCounts(calculators);
  
  // Get popular calculators
  const popularCalculators = getPopularCalculators(calculators, 5);

  return {
    props: {
      calculators,
      categories,
      popularCalculators,
    },
  };
};