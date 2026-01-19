import React from 'react';
import Link from 'next/link';

interface SiteIntroProps {
  className?: string;
}

const SiteIntro: React.FC<SiteIntroProps> = ({ className = '' }) => {
  return (
    <div className={`${className}`}>
      <h2 className="text-2xl font-semibold mb-4">About Modern Calculator</h2>
      <div className="prose prose-sm max-w-none text-neutral-700">
        <p className="mb-4">
          Modern Calculator provides free, accurate online calculators for a wide range of needs. 
          Whether you&apos;re calculating your BMI, planning your mortgage payments, or solving 
          complex math problems, our tools are designed to be fast, reliable, and easy to use.
        </p>
        <p className="mb-4">
          Our calculators are organized into categories including Financial, Fitness & Health, 
          Math, and more. Each calculator is carefully designed to provide accurate results 
          with a clean, intuitive interface. No signup or registration is required to use any 
          of our calculators.
        </p>
        <p>
          We&apos;re constantly adding new calculators and improving our existing ones based on 
          user feedback. If you have suggestions for new calculators or improvements to our 
          current offerings, we&apos;d love to hear from you.
        </p>
      </div>
      <div className="mt-6">
        <Link 
          href="/about"
          className="text-primary hover:text-primary-hover font-medium"
        >
          Learn more about Modern Calculator
        </Link>
      </div>
    </div>
  );
};

export default SiteIntro;