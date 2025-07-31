# Options Analytics Platform

A comprehensive professional options analytics and flow monitoring platform built with Next.js, TypeScript, and Tailwind CSS.

## 🚀 Features

### Core Analytics
- **Market Overview**: Real-time market summary with comprehensive options metrics
- **Intraday Flow**: Live options flow monitoring and Greek exposures
- **Positioning & Greeks**: Advanced Greek analysis and dealer positioning
- **Open Interest**: OI distribution analysis and heatmaps
- **Expiration Risk**: Expiry-based risk analysis and calendars
- **Dark Pool & Blocks**: Large block trades and unusual activity monitoring
- **Single Stock/ETF**: Individual security deep-dive analysis

### Visualizations
- **Interactive Charts**: Powered by Plotly.js for professional-grade visualizations
- **Real-time Heatmaps**: Open Interest and Greek exposure mapping
- **Live Flow Tape**: Real-time options trade monitoring
- **Gamma Landscape**: Strike-based gamma exposure analysis

### Technical Features
- **Responsive Design**: Mobile-first approach with desktop optimization
- **Real-time Data**: Live market data integration ready
- **Advanced Filtering**: Multi-dimensional data filtering
- **Professional UI**: Dark theme with institutional-grade design
- **Export Capabilities**: Chart and data export functionality

## 🏗️ Architecture

### Tech Stack
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Charts**: Plotly.js
- **Icons**: Lucide React

### Project Structure
\`\`\`
├── app/                          # Next.js app router pages
│   ├── layout.tsx               # Root layout with sidebar and header
│   ├── page.tsx                 # Market Overview dashboard
│   ├── flow/                    # Intraday Flow pages
│   ├── positioning/             # Positioning & Greeks pages
│   ├── open-interest/           # Open Interest analysis pages
│   ├── expiration/              # Expiration Risk pages
│   ├── dark-pool/               # Dark Pool & Blocks pages
│   └── single-stock/            # Single Stock/ETF pages
├── components/                   # Reusable React components
│   ├── layout/                  # Layout components (sidebar, header)
│   ├── filters/                 # Filter components and providers
│   ├── dashboard/               # Dashboard-specific components
│   ├── flow/                    # Flow analysis components
│   ├── positioning/             # Positioning analysis components
│   ├── open-interest/           # Open Interest components
│   ├── expiration/              # Expiration analysis components
│   ├── dark-pool/               # Dark Pool components
│   ├── single-stock/            # Single stock components
│   └── ui/                      # Base UI components (shadcn/ui)
└── lib/                         # Utility functions and configurations
\`\`\`

## 🎯 Component Documentation

### Layout Components
- `layout/sidebar.tsx`: Main navigation sidebar with route highlighting
- `layout/header.tsx`: Top header with user controls and status indicators

### Filter System
- `filters/page-filters.tsx`: Context-based filtering system for pages
- `filters/visualization-filters.tsx`: Standalone filter components

### Visualization Components
- `dashboard/gamma-landscape-chart.tsx`: Gamma exposure visualization
- `dashboard/open-interest-heatmap.tsx`: OI distribution heatmap
- `flow/intraday-greeks-chart.tsx`: Real-time Greek exposures
- `positioning/greek-exposures-by-strike.tsx`: Strike-based Greek analysis

## 🔧 Development

### Getting Started
\`\`\`bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
\`\`\`

### Environment Variables
\`\`\`env
# Add your environment variables here
NEXT_PUBLIC_API_URL=your_api_url
\`\`\`

### Data Integration
The platform is designed to integrate with real market data feeds. Mock data generators are included for development and demonstration purposes.

## 📊 Data Models

### Market Data Structure
\`\`\`typescript
interface MarketData {
  ticker: string
  spotPrice: number
  change: number
  changePercent: number
  volume: number
  openInterest: number
  impliedVolatility: number
  // ... additional fields
}
\`\`\`

### Options Chain Structure
\`\`\`typescript
interface OptionsChain {
  strike: number
  expiry: string
  callData: OptionData
  putData: OptionData
  greeks: GreekData
}
\`\`\`

## 🎨 Styling Guidelines

### Color Scheme
- **Primary**: Blue tones for main actions and highlights
- **Success**: Green for positive values and call options
- **Danger**: Red for negative values and put options
- **Warning**: Yellow/Orange for alerts and unusual activity
- **Muted**: Gray tones for secondary information

### Component Patterns
- Use `Card` components for main content sections
- Implement responsive design with Tailwind breakpoints
- Follow shadcn/ui component patterns for consistency
- Use proper semantic HTML for accessibility

## 🚀 Deployment

### Vercel (Recommended)
\`\`\`bash
# Deploy to Vercel
vercel --prod
\`\`\`

### Docker
\`\`\`dockerfile
# Dockerfile included for containerized deployment
\`\`\`

## 📈 Performance

### Optimization Features
- **Code Splitting**: Automatic route-based code splitting
- **Image Optimization**: Next.js Image component usage
- **Bundle Analysis**: Webpack bundle analyzer integration
- **Caching**: Proper caching strategies for API calls

## 🔒 Security

### Best Practices
- **Environment Variables**: Sensitive data in environment variables
- **API Security**: Proper API route protection
- **Input Validation**: Client and server-side validation
- **CORS**: Proper CORS configuration

## 📝 Contributing

### Code Standards
- **TypeScript**: Strict type checking enabled
- **ESLint**: Code linting and formatting
- **Prettier**: Code formatting
- **Conventional Commits**: Standardized commit messages

### Testing
\`\`\`bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
\`\`\`

## 📞 Support

For technical support or feature requests, please refer to the project documentation or contact the development team.

---

**Built with ❤️ for professional options traders and analysts**
