const fs = require('fs');
const path = require('path');

// Read calculators.json
const calculatorsData = JSON.parse(fs.readFileSync('./data/calculators.json', 'utf8'));

// Get existing calculator files
const calculatorDir = './pages/calculator';
const existingFiles = fs.readdirSync(calculatorDir)
  .filter(file => file.endsWith('.tsx'))
  .map(file => file.replace('.tsx', ''));

// Get all calculator slugs from JSON
const allCalculatorSlugs = calculatorsData.map(calc => calc.slug);

// Find missing calculators
const missingCalculators = allCalculatorSlugs.filter(slug => !existingFiles.includes(slug));

console.log('Total calculators in JSON:', allCalculatorSlugs.length);
console.log('Existing calculator pages:', existingFiles.length);
console.log('Missing calculator pages:', missingCalculators.length);
console.log('\nMissing calculators:');
missingCalculators.forEach((slug, index) => {
  const calculator = calculatorsData.find(calc => calc.slug === slug);
  console.log(`${index + 1}. ${slug} - ${calculator.title} (${calculator.category})`);
});

// Group missing calculators by category
const missingByCategory = {};
missingCalculators.forEach(slug => {
  const calculator = calculatorsData.find(calc => calc.slug === slug);
  if (!missingByCategory[calculator.category]) {
    missingByCategory[calculator.category] = [];
  }
  missingByCategory[calculator.category].push(calculator);
});

console.log('\nMissing calculators by category:');
Object.keys(missingByCategory).forEach(category => {
  console.log(`\n${category.toUpperCase()} (${missingByCategory[category].length}):`);
  missingByCategory[category].forEach(calc => {
    console.log(`  - ${calc.slug} - ${calc.title}`);
  });
});