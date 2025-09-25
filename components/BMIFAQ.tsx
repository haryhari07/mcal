import React, { useState } from 'react';
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';

interface FAQItem {
  question: string;
  answer: string;
}

interface BMIFAQProps {
  className?: string;
}

const BMIFAQ: React.FC<BMIFAQProps> = ({ className = '' }) => {
  // FAQ data
  const faqs: FAQItem[] = [
    {
      question: 'What is BMI?',
      answer: 'Body Mass Index (BMI) is a numerical value of your weight in relation to your height. It is a commonly used method to categorize whether a person has a healthy body weight for their height.'
    },
    {
      question: 'How accurate is BMI?',
      answer: 'BMI is a screening tool, not a diagnostic tool. It has limitations as it doesn\'t directly measure body fat or account for factors like muscle mass, bone density, or overall body composition. Athletes with high muscle mass may have a high BMI without excess fat, while elderly individuals might have a normal BMI despite having less muscle and more fat.'
    },
    {
      question: 'Is BMI different for men and women?',
      answer: 'The standard BMI calculation and categories are the same for both men and women. However, women typically have more body fat than men with the same BMI. Some health professionals may interpret BMI results differently based on gender.'
    },
    {
      question: 'Is BMI applicable to children?',
      answer: 'For children and teens, BMI is age and sex-specific and is often referred to as BMI-for-age. Growth charts are used to compare a child\'s measurements with other children of the same age and sex. This calculator is designed for adults and not suitable for children under 18.'
    },
    {
      question: 'What should I do if my BMI indicates I\'m overweight or obese?',
      answer: 'If your BMI falls outside the normal range, consider consulting with a healthcare provider. They can perform additional assessments and provide personalized advice based on your overall health, family history, and lifestyle factors.'
    },
    {
      question: 'Can I have a normal BMI but still be unhealthy?',
      answer: 'Yes. BMI doesn\'t measure the percentage of body fat or muscle, nor does it take into account where fat is stored. Central obesity (fat around the abdomen) is associated with higher health risks even if BMI is normal. Other factors like blood pressure, cholesterol levels, and blood sugar are also important indicators of health.'
    },
  ];

  // State to track which FAQ items are expanded
  const [expandedItems, setExpandedItems] = useState<number[]>([]);

  // Toggle FAQ item expansion
  const toggleItem = (index: number) => {
    setExpandedItems(prev => 
      prev.includes(index) 
        ? prev.filter(item => item !== index) 
        : [...prev, index]
    );
  };

  return (
    <div className={`${className}`}>
      <div className="space-y-4">
        {faqs.map((faq, index) => (
          <div key={index} className="border border-gray-200 rounded-lg overflow-hidden">
            <button
              className="w-full flex justify-between items-center p-4 text-left bg-white hover:bg-gray-50 focus:outline-none"
              onClick={() => toggleItem(index)}
            >
              <span className="font-medium">{faq.question}</span>
              {expandedItems.includes(index) ? (
                <FiChevronUp className="flex-shrink-0 ml-2" />
              ) : (
                <FiChevronDown className="flex-shrink-0 ml-2" />
              )}
            </button>
            
            {expandedItems.includes(index) && (
              <div className="p-4 bg-gray-50 border-t border-gray-200">
                <p className="text-gray-700">{faq.answer}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default BMIFAQ;