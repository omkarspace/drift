#!/bin/bash
# Darpan Production Deploy Script

set -e

echo "🚀 Deploying Darpan ML Platform..."

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check required env vars
check_env() {
    if [ -z "$DATABASE_URL" ]; then
        echo -e "${YELLOW}⚠️  DATABASE_URL not set${NC}"
        exit 1
    fi
}

# Backend deploy
deploy_backend() {
    echo -e "${GREEN}📦 Deploying backend...${NC}"
    
    cd model_api
    
    # Install deps
    pip install -r requirements.txt
    
    # Run migrations
    alembic upgrade head
    
    # Start API
    uvicorn app.main:app --host 0.0.0.0 --port 8000 &
    
    echo -e "${GREEN}✅ Backend deployed${NC}"
}

# Frontend deploy
deploy_frontend() {
    echo -e "${GREEN}📦 Deploying frontend...${NC}"
    
    cd frontend
    
    # Install deps
    npm install
    
    # Build
    npm run build
    
    # Start (or deploy to Vercel/Netlify)
    npm run start &
    
    echo -e "${GREEN}✅ Frontend deployed${NC}"
}

# Health check
health_check() {
    echo -e "${GREEN}🔍 Running health checks...${NC}"
    
    # Check API
    curl -f http://localhost:8000/api/v1/health || exit 1
    
    # Check frontend
    curl -f http://localhost:3000 || exit 1
    
    echo -e "${GREEN}✅ All health checks passed${NC}"
}

# Main
main() {
    check_env
    
    deploy_backend
    deploy_frontend
    health_check
    
    echo -e "${GREEN}🎉 Deployment complete!${NC}"
    echo "API: http://localhost:8000"
    echo "Frontend: http://localhost:3000"
}

main "$@"