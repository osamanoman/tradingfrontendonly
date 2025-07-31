#!/bin/bash

# Options Analytics Platform Setup Script

echo "🚀 Setting up Options Analytics Platform..."

# Check if Python 3.11+ is installed
python_version=$(python3 --version 2>&1 | grep -Po '(?<=Python )\d+\.\d+')
if [[ $(echo "$python_version >= 3.11" | bc -l) -eq 0 ]]; then
    echo "❌ Python 3.11+ is required. Current version: $python_version"
    exit 1
fi

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is required but not installed."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is required but not installed."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Create virtual environment
echo "📦 Creating Python virtual environment..."
python3 -m venv venv
source venv/bin/activate

# Upgrade pip
pip install --upgrade pip

# Install dependencies
echo "📥 Installing Python dependencies..."
pip install -r requirements.txt

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "⚙️ Creating .env file..."
    cat > .env << EOF
# Database Configuration
DATABASE_URL=postgresql://options_analytics:password@localhost/options_analytics_db

# Cache Configuration
REDIS_URL=redis://localhost:6379/0

# API Keys (REQUIRED - Add your actual keys)
POLYGON_API_KEY=your_polygon_api_key_here
CBOE_API_KEY=your_cboe_api_key_here

# Application Settings
LOG_LEVEL=INFO
ENVIRONMENT=development
SECRET_KEY=your-secret-key-here

# Rate Limiting
POLYGON_CALLS_PER_MINUTE=100
CBOE_CALLS_PER_MINUTE=60

# Cache TTL Settings (seconds)
MARKET_DATA_TTL=30
OPTIONS_QUOTES_TTL=60
GREEKS_TTL=120
FLOW_DATA_TTL=300
OI_DATA_TTL=300
CALCULATIONS_TTL=600
EOF
    echo "📝 Created .env file. Please update with your actual API keys!"
fi

# Create necessary directories
echo "📁 Creating project directories..."
mkdir -p {api,models,services,calculations,data_sources,data_pipeline,workers,cache,migrations/versions,config,tests,logs,sql}

# Create basic project structure files
echo "📄 Creating basic project files..."

# Create __init__.py files
touch api/__init__.py
touch models/__init__.py
touch services/__init__.py
touch calculations/__init__.py
touch data_sources/__init__.py
touch data_pipeline/__init__.py
touch workers/__init__.py
touch cache/__init__.py
touch config/__init__.py
touch tests/__init__.py

# Create basic main.py for FastAPI
cat > api/main.py << 'EOF'
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

app = FastAPI(
    title="Options Analytics Platform API",
    description="Real-time options analytics and flow data API",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Next.js frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "Options Analytics Platform API", "status": "running"}

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "options-analytics-api"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
EOF

# Create alembic.ini
cat > alembic.ini << 'EOF'
[alembic]
script_location = migrations
prepend_sys_path = .
version_path_separator = os
sqlalchemy.url = postgresql://options_analytics:password@localhost/options_analytics_db

[post_write_hooks]

[loggers]
keys = root,sqlalchemy,alembic

[handlers]
keys = console

[formatters]
keys = generic

[logger_root]
level = WARN
handlers = console
qualname =

[logger_sqlalchemy]
level = WARN
handlers =
qualname = sqlalchemy.engine

[logger_alembic]
level = INFO
handlers =
qualname = alembic

[handler_console]
class = StreamHandler
args = (sys.stderr,)
level = NOTSET
formatter = generic

[formatter_generic]
format = %(levelname)-5.5s [%(name)s] %(message)s
datefmt = %H:%M:%S
EOF

echo "🐳 Starting Docker services..."
docker-compose up -d postgres redis

# Wait for services to be ready
echo "⏳ Waiting for database to be ready..."
sleep 10

# Run database migrations (when implemented)
echo "🗄️ Database migrations will be run here once implemented..."

echo "✅ Setup complete!"
echo ""
echo "🎯 Next steps:"
echo "1. Update .env file with your actual API keys"
echo "2. Implement the database models and migrations"
echo "3. Start the API server: uvicorn api.main:app --reload"
echo "4. Start the data collection worker: python -m workers.data_collector"
echo ""
echo "🔗 Useful commands:"
echo "  - Start all services: docker-compose up -d"
echo "  - View logs: docker-compose logs -f"
echo "  - Stop services: docker-compose down"
echo "  - Access database: docker-compose exec postgres psql -U options_analytics -d options_analytics_db"
echo "  - Access Redis: docker-compose exec redis redis-cli"
EOF
