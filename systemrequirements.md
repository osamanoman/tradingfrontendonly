# Options Analytics Platform - Backend Implementation Guide

## Overview
This document provides comprehensive instructions for implementing the backend infrastructure for the options analytics platform. The system is designed to handle real-time options data collection, processing, and serving with proper rate limiting, caching, and performance optimization.

## Architecture Overview

### Core Components
- **FastAPI Backend**: RESTful API server
- **PostgreSQL Database**: Primary data storage
- **Redis Cache**: Multi-level caching strategy
- **Data Collection Workers**: Async data pipeline
- **Calculation Engine**: Greeks and risk metrics
- **Rate Limiter**: API call management

### Data Sources
- **Polygon API**: Primary options and market data
- **CBOE**: Volatility indices and market statistics
- **Real-time Processing**: 5-minute refresh cycle maximum

## Database Schema

### Core Tables Structure

\`\`\`sql
-- Market Data Tables
CREATE TABLE market_data (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(10) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    volume BIGINT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Options Contracts
CREATE TABLE options_contracts (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(50) UNIQUE NOT NULL,
    underlying_symbol VARCHAR(10) NOT NULL,
    strike_price DECIMAL(10,2) NOT NULL,
    expiration_date DATE NOT NULL,
    option_type VARCHAR(4) NOT NULL CHECK (option_type IN ('call', 'put')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Options Quotes (Real-time pricing)
CREATE TABLE options_quotes (
    id SERIAL PRIMARY KEY,
    contract_id INTEGER REFERENCES options_contracts(id),
    bid DECIMAL(8,2),
    ask DECIMAL(8,2),
    last DECIMAL(8,2),
    volume INTEGER,
    open_interest INTEGER,
    implied_volatility DECIMAL(6,4),
    delta DECIMAL(8,6),
    gamma DECIMAL(10,8),
    theta DECIMAL(8,6),
    vega DECIMAL(8,6),
    rho DECIMAL(8,6),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Options Trades (Flow Data)
CREATE TABLE options_trades (
    id SERIAL PRIMARY KEY,
    contract_id INTEGER REFERENCES options_contracts(id),
    price DECIMAL(8,2) NOT NULL,
    size INTEGER NOT NULL,
    premium_value DECIMAL(12,2) GENERATED ALWAYS AS (price * size * 100) STORED,
    trade_type VARCHAR(10), -- 'block', 'sweep', 'split', 'standard'
    exchange VARCHAR(10),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Greek Exposures (Calculated)
CREATE TABLE greek_exposures (
    id SERIAL PRIMARY KEY,
    underlying_symbol VARCHAR(10) NOT NULL,
    expiration_date DATE NOT NULL,
    strike_price DECIMAL(10,2) NOT NULL,
    call_delta_exposure DECIMAL(15,2),
    put_delta_exposure DECIMAL(15,2),
    call_gamma_exposure DECIMAL(15,2),
    put_gamma_exposure DECIMAL(15,2),
    call_vanna_exposure DECIMAL(15,2),
    put_vanna_exposure DECIMAL(15,2),
    total_call_oi INTEGER,
    total_put_oi INTEGER,
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Flow Buckets (Time-based aggregations)
CREATE TABLE flow_buckets (
    id SERIAL PRIMARY KEY,
    underlying_symbol VARCHAR(10) NOT NULL,
    bucket_time TIMESTAMP WITH TIME ZONE NOT NULL,
    bucket_size_minutes INTEGER NOT NULL,
    call_volume INTEGER DEFAULT 0,
    put_volume INTEGER DEFAULT 0,
    call_premium DECIMAL(15,2) DEFAULT 0,
    put_premium DECIMAL(15,2) DEFAULT 0,
    total_premium DECIMAL(15,2) GENERATED ALWAYS AS (call_premium + put_premium) STORED,
    call_put_ratio DECIMAL(8,4),
    unusual_activity BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Open Interest Changes
CREATE TABLE oi_changes (
    id SERIAL PRIMARY KEY,
    contract_id INTEGER REFERENCES options_contracts(id),
    previous_oi INTEGER,
    current_oi INTEGER,
    change_amount INTEGER GENERATED ALWAYS AS (current_oi - previous_oi) STORED,
    change_percentage DECIMAL(8,4),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Max Pain Calculations
CREATE TABLE max_pain_calculations (
    id SERIAL PRIMARY KEY,
    underlying_symbol VARCHAR(10) NOT NULL,
    expiration_date DATE NOT NULL,
    max_pain_strike DECIMAL(10,2),
    max_pain_value DECIMAL(15,2),
    gamma_wall_strike DECIMAL(10,2),
    gamma_wall_value DECIMAL(15,2),
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Block Trades (Dark Pool Activity)
CREATE TABLE block_trades (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(50) NOT NULL,
    underlying_symbol VARCHAR(10) NOT NULL,
    trade_size INTEGER NOT NULL,
    trade_price DECIMAL(8,2) NOT NULL,
    notional_value DECIMAL(15,2) GENERATED ALWAYS AS (trade_price * trade_size * 100) STORED,
    trade_type VARCHAR(20), -- 'block', 'sweep', 'dark_pool'
    exchange VARCHAR(10),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Cache Metadata
CREATE TABLE cache_metadata (
    id SERIAL PRIMARY KEY,
    cache_key VARCHAR(255) UNIQUE NOT NULL,
    data_type VARCHAR(50) NOT NULL,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expiry_time TIMESTAMP WITH TIME ZONE,
    hit_count INTEGER DEFAULT 0,
    miss_count INTEGER DEFAULT 0
);
\`\`\`

### Performance Indexes

\`\`\`sql
-- Critical indexes for performance
CREATE INDEX CONCURRENTLY idx_market_data_symbol_timestamp ON market_data (symbol, timestamp DESC);
CREATE INDEX CONCURRENTLY idx_options_quotes_contract_timestamp ON options_quotes (contract_id, timestamp DESC);
CREATE INDEX CONCURRENTLY idx_options_quotes_timestamp ON options_quotes (timestamp DESC);
CREATE INDEX CONCURRENTLY idx_options_trades_timestamp ON options_trades (timestamp DESC);
CREATE INDEX CONCURRENTLY idx_options_trades_premium ON options_trades (premium_value DESC);
CREATE INDEX CONCURRENTLY idx_greek_exposures_symbol_expiry ON greek_exposures (underlying_symbol, expiration_date);
CREATE INDEX CONCURRENTLY idx_flow_buckets_symbol_time ON flow_buckets (underlying_symbol, bucket_time DESC);
CREATE INDEX CONCURRENTLY idx_oi_changes_timestamp ON oi_changes (timestamp DESC);
CREATE INDEX CONCURRENTLY idx_oi_changes_change_amount ON oi_changes (change_amount DESC);
CREATE INDEX CONCURRENTLY idx_block_trades_notional ON block_trades (notional_value DESC);

-- Partial indexes for frequently queried data
CREATE INDEX CONCURRENTLY idx_options_quotes_recent ON options_quotes (contract_id, timestamp DESC) 
WHERE timestamp > NOW() - INTERVAL '1 day';

CREATE INDEX CONCURRENTLY idx_options_trades_large ON options_trades (timestamp DESC) 
WHERE premium_value > 50000;

-- Composite indexes for complex queries
CREATE INDEX CONCURRENTLY idx_options_contracts_underlying_expiry ON options_contracts (underlying_symbol, expiration_date, option_type);
CREATE INDEX CONCURRENTLY idx_greek_exposures_composite ON greek_exposures (underlying_symbol, expiration_date, strike_price);
\`\`\`

## Historical Data Storage Strategy

### Historical Data Requirements
The platform needs to store historical data for:
- **Trend Analysis**: Compare current metrics to historical patterns
- **Backtesting**: Test strategies against historical data
- **Performance Analytics**: Track changes over time
- **Regulatory Compliance**: Maintain audit trails

### Historical Tables Structure

\`\`\`sql
-- Historical Market Data (Daily snapshots)
CREATE TABLE historical_market_data (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(10) NOT NULL,
    trade_date DATE NOT NULL,
    open_price DECIMAL(10,2),
    high_price DECIMAL(10,2),
    low_price DECIMAL(10,2),
    close_price DECIMAL(10,2),
    volume BIGINT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(symbol, trade_date)
);

-- Historical Options Quotes (End of day snapshots)
CREATE TABLE historical_options_quotes (
    id SERIAL PRIMARY KEY,
    contract_id INTEGER REFERENCES options_contracts(id),
    trade_date DATE NOT NULL,
    bid DECIMAL(8,2),
    ask DECIMAL(8,2),
    last DECIMAL(8,2),
    volume INTEGER,
    open_interest INTEGER,
    implied_volatility DECIMAL(6,4),
    delta DECIMAL(8,6),
    gamma DECIMAL(10,8),
    theta DECIMAL(8,6),
    vega DECIMAL(8,6),
    rho DECIMAL(8,6),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(contract_id, trade_date)
);

-- Historical Greek Exposures (Daily calculations)
CREATE TABLE historical_greek_exposures (
    id SERIAL PRIMARY KEY,
    underlying_symbol VARCHAR(10) NOT NULL,
    trade_date DATE NOT NULL,
    expiration_date DATE NOT NULL,
    strike_price DECIMAL(10,2) NOT NULL,
    call_delta_exposure DECIMAL(15,2),
    put_delta_exposure DECIMAL(15,2),
    call_gamma_exposure DECIMAL(15,2),
    put_gamma_exposure DECIMAL(15,2),
    call_vanna_exposure DECIMAL(15,2),
    put_vanna_exposure DECIMAL(15,2),
    total_call_oi INTEGER,
    total_put_oi INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(underlying_symbol, trade_date, expiration_date, strike_price)
);

-- Historical Max Pain (Daily calculations)
CREATE TABLE historical_max_pain (
    id SERIAL PRIMARY KEY,
    underlying_symbol VARCHAR(10) NOT NULL,
    trade_date DATE NOT NULL,
    expiration_date DATE NOT NULL,
    max_pain_strike DECIMAL(10,2),
    max_pain_value DECIMAL(15,2),
    gamma_wall_strike DECIMAL(10,2),
    gamma_wall_value DECIMAL(15,2),
    spot_price_at_calculation DECIMAL(10,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(underlying_symbol, trade_date, expiration_date)
);

-- Historical Flow Summary (Daily aggregations)
CREATE TABLE historical_flow_summary (
    id SERIAL PRIMARY KEY,
    underlying_symbol VARCHAR(10) NOT NULL,
    trade_date DATE NOT NULL,
    total_call_volume BIGINT,
    total_put_volume BIGINT,
    total_call_premium DECIMAL(15,2),
    total_put_premium DECIMAL(15,2),
    call_put_ratio DECIMAL(8,4),
    unusual_activity_count INTEGER,
    block_trade_count INTEGER,
    sweep_count INTEGER,
    average_trade_size DECIMAL(10,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(underlying_symbol, trade_date)
);

-- Historical Volatility Metrics (Daily)
CREATE TABLE historical_volatility_metrics (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(10) NOT NULL,
    trade_date DATE NOT NULL,
    realized_volatility_5d DECIMAL(6,4),
    realized_volatility_10d DECIMAL(6,4),
    realized_volatility_20d DECIMAL(6,4),
    implied_volatility_avg DECIMAL(6,4),
    iv_rank DECIMAL(5,2), -- IV percentile over last year
    iv_percentile DECIMAL(5,2),
    vix_value DECIMAL(6,2), -- For SPX
    skew_value DECIMAL(6,2), -- CBOE SKEW
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(symbol, trade_date)
);

-- Intraday Snapshots (Hourly during market hours)
CREATE TABLE intraday_snapshots (
    id SERIAL PRIMARY KEY,
    underlying_symbol VARCHAR(10) NOT NULL,
    snapshot_time TIMESTAMP WITH TIME ZONE NOT NULL,
    spot_price DECIMAL(10,2),
    total_call_volume INTEGER,
    total_put_volume INTEGER,
    call_put_ratio DECIMAL(8,4),
    net_gamma_exposure DECIMAL(15,2),
    max_pain_strike DECIMAL(10,2),
    vix_value DECIMAL(6,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
\`\`\`

### Historical Data Indexes

\`\`\`sql
-- Historical data indexes for performance
CREATE INDEX CONCURRENTLY idx_historical_market_data_symbol_date ON historical_market_data (symbol, trade_date DESC);
CREATE INDEX CONCURRENTLY idx_historical_options_quotes_contract_date ON historical_options_quotes (contract_id, trade_date DESC);
CREATE INDEX CONCURRENTLY idx_historical_greek_exposures_symbol_date ON historical_greek_exposures (underlying_symbol, trade_date DESC);
CREATE INDEX CONCURRENTLY idx_historical_max_pain_symbol_date ON historical_max_pain (underlying_symbol, trade_date DESC);
CREATE INDEX CONCURRENTLY idx_historical_flow_summary_symbol_date ON historical_flow_summary (underlying_symbol, trade_date DESC);
CREATE INDEX CONCURRENTLY idx_historical_volatility_symbol_date ON historical_volatility_metrics (symbol, trade_date DESC);
CREATE INDEX CONCURRENTLY idx_intraday_snapshots_symbol_time ON intraday_snapshots (underlying_symbol, snapshot_time DESC);

-- Composite indexes for range queries
CREATE INDEX CONCURRENTLY idx_historical_greek_exposures_range ON historical_greek_exposures (underlying_symbol, expiration_date, trade_date DESC);
CREATE INDEX CONCURRENTLY idx_historical_max_pain_range ON historical_max_pain (underlying_symbol, expiration_date, trade_date DESC);
\`\`\`

### Data Retention Policy

\`\`\`sql
-- Data retention policies (implement as scheduled jobs)

-- Keep intraday snapshots for 30 days
DELETE FROM intraday_snapshots 
WHERE snapshot_time < NOW() - INTERVAL '30 days';

-- Keep detailed options quotes for 90 days
DELETE FROM options_quotes 
WHERE timestamp < NOW() - INTERVAL '90 days';

-- Keep detailed trades for 60 days
DELETE FROM options_trades 
WHERE timestamp < NOW() - INTERVAL '60 days';

-- Keep flow buckets for 30 days (detailed)
DELETE FROM flow_buckets 
WHERE bucket_time < NOW() - INTERVAL '30 days';

-- Historical data retention (keep indefinitely but can archive)
-- Keep historical_market_data for 5 years
-- Keep historical_options_quotes for 2 years
-- Keep historical_greek_exposures for 2 years
-- Keep historical_max_pain for 5 years
-- Keep historical_flow_summary for 5 years
\`\`\`

### Historical Data Collection Strategy

#### End-of-Day Processing
\`\`\`python
# workers/eod_processor.py
class EndOfDayProcessor:
    def __init__(self, db_session):
        self.db = db_session
        
    async def process_eod_data(self, trade_date: date):
        """Process end-of-day historical data"""
        
        # 1. Aggregate market data
        await self._aggregate_market_data(trade_date)
        
        # 2. Snapshot options quotes
        await self._snapshot_options_quotes(trade_date)
        
        # 3. Calculate and store Greek exposures
        await self._calculate_historical_greeks(trade_date)
        
        # 4. Calculate Max Pain for all expiries
        await self._calculate_historical_max_pain(trade_date)
        
        # 5. Aggregate flow data
        await self._aggregate_flow_data(trade_date)
        
        # 6. Calculate volatility metrics
        await self._calculate_volatility_metrics(trade_date)
        
        # 7. Clean up old real-time data
        await self._cleanup_old_data(trade_date)
        
    async def _aggregate_market_data(self, trade_date: date):
        """Aggregate intraday market data to daily OHLCV"""
        
        # Get all symbols that had activity
        symbols = self.db.query(MarketData.symbol).filter(
            MarketData.timestamp >= trade_date,
            MarketData.timestamp < trade_date + timedelta(days=1)
        ).distinct().all()
        
        for (symbol,) in symbols:
            # Get OHLCV for the day
            daily_data = self.db.query(
                func.first_value(MarketData.price).over(
                    partition_by=MarketData.symbol,
                    order_by=MarketData.timestamp
                ).label('open_price'),
                func.max(MarketData.price).label('high_price'),
                func.min(MarketData.price).label('low_price'),
                func.last_value(MarketData.price).over(
                    partition_by=MarketData.symbol,
                    order_by=MarketData.timestamp
                ).label('close_price'),
                func.sum(MarketData.volume).label('total_volume')
            ).filter(
                MarketData.symbol == symbol,
                MarketData.timestamp >= trade_date,
                MarketData.timestamp < trade_date + timedelta(days=1)
            ).first()
            
            if daily_data:
                historical_record = HistoricalMarketData(
                    symbol=symbol,
                    trade_date=trade_date,
                    open_price=daily_data.open_price,
                    high_price=daily_data.high_price,
                    low_price=daily_data.low_price,
                    close_price=daily_data.close_price,
                    volume=daily_data.total_volume
                )
                self.db.merge(historical_record)
                
        self.db.commit()
\`\`\`

#### Intraday Snapshots
\`\`\`python
# workers/snapshot_worker.py
class SnapshotWorker:
    def __init__(self, db_session):
        self.db = db_session
        
    async def take_hourly_snapshot(self):
        """Take hourly snapshot during market hours"""
        
        snapshot_time = datetime.utcnow()
        
        # Only during market hours (9:30 AM - 4:00 PM ET)
        if not self._is_market_hours(snapshot_time):
            return
            
        symbols = ['SPX', 'NDX', 'RUT', 'SPY', 'QQQ', 'IWM']
        
        for symbol in symbols:
            # Get current market data
            market_data = self.db.query(MarketData).filter(
                MarketData.symbol == symbol
            ).order_by(MarketData.timestamp.desc()).first()
            
            if not market_data:
                continue
                
            # Calculate current metrics
            flow_data = self._get_current_flow_metrics(symbol)
            greek_data = self._get_current_greek_metrics(symbol)
            
            snapshot = IntradaySnapshot(
                underlying_symbol=symbol,
                snapshot_time=snapshot_time,
                spot_price=market_data.price,
                total_call_volume=flow_data.get('call_volume', 0),
                total_put_volume=flow_data.get('put_volume', 0),
                call_put_ratio=flow_data.get('call_put_ratio', 0),
                net_gamma_exposure=greek_data.get('net_gamma', 0),
                max_pain_strike=greek_data.get('max_pain_strike', 0),
                vix_value=self._get_vix_value()
            )
            
            self.db.add(snapshot)
            
        self.db.commit()
\`\`\`

### Historical Data API Endpoints

\`\`\`python
# api/routes/historical_data.py
@router.get("/historical/market-data/{symbol}")
async def get_historical_market_data(
    symbol: str,
    start_date: date,
    end_date: date,
    db: Session = Depends(get_db)
):
    """Get historical market data for charting"""
    
    data = db.query(HistoricalMarketData).filter(
        HistoricalMarketData.symbol == symbol,
        HistoricalMarketData.trade_date >= start_date,
        HistoricalMarketData.trade_date <= end_date
    ).order_by(HistoricalMarketData.trade_date).all()
    
    return {
        "symbol": symbol,
        "data": [
            {
                "date": record.trade_date.isoformat(),
                "open": float(record.open_price),
                "high": float(record.high_price),
                "low": float(record.low_price),
                "close": float(record.close_price),
                "volume": record.volume
            }
            for record in data
        ]
    }

@router.get("/historical/max-pain/{symbol}")
async def get_historical_max_pain(
    symbol: str,
    expiry: date,
    days_back: int = 30,
    db: Session = Depends(get_db)
):
    """Get historical max pain progression"""
    
    start_date = date.today() - timedelta(days=days_back)
    
    data = db.query(HistoricalMaxPain).filter(
        HistoricalMaxPain.underlying_symbol == symbol,
        HistoricalMaxPain.expiration_date == expiry,
        HistoricalMaxPain.trade_date >= start_date
    ).order_by(HistoricalMaxPain.trade_date).all()
    
    return {
        "symbol": symbol,
        "expiry": expiry.isoformat(),
        "progression": [
            {
                "date": record.trade_date.isoformat(),
                "max_pain_strike": float(record.max_pain_strike),
                "max_pain_value": float(record.max_pain_value),
                "gamma_wall_strike": float(record.gamma_wall_strike),
                "spot_price": float(record.spot_price_at_calculation)
            }
            for record in data
        ]
    }

@router.get("/historical/volatility/{symbol}")
async def get_historical_volatility(
    symbol: str,
    days_back: int = 90,
    db: Session = Depends(get_db)
):
    """Get historical volatility metrics"""
    
    start_date = date.today() - timedelta(days=days_back)
    
    data = db.query(HistoricalVolatilityMetrics).filter(
        HistoricalVolatilityMetrics.symbol == symbol,
        HistoricalVolatilityMetrics.trade_date >= start_date,
        HistoricalVolatilityMetrics.trade_date <= start_date
    ).order_by(HistoricalVolatilityMetrics.trade_date).all()
    
    return {
        "symbol": symbol,
        "volatility_data": [
            {
                "date": record.trade_date.isoformat(),
                "realized_vol_5d": float(record.realized_volatility_5d or 0),
                "realized_vol_20d": float(record.realized_volatility_20d or 0),
                "implied_vol_avg": float(record.implied_volatility_avg or 0),
                "iv_rank": float(record.iv_rank or 0),
                "vix_value": float(record.vix_value or 0)
            }
            for record in data
        ]
    }
\`\`\`

### Data Archival Strategy

#### Cold Storage for Old Data
\`\`\`python
# archival/cold_storage.py
class ColdStorageManager:
    def __init__(self, db_session, s3_client=None):
        self.db = db_session
        self.s3_client = s3_client
        
    async def archive_old_data(self, cutoff_date: date):
        """Archive data older than cutoff_date to cold storage"""
        
        # Archive detailed options quotes older than 2 years
        old_quotes = self.db.query(HistoricalOptionsQuotes).filter(
            HistoricalOptionsQuotes.trade_date < cutoff_date
        ).all()
        
        if old_quotes:
            # Export to CSV/Parquet
            df = pd.DataFrame([
                {
                    'contract_id': q.contract_id,
                    'trade_date': q.trade_date,
                    'bid': q.bid,
                    'ask': q.ask,
                    'last': q.last,
                    'volume': q.volume,
                    'open_interest': q.open_interest,
                    'implied_volatility': q.implied_volatility
                }
                for q in old_quotes
            ])
            
            # Save to S3 or file system
            filename = f"archived_options_quotes_{cutoff_date}.parquet"
            if self.s3_client:
                # Upload to S3
                pass
            else:
                # Save locally
                df.to_parquet(f"archive/{filename}")
                
            # Delete from database
            self.db.query(HistoricalOptionsQuotes).filter(
                HistoricalOptionsQuotes.trade_date < cutoff_date
            ).delete()
            
            self.db.commit()
\`\`\`

### Historical Data Usage Examples

#### Frontend Integration
\`\`\`javascript
// Historical chart data loading
const loadHistoricalChart = async (symbol, metric, daysBack = 30) => {
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - (daysBack * 24 * 60 * 60 * 1000));
  
  const response = await fetch(
    `/api/historical/${metric}/${symbol}?start_date=${startDate.toISOString().split('T')[0]}&end_date=${endDate.toISOString().split('T')[0]}`
  );
  
  return await response.json();
};

// Usage in components
const maxPainHistory = await loadHistoricalChart('SPX', 'max-pain', 30);
const volatilityHistory = await loadHistoricalChart('SPX', 'volatility', 90);
\`\`\`

This comprehensive historical data strategy ensures you can:
1. **Track trends** over time for all key metrics
2. **Compare current values** to historical patterns
3. **Provide context** for unusual market conditions
4. **Support backtesting** and strategy development
5. **Maintain compliance** with data retention requirements
6. **Optimize storage costs** through archival strategies

## Caching Strategy

### Redis Cache Structure
The caching system uses a multi-level approach with different TTL values based on data criticality:

- **Market Data**: 30 seconds (most critical)
- **Options Quotes**: 1 minute (high priority)
- **Greek Calculations**: 2 minutes (medium priority)
- **Flow Data**: 5 minutes (standard)
- **OI Analysis**: 5 minutes (standard)
- **Max Pain Calculations**: 10 minutes (low priority)

### Cache Key Patterns
\`\`\`
market:{symbol}                    # Market data
options:{symbol}:{expiry}          # Options quotes
greeks:{symbol}:{expiry}           # Greek exposures
flow:{symbol}:{bucket}             # Flow data
oi:{symbol}:{expiry}               # Open interest data
maxpain:{symbol}:{expiry}          # Max pain calculations
\`\`\`

## API Rate Limiting Strategy

### Priority-Based Data Collection
Data collection is prioritized to ensure critical information is always fresh:

1. **Critical (30 seconds)**: SPX, NDX, RUT market data + 0DTE options
2. **High (1 minute)**: Weekly expiries for major indices + flow data
3. **Medium (2 minutes)**: Monthly expiries + single stock options
4. **Low (5 minutes)**: Quarterly expiries + dark pool data

### Rate Limits by Source
- **Polygon API**: 100 calls/minute (adjust based on plan)
- **CBOE Data**: 60 calls/minute
- **Concurrent Requests**: 10 for Polygon, 5 for CBOE

## Data Sources & Endpoints

### Polygon API Endpoints Required

1. **Market Data**
   - `/v2/aggs/ticker/{symbol}/prev` - Previous day data
   - `/v2/snapshot/locale/us/markets/stocks/tickers` - Real-time quotes

2. **Options Chain**
   - `/v3/reference/options/contracts` - Options contracts
   - `/v3/snapshot/options/{underlying}` - Options snapshot

3. **Options Quotes**
   - `/v3/quotes/{option_symbol}` - Real-time quotes
   - `/v2/aggs/ticker/{option_symbol}/range/{multiplier}/{timespan}/{from}/{to}` - Historical data

4. **Options Trades**
   - `/v3/trades/{option_symbol}` - Trade data
   - `/v2/aggs/ticker/{option_symbol}/prev` - Previous day aggregates

### CBOE Data Sources

1. **Volatility Indices**
   - VIX, VXN, RVX data
   - SKEW index data

2. **Market Statistics**
   - Put/Call ratios
   - Volume statistics

## Calculations & Formulas

### Greeks Calculations
All Greeks are calculated using the Black-Scholes model with real-time adjustments:

- **Delta**: Rate of change of option price with respect to underlying price
- **Gamma**: Rate of change of delta with respect to underlying price
- **Theta**: Time decay of option value
- **Vega**: Sensitivity to implied volatility changes
- **Rho**: Sensitivity to interest rate changes

### Exposure Calculations
- **Gamma Exposure (GEX)**: `Gamma × Open Interest × Spot Price² × 0.01`
- **Delta Exposure (DEX)**: `Delta × Open Interest × Spot Price × 100`
- **Vanna Exposure (VEX)**: `Vanna × Open Interest × Spot Price × 0.01`

### Max Pain Calculation
Max Pain is the strike price where the total value of puts and calls expires worthless, calculated by:
1. For each potential expiry price, calculate total pain for all option holders
2. Sum ITM value for all calls and puts at that price
3. Find the price that minimizes total pain

## Backend Code Implementation

### Project Structure
\`\`\`
options_analytics_platform/
├── api/                          # FastAPI application
│   ├── routes/                   # API endpoints
│   ├── dependencies.py           # Database and cache dependencies
│   └── main.py                   # FastAPI app initialization
├── models/                       # SQLAlchemy models
├── services/                     # Business logic layer
├── calculations/                 # Mathematical calculations
├── data_sources/                 # External API clients
├── data_pipeline/                # Data collection and processing
├── workers/                      # Background workers
├── cache/                        # Cache management
├── migrations/                   # Database migrations
└── config/                       # Configuration files
\`\`\`

### Key Service Endpoints

#### Market Data Endpoints
- `GET /api/market/overview` - Market overview for dashboard
- `GET /api/market/gamma-landscape/{symbol}` - Gamma landscape data
- `GET /api/market/oi-heatmap/{symbol}` - Open interest heatmap

#### Flow Data Endpoints
- `GET /api/flow/intraday-greeks/{symbol}` - Intraday Greeks chart data
- `GET /api/flow/options-volume/{symbol}` - Options volume chart data
- `GET /api/flow/live-flow` - Live flow tape data

#### Positioning Endpoints
- `GET /api/positioning/greek-exposures/{symbol}` - Greek exposures by strike
- `GET /api/positioning/dealer-exposure/{symbol}` - Dealer exposure map
- `GET /api/positioning/max-pain-gamma-wall/{symbol}` - Max pain and gamma wall

#### Open Interest Endpoints
- `GET /api/oi/profile-heatmap/{symbol}` - OI profile heatmap
- `GET /api/oi/changes` - OI changes table
- `GET /api/oi/distribution-curve/{symbol}` - OI distribution curve

#### Expiration Endpoints
- `GET /api/expiry/bar-chart` - Expiry bar chart data
- `GET /api/expiry/strike-heatmap/{symbol}` - Strike level expiry heatmap

#### Dark Pool Endpoints
- `GET /api/dark-pool/block-trades` - Block trades table
- `GET /api/dark-pool/unusual-trades` - Unusual trades scatter plot

## Database Calling Patterns

### Page Load Strategy
When each page loads, the frontend should call specific endpoints to populate visualizations:

**Market Overview Page (/):**
\`\`\`javascript
// Load market overview data
await Promise.all([
  fetch('/api/market/overview?tickers=SPX,NDX,RUT'),
  fetch('/api/market/gamma-landscape/SPX'),
  fetch('/api/market/oi-heatmap/SPX')
]);
\`\`\`

**Flow Page (/flow):**
\`\`\`javascript
// Load flow analysis data
await Promise.all([
  fetch('/api/flow/intraday-greeks/SPX'),
  fetch('/api/flow/options-volume/SPX'),
  fetch('/api/flow/live-flow?symbols=SPX,NDX,RUT')
]);
\`\`\`

**Positioning Page (/positioning):**
\`\`\`javascript
// Load positioning data
await Promise.all([
  fetch('/api/positioning/greek-exposures/SPX'),
  fetch('/api/positioning/dealer-exposure/SPX'),
  fetch('/api/positioning/max-pain-gamma-wall/SPX')
]);
\`\`\`

### Data Refresh Strategy
- **Real-time components**: Refresh every 30 seconds (live flow tape, market prices)
- **Analysis components**: Refresh every 2-5 minutes (Greeks, OI analysis)
- **Calculated metrics**: Refresh every 5-10 minutes (Max Pain, complex calculations)

## Installation & Deployment

### Prerequisites
- Python 3.11+
- PostgreSQL 15+
- Redis 7+
- Polygon API key (paid plan recommended)

### Environment Setup
\`\`\`bash
# Create virtual environment
python -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
cp .env.example .env
# Edit .env with your API keys and database URLs
\`\`\`

### Database Setup
\`\`\`bash
# Create database
createdb options_analytics_db

# Run migrations
alembic upgrade head

# Create indexes
psql options_analytics_db < sql/create_indexes.sql
\`\`\`

### Service Startup
\`\`\`bash
# Start API server
uvicorn api.main:app --host 0.0.0.0 --port 8000

# Start data collection worker
python -m workers.data_collector

# Start calculation worker
python -m workers.calculator_worker
\`\`\`

## Performance Optimization

### Database Optimization
- Use connection pooling (20 connections, 30 max overflow)
- Implement read replicas for heavy analytical queries
- Partition large tables by date
- Use materialized views for complex aggregations

### Cache Optimization
- Implement L1 (in-memory) and L2 (Redis) caching
- Use cache warming for frequently accessed data
- Implement intelligent cache invalidation
- Monitor cache hit rates and adjust TTL values

### API Optimization
- Implement response compression
- Use async/await throughout the application
- Batch database queries where possible
- Implement request/response caching

## Monitoring & Health Checks

### Health Check Endpoints
- `/health` - Basic application health
- `/health/database` - Database connectivity
- `/health/cache` - Cache connectivity
- `/health/data-freshness` - Data recency check

### Key Metrics to Monitor
- API response times
- Database query performance
- Cache hit rates
- Data collection success rates
- API rate limit usage
- Memory and CPU usage

### Alerting Thresholds
- Data older than 10 minutes
- API error rate > 5%
- Database connection failures
- Cache unavailability
- Rate limit approaching 80%

## Security Considerations

### API Security
- Implement API key authentication
- Use HTTPS for all communications
- Set up CORS policies
- Implement rate limiting per client

### Data Security
- Encrypt sensitive configuration
- Use environment variables for secrets
- Implement database connection encryption
- Regular security updates

## Scaling Considerations

### Horizontal Scaling
- Use load balancers for API servers
- Implement database read replicas
- Use Redis Cluster for cache scaling
- Container orchestration with Kubernetes

### Vertical Scaling
- Monitor resource usage patterns
- Scale database resources during market hours
- Implement auto-scaling policies
- Use SSD storage for database

This comprehensive guide provides the foundation for implementing a robust, scalable options analytics platform backend that can handle real-time data processing while maintaining performance and reliability.
