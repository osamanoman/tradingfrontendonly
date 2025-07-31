.PHONY: help install setup start stop clean test lint format

help:
	@echo "Available commands:"
	@echo "  install     - Install dependencies"
	@echo "  setup       - Run full setup including Docker services"
	@echo "  start       - Start all services"
	@echo "  stop        - Stop all services"
	@echo "  clean       - Clean up containers and volumes"
	@echo "  test        - Run tests"
	@echo "  lint        - Run linting"
	@echo "  format      - Format code"
	@echo "  migrate     - Run database migrations"
	@echo "  shell       - Open database shell"

install:
	pip install -r requirements.txt

setup:
	chmod +x setup.sh
	./setup.sh

start:
	docker-compose up -d

stop:
	docker-compose down

clean:
	docker-compose down -v
	docker system prune -f

test:
	pytest tests/ -v --cov=.

lint:
	flake8 .
	mypy .

format:
	black .
	isort .

migrate:
	alembic upgrade head

shell:
	docker-compose exec postgres psql -U options_analytics -d options_analytics_db

logs:
	docker-compose logs -f

restart:
	docker-compose restart

build:
	docker-compose build

dev:
	uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
