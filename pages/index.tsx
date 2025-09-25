import { useEffect, useState } from 'react';
import Head from 'next/head';
import Fuse from 'fuse.js';
import { GetStaticProps } from 'next';
import { Calculator, CategoryInfo } from '../types';
import Header from '../components/Header';
import Hero from '../components/Hero';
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
        <title>Calculator Hub - Free Online Calculators</title>
        <meta name="description" content="Fast, free calculators across finance, fitness, math, and more." />
        <link rel="canonical" href="https://calculatorhub.com" />
        <meta property="og:title" content="Calculator Hub - Free Online Calculators" />
        <meta property="og:description" content="Fast, free calculators across finance, fitness, math, and more." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://calculatorhub.com" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'Calculator Hub',
              url: 'https://calculatorhub.com',
              potentialAction: {
                '@type': 'SearchAction',
                target: 'https://calculatorhub.com/search?q={search_term_string}',
                'query-input': 'required name=search_term_string',
              },
            }),
          }}
        />
      </Head>

      <Header searchIndex={searchIndex || undefined} calculators={calculators} />

      <main>
        {/* Hero Section with Categories */}
        <Hero categories={categories} />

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
    // Revalidate every 24 hours (in seconds)
    revalidate: 86400,
  };
};