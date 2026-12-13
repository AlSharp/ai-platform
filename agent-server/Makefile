COMPOSE = docker compose --env-file .env -f compose.yml
COMPOSE_PROD = docker compose --env-file .env.production -f compose.yml -f compose.production.yml
OKTRADE_API_GATEWAY = applications/oktrade/api-gateway
OKTRADE_CORE = applications/oktrade/oktrade-core
OKTRADE_DASHBOARD_UI = applications/oktrade/dashboard
OKTRADE_JOURNAL_API = applications/oktrade/trading-journal/api

.PHONY: db-up db-down db-status db-logs db-migrate db-migrate-status oktrade-api-gateway-dev oktrade-core-dev oktrade-journal-dev oktrade-dashboard-dev oktrade-dashboard-build oktrade-journal-build oktrade-journal-typecheck prod-up prod-status postgres-start postgres-status

db-up:
	$(COMPOSE) up -d postgres

db-down:
	$(COMPOSE) stop postgres

db-status:
	$(COMPOSE) ps

db-logs:
	$(COMPOSE) logs -f postgres

db-migrate:
	APP_ENV_FILE=../../.env.migration $(COMPOSE) --profile tools run --rm oktrade-migrate up

db-migrate-status:
	APP_ENV_FILE=../../.env.migration $(COMPOSE) --profile tools run --rm oktrade-migrate status

oktrade-api-gateway-dev:
	npm --prefix $(OKTRADE_API_GATEWAY) run dev

oktrade-core-dev:
	npm --prefix $(OKTRADE_CORE) run dev

oktrade-dashboard-dev:
	npm --prefix $(OKTRADE_DASHBOARD_UI) run dev

oktrade-dashboard-build:
	npm --prefix $(OKTRADE_DASHBOARD_UI) run build

oktrade-journal-dev:
	npm --prefix $(OKTRADE_JOURNAL_API) run dev

oktrade-journal-build:
	npm --prefix $(OKTRADE_JOURNAL_API) run build

oktrade-journal-typecheck:
	npm --prefix $(OKTRADE_JOURNAL_API) run typecheck

prod-up:
	$(COMPOSE_PROD) up -d

prod-status:
	$(COMPOSE_PROD) ps

postgres-start:
	docker exec -it agent-server-postgres-1 psql -U postgres -d oktrade

postgres-status:
	docker exec agent-server-postgres-1 pg_isready -U postgres -d oktrade