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

// Read the template
const template = fs.readFileSync('./scripts/calculator-template.txt', 'utf8');

// Function to convert slug to component name
function slugToComponentName(slug) {
  const pascalCase = slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
  
  // If it already ends with Calculator, don't add it again
  if (pascalCase.endsWith('Calculator')) {
    return pascalCase;
  }
  
  return pascalCase + 'Calculator';
}

// Function to convert slug to readable title
function slugToTitle(slug) {
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// Generate calculator-specific content based on category
function getCalculatorSpecificContent(calculator) {
  const category = calculator.category;
  
  switch (category) {
    case 'financial':
      return {
        inputs: [
          { name: 'amount', label: 'Amount ($)', type: 'number', defaultValue: 1000 },
          { name: 'rate', label: 'Rate (%)', type: 'number', defaultValue: 5 },
          { name: 'time', label: 'Time (years)', type: 'number', defaultValue: 1 }
        ],
        calculation: 'amount * (rate / 100) * time',
        resultLabel: 'Result ($)',
        description: `Calculate ${calculator.title.toLowerCase()} with our easy-to-use financial calculator.`
      };
    
    case 'fitness':
      return {
        inputs: [
          { name: 'weight', label: 'Weight (kg)', type: 'number', defaultValue: 70 },
          { name: 'height', label: 'Height (cm)', type: 'number', defaultValue: 170 },
          { name: 'age', label: 'Age (years)', type: 'number', defaultValue: 30 }
        ],
        calculation: 'weight / ((height / 100) ** 2)',
        resultLabel: 'Result',
        description: `Calculate your ${calculator.title.toLowerCase()} for better health and fitness tracking.`
      };
    
    case 'math':
      return {
        inputs: [
          { name: 'value1', label: 'Value 1', type: 'number', defaultValue: 10 },
          { name: 'value2', label: 'Value 2', type: 'number', defaultValue: 5 }
        ],
        calculation: 'value1 + value2',
        resultLabel: 'Result',
        description: `Perform ${calculator.title.toLowerCase()} calculations quickly and accurately.`
      };
    
    default:
      return {
        inputs: [
          { name: 'input1', label: 'Input 1', type: 'number', defaultValue: 0 },
          { name: 'input2', label: 'Input 2', type: 'number', defaultValue: 0 }
        ],
        calculation: 'input1 + input2',
        resultLabel: 'Result',
        description: calculator.shortDescription || `Use our ${calculator.title.toLowerCase()} for quick and accurate calculations.`
      };
  }
}

// Generate pages for missing calculators
let generatedCount = 0;
const maxToGenerate = 100; // Generate all remaining calculators

missingCalculators.slice(0, maxToGenerate).forEach(slug => {
  const calculator = calculatorsData.find(calc => calc.slug === slug);
  const componentName = slugToComponentName(slug);
  const content = getCalculatorSpecificContent(calculator);
  
  // Create the calculator-specific content
  let calculatorContent = template;
  
  // Replace placeholders
  calculatorContent = calculatorContent.replace(/CalculatorComponent/g, componentName);
  calculatorContent = calculatorContent.replace(/CALCULATOR_SLUG/g, slug);
  
  // Replace state variables
  const stateDeclarations = content.inputs.map((input, index) => 
    `const [${input.name}, set${input.name.charAt(0).toUpperCase() + input.name.slice(1)}] = useState<number>(${input.defaultValue});`
  ).join('\n  ');
  
  calculatorContent = calculatorContent.replace(
    '/* CALCULATOR_STATE_PLACEHOLDER */',
    stateDeclarations
  );
  
  // Replace calculation logic
  const calculationLogic = `const calculatedResult = ${content.calculation};`;
  calculatorContent = calculatorContent.replace(
    '/* CALCULATOR_LOGIC_PLACEHOLDER */',
    calculationLogic
  );
  
  // Replace input fields
  const inputFields = content.inputs.map(input => `                    <div>
                      <label htmlFor="${input.name}" className="block text-sm font-medium text-neutral-700 mb-1">
                        ${input.label}
                      </label>
                      <input
                        type="${input.type}"
                        id="${input.name}"
                        value={${input.name}}
                        onChange={(e) => set${input.name.charAt(0).toUpperCase() + input.name.slice(1)}(parseFloat(e.target.value) || 0)}
                        className="w-full p-2 border border-neutral-300 rounded focus:ring-2 focus:ring-primary focus:border-primary"
                      />
                    </div>`).join('\n\n');
  
  calculatorContent = calculatorContent.replace(
    '{/* CALCULATOR_INPUTS_PLACEHOLDER */}',
    inputFields
  );
  
  // Replace result display
  calculatorContent = calculatorContent.replace(
    /Result: \{result\}/,
    `${content.resultLabel}: {result}`
  );
  
  // Replace description
  calculatorContent = calculatorContent.replace(
    /This calculator helps you perform calculations quickly and accurately\./,
    content.description
  );
  
  // Replace save calculation data
  const saveDataFields = content.inputs.map(input => `${input.name},`).join('\n        ');
  calculatorContent = calculatorContent.replace(
    '/* CALCULATOR_SAVE_DATA_PLACEHOLDER */',
    saveDataFields
  );
  
  // Replace load calculation logic
  const loadLogic = content.inputs.map(input => 
    `set${input.name.charAt(0).toUpperCase() + input.name.slice(1)}(calculation.${input.name} || ${input.defaultValue});`
  ).join('\n    ');
  
  calculatorContent = calculatorContent.replace(
    '/* CALCULATOR_LOAD_DATA_PLACEHOLDER */',
    loadLogic
  );
  
  // Write the file
  const filePath = path.join(calculatorDir, `${slug}.tsx`);
  fs.writeFileSync(filePath, calculatorContent);
  
  generatedCount++;
  console.log(`Generated: ${slug}.tsx - ${calculator.title}`);
});

console.log(`\nGenerated ${generatedCount} calculator pages out of ${missingCalculators.length} missing calculators.`);
console.log('To generate all remaining calculators, increase the maxToGenerate value in the script.');