#!/bin/bash
# Load Testing Runner Script
# Usage: ./scripts/run_load_test.sh [locust|k6] [smoke|load|stress|spike]

set -e

# Configuration
API_URL="${API_URL:-http://localhost:8000}"
API_KEY="${API_KEY:-test_api_key_123}"
TEST_TYPE="${1:-k6}"
SCENARIO="${2:-load}"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}=== ML Model API Load Testing ===${NC}"
echo "URL: $API_URL"
echo "Test: $TEST_TYPE"
echo "Scenario: $SCENARIO"
echo ""

# Check if services are running
echo -e "${YELLOW}Checking API health...${NC}"
if ! curl -sf "$API_URL/health" > /dev/null; then
    echo -e "${RED}ERROR: API is not running at $API_URL${NC}"
    exit 1
fi
echo -e "${GREEN}API is healthy!${NC}"
echo ""

# Run the appropriate test
case "$TEST_TYPE" in
  locust)
    echo -e "${YELLOW}Running Locust tests...${NC}"
    
    # Check if locust is installed
    if ! command -v locust &> /dev/null; then
        echo "Installing Locust..."
        pip install locust
    fi
    
    locust -f tests/load/locustfile.py \
      --host="$API_URL" \
      --headless \
      --users 50 \
      --spawn-rate 10 \
      --run-time 1m \
      --html reports/locust-report.html \
      --csv reports/locust-data
    ;;
    
  k6)
    echo -e "${YELLOW}Running K6 tests...${NC}"
    
    # Check if k6 is installed
    if ! command -v k6 &> /dev/null; then
        echo "Installing K6..."
        # Install K6
        sudo gpg -k
        sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
        echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
        sudo apt-get update
        sudo apt-get install k6
    fi
    
    # Create reports directory
    mkdir -p reports
    
    # Run K6 with selected scenario
    K6_BASE_URL="$API_URL" \
    K6_API_KEY="$API_KEY" \
    K6_VUS=50 \
    K6_DURATION=1m \
    k6 run \
      --out json=reports/k6-results.json \
      tests/load/k6-api-test.js
    ;;
    
  *)
    echo -e "${RED}Unknown test type: $TEST_TYPE${NC}"
    echo "Usage: $0 [locust|k6] [smoke|load|stress|spike]"
    exit 1
    ;;
esac

echo ""
echo -e "${GREEN}=== Tests Complete ===${NC}"
echo "Reports saved to: reports/"
