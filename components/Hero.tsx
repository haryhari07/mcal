import React from 'react';
import Link from 'next/link';
import { FiArrowRight } from 'react-icons/fi';
import { CategoryInfo } from '../types';
import CategoryGrid from './CategoryGrid';

interface HeroProps {
  categories: CategoryInfo[];
}

const Hero: React.FC<HeroProps> = ({ categories }) => {
  return (
    <section className="pt-32 pb-16 bg-gradient-to-b from-background to-white">
      <div className="container-custom">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Free Online Calculators</h1>
          <p className="text-xl text-neutral-600 mb-8 max-w-2xl mx-auto">
            Fast, accurate calculators for finance, fitness, math and more. No signup required.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/all-calculators" className="btn-outline">
              All Calculators
            </Link>
            <Link href="/how-it-works" className="text-primary hover:text-primary-hover font-medium inline-flex items-center">
              How this works
              <FiArrowRight className="ml-2 w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="mt-12">
          <CategoryGrid categories={categories} />
        </div>
      </div>
    </section>
  );
};

export default Hero;