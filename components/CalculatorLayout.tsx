import React, { ReactNode, RefObject } from 'react';
import Head from 'next/head';
import Header from './Header';
import Footer from './Footer';
import Breadcrumb from './Breadcrumb';
import RelatedCalculators from './RelatedCalculators';
import SavedCalculations, { SavedCalculationsRef } from './SavedCalculations';
import calculatorsData from '../data/calculators.json';
import { Calculator } from '../types';
import { getCategoriesWithCounts } from '../utils/categories';
import { getPopularCalculators } from '../utils/search';
import { getCalculatorBreadcrumbs } from '../utils/navigation';
import { FiBookmark } from 'react-icons/fi';

interface CalculatorLayoutProps {
  calculator: Calculator | null;
  children: ReactNode;
  isCalculated: boolean;
  onSave: () => void;
  onLoadSavedCalculation?: (calculation: any) => void;
  savedCalculationsRef?: RefObject<SavedCalculationsRef>;
}

const CalculatorLayout: React.FC<CalculatorLayoutProps> = ({
  calculator,
  children,
  isCalculated,
  onSave,
  onLoadSavedCalculation,
  savedCalculationsRef,
}) => {
  const calculators = calculatorsData as Calculator[];
  const categories = getCategoriesWithCounts(calculators);
  const popularCalculators = getPopularCalculators(calculators, 5);
  const breadcrumbs = getCalculatorBreadcrumbs(calculator?.slug || 'calculator');
  const currentSlug = calculator?.slug || 'calculator';
  const title = calculator?.title || 'Calculator';
  const description = calculator?.shortDescription || 'Free online calculator tool';

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Head>
        <title>{title} - Modern Calculator</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={`https://calculatorhub.com/calculator/${currentSlug}`} />
      </Head>

      <Header calculators={calculators} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container-custom">
          <Breadcrumb items={breadcrumbs} />

          <div className="flex flex-col lg:flex-row gap-8">
            <div className="w-full lg:w-2/3">
              <h1 className="text-3xl md:text-4xl font-bold mb-6">{title}</h1>
              {children}
            </div>

            <div className="w-full lg:w-1/3">
              <div className="sticky top-24">
                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <RelatedCalculators
                    calculators={calculators}
                    currentCalculatorId={currentSlug}
                  />
                </div>

                <div className="bg-white rounded-lg shadow-md border border-neutral-200 p-6 mb-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Save Calculation</h3>
                    <button
                      onClick={onSave}
                      disabled={!isCalculated}
                      className={`flex items-center text-sm ${
                        isCalculated ? 'text-primary hover:text-primary-dark' : 'text-neutral-400'
                      }`}
                    >
                      <FiBookmark className="mr-1" /> Save
                    </button>
                  </div>
                  <p className="text-sm text-neutral-600 mt-2">
                    Save your calculation to access it later. Your data is stored locally on your
                    device.
                  </p>
                </div>

                <SavedCalculations
                  ref={savedCalculationsRef}
                  className="mb-6"
                  calculatorType={currentSlug}
                  onLoad={onLoadSavedCalculation}
                />

                <div className="bg-neutral-100 rounded-lg p-6 border border-dashed border-neutral-300 flex items-center justify-center">
                  <p className="text-neutral-500 text-center">Advertisement Placeholder</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer
        categories={categories}
        popularCalculators={popularCalculators.map((calc) => ({
          title: calc.title,
          slug: calc.slug,
        }))}
      />
    </div>
  );
};

export default CalculatorLayout;

