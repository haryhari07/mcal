import React from 'react';

interface BMITableProps {
  className?: string;
}

const BMITable: React.FC<BMITableProps> = ({ className = '' }) => {
  // BMI categories according to WHO classification
  const bmiCategories = [
    { category: 'Severe Thinness', range: '< 16', risk: 'Severe', color: 'bg-blue-100' },
    { category: 'Moderate Thinness', range: '16 - 17', risk: 'Moderate', color: 'bg-blue-50' },
    { category: 'Mild Thinness', range: '17 - 18.5', risk: 'Mild', color: 'bg-blue-50' },
    { category: 'Normal', range: '18.5 - 25', risk: 'Normal', color: 'bg-green-50' },
    { category: 'Overweight', range: '25 - 30', risk: 'Increased', color: 'bg-yellow-50' },
    { category: 'Obese Class I', range: '30 - 35', risk: 'Moderate', color: 'bg-orange-50' },
    { category: 'Obese Class II', range: '35 - 40', risk: 'Severe', color: 'bg-red-50' },
    { category: 'Obese Class III', range: '> 40', risk: 'Very Severe', color: 'bg-red-100' },
  ];

  return (
    <div className={`${className}`}>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                BMI Category
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                BMI Range (kg/m²)
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Health Risk
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {bmiCategories.map((item, index) => (
              <tr key={index} className={item.color}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {item.category}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {item.range}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {item.risk}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 text-sm text-gray-500">
        <p>Source: World Health Organization (WHO) classification</p>
      </div>
    </div>
  );
};

export default BMITable;