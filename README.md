# Modern Calculator

A modern, responsive website for free online calculators across various categories including finance, fitness, math, and more. Built with Next.js and Tailwind CSS.

## Features

- **Responsive Design**: Optimized for desktop, tablet, and mobile devices
- **Category Organization**: Calculators organized into intuitive categories
- **Search Functionality**: Fast client-side search using Fuse.js
- **SEO Optimized**: Built with SEO best practices
- **Accessibility**: High contrast CTAs, labeled inputs, keyboard focus states

## Tech Stack

- **Framework**: Next.js (React)
- **Styling**: Tailwind CSS
- **Search**: Fuse.js for client-side search
- **Icons**: React Icons
- **Deployment**: Ready for Vercel/Netlify

## Getting Started

### Prerequisites

- Node.js 14.x or later
- npm or yarn

### Installation

1. Clone the repository

```bash
git clone https://github.com/yourusername/calculator-hub.git
cd calculator-hub
```

2. Install dependencies

```bash
npm install
# or
yarn install
```

3. Run the development server

```bash
npm run dev
# or
yarn dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Project Structure

```
├── components/         # React components
├── data/              # JSON data files
├── pages/             # Next.js pages
├── public/            # Static assets
├── styles/            # Global styles
├── types/             # TypeScript type definitions
└── utils/             # Utility functions
```

## Components

- **Header**: Logo, search input, sign-in link
- **CategoryGrid**: Grid of category cards
- **FeaturedList**: List of popular calculators
- **SiteIntro**: SEO-friendly site description
- **Footer**: Site navigation, newsletter signup, social links

## Data Structure

Calculators are stored in `data/calculators.json` with the following structure:

```json
{
  "id": 1,
  "slug": "calculator-name",
  "title": "Calculator Title",
  "category": "category-id",
  "shortDescription": "Brief description",
  "popularityScore": 95,
  "tags": ["tag1", "tag2"]
}
```

## Deployment

This project is ready to be deployed on Vercel or Netlify:

### Vercel

```bash
npm install -g vercel
vercel
```

### Netlify

```bash
npm install -g netlify-cli
netlify deploy
```

## License

MIT
