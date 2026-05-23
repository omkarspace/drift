# High-Throughput Infrastructure

The backbone of Darpan's real-time capabilities - decoupled ingestion, OLAP storage, and stateless-to-stateful processing.

## Architecture Overview

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   darpan-sdk    │────▶│  Kafka/Redpanda  │────▶│  ClickHouse     │
│  (Producer)     │     │  (Buffer)        │     │  (OLAP Store)   │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                                            │
                                                            ▼
                                                 ┌─────────────────┐
                                                 │   Evidently AI  │
                                                 │   (Batch Jobs)  │
                                                 └─────────────────┘
                                                            │
                                                            ▼
                                                 ┌─────────────────┐
                                                 │   Prometheus    │
                                                 │   (Metrics)     │
                                                 └─────────────────┘
```

## 1. Decoupled Ingestion

Use Kafka or Redpanda to buffer incoming telemetry, ensuring the user's model latency is never affected by monitoring.

### Why Kafka?

```python
from kafka import KafkaProducer
import json

class DarpanProducer:
    def __init__(self, bootstrap_servers):
        self.producer = KafkaProducer(
            bootstrap_servers=bootstrap_servers,
            value_serializer=lambda v: json.dumps(v).encode('utf-8'),
            acks='all',           # Ensure delivery
            retries=3,
            max_in_flight_requests_per_connection=5
        )
    
    def send_reflection(self, reflection_data):
        """
        Non-blocking send - user's model is NEVER blocked
        """
        future = self.producer.send(
            'reflections',
            key=reflection_data['model_id'].encode(),
            value=reflection_data
        )
        # Fire and forget - or handle async if needed
        return future
```

### Kafka Topics

| Topic | Purpose | Partition Strategy |
|-------|---------|-------------------|
| `reflections` | Prediction logs | By model_id |
| `transmissions` | LLM calls | By workspace_id |
| `drift-results` | Calculated drift | By model_id |
| `alerts` | Triggered alerts | By severity |

### Redpanda Alternative

```yaml
# docker-compose.redpanda.yml
services:
  redpanda:
    image: redpandadata/redpanda:latest
    command: redpanda start --overprovisioned
    ports:
      - 9092:9092
      - 9644:9644
    environment:
      REDPANDA_ADVERTISED_KAFKA_API: "redpanda:9092"
```

### Consumer Groups

```python
from kafka import KafkaConsumer

consumer = KafkaConsumer(
    'reflections',
    bootstrap_servers=['localhost:9092'],
    group_id='drift-processor',
    auto_offset_reset='latest',
    value_deserializer=lambda m: json.loads(m.decode('utf-8'))
)

for message in consumer:
    process_reflection(message.value)
```

## 2. OLAP Storage

Replace PostgreSQL for metrics with ClickHouse to handle billions of rows and provide instant analytical queries.

### Why ClickHouse?

| Metric | PostgreSQL | ClickHouse |
|--------|------------|------------|
| 1B rows query | ~30s | <1s |
| Compression | 2x | 10x |
| Storage cost | $100/mo | $20/mo |
| Write throughput | 10K/s | 1M/s |

### ClickHouse Schema

```sql
-- Reflections table (fact table)
CREATE TABLE reflections (
    timestamp DateTime,
    model_id String,
    workspace_id String,
    features Nested(
        name String,
        value Float64
    ),
    reflection_value String,
    confidence Nullable(Float64),
    latency_ms UInt32,
    error Nullable(String)
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(timestamp)
ORDER BY (model_id, timestamp)
TTL timestamp + INTERVAL 90 DAY;

-- Aggregated metrics (materialized)
CREATE MATERIALIZED VIEW metrics_hourly
ENGINE = SummingMergeTree()
PARTITION BY toYYYYMMDD(model_id)
ORDER BY (model_id, hour)
AS SELECT
    toStartOfHour(timestamp) as hour,
    model_id,
    workspace_id,
    count() as reflection_count,
    avg(latency_ms) as avg_latency,
    quantile(0.99)(latency_ms) as p99_latency
FROM reflections
GROUP BY hour, model_id, workspace_id;
```

### Python Client

```python
from clickhouse_driver import Client

client = Client('localhost')

# Insert reflections
client.execute(
    """
    INSERT INTO reflections 
    (timestamp, model_id, workspace_id, features, reflection_value, confidence, latency_ms)
    VALUES
    """,
    [(now, 'model-1', 'ws-1', {'age': 34, 'income': 50000}, '1', 0.87, 45)]
)

# Fast analytical query
result = client.execute(
    """
    SELECT 
        model_id,
        quantile(0.95)(latency_ms) as p95,
        count() as total
    FROM reflections
    WHERE timestamp > now() - INTERVAL 1 HOUR
    GROUP BY model_id
    """
)
```

### ClickHouse Integration

```python
class ClickHouseWriter:
    def __init__(self, host='localhost', database='darpan'):
        self.client = Client(host)
        self.database = database
    
    def write_reflection(self, reflection):
        self.client.execute(
            f"INSERT INTO {self.database}.reflections VALUES",
            [(
                reflection['timestamp'],
                reflection['model_id'],
                reflection['workspace_id'],
                reflection['features'],  # Nested type
                reflection['reflection'],
                reflection.get('confidence'),
                reflection.get('latency_ms', 0)
            )]
        )
    
    def write_batch(self, reflections):
        """Batch write for efficiency"""
        self.client.execute(
            f"INSERT INTO {self.database}.reflections VALUES",
            reflections,
            # Execute in batches of 1000
            types=[]
        )
```

## 3. Stateless to Stateful

Move from real-time API processing to asynchronous batch processing for drift calculation.

### Current vs Target Architecture

**Current (Stateless):**
```
User Model → API (sync) → Evidently (compute) → Response
```
- Blocks user inference
- Can't handle high volume
- Expensive at scale

**Target (Stateful):**
```
User Model → Kafka → ClickHouse → Batch Job → Alerts
```
- Non-blocking
- Handles millions/minute
- Cost-effective

### Batch Processing Pipeline

```python
from datetime import datetime, timedelta

class DriftBatchProcessor:
    def __init__(self, clickhouse, evidently, alert_manager):
        self.clickhouse = clickhouse
        self.evidently = evidently
        self.alerts = alert_manager
    
    def run_hourly(self):
        """
        Run drift detection every hour
        """
        # 1. Fetch reference data
        reference = self.clickhouse.get_reference_data(
            model_id='churn-model',
            lookback_days=30
        )
        
        # 2. Fetch current data (last hour)
        current = self.clickhouse.get_current_data(
            model_id='churn-model',
            window=timedelta(hours=1)
        )
        
        # 3. Run Evidently (async)
        drift_result = self.evidently.calculate_drift(
            reference_data=reference,
            current_data=current
        )
        
        # 4. Store results
        self.clickhouse.store_drift_result(drift_result)
        
        # 5. Check thresholds and alert
        if drift_result.breaches:
            self.alerts.send(drift_result)
        
        return drift_result
```

### Scheduler

```python
# Kubernetes CronJob
# kubernetes/cronjob-drift-detector.yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: drift-detector
spec:
  schedule: "0 * * * *"  # Every hour
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: detector
            image: darpan/drift-detector:latest
            env:
            - name: CLICKHOUSE_HOST
              valueFrom:
                secretKeyRef:
                  name: darpan-secrets
                  key: clickhouse-host
          restartPolicy: OnFailure
```

### Data Flow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   SDK        │────▶│   Kafka      │────▶│ ClickHouse   │
│  (async)     │     │  (buffer)    │     │  (store)     │
└──────────────┘     └──────────────┘     └──────────────┘
                                                │
                                                ▼
                                         ┌──────────────┐
                                         │   Batch Job  │
                                         │  (hourly)    │
                                         └──────────────┘
                                                │
                           ┌────────────────────┼────────────────────┐
                           ▼                    ▼                    ▼
                    ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
                    │  Prometheus  │     │    Grafana   │     │   Alerts    │
                    │   (metrics)  │     │  (dashboards)│     │  (webhooks) │
                    └──────────────┘     └──────────────┘     └──────────────┘
```

## Implementation Roadmap

### Phase 1: Kafka Integration
- [ ] Set up Kafka/Redpanda cluster
- [ ] Update SDK to produce to Kafka
- [ ] Create consumer service
- [ ] Write to ClickHouse

### Phase 2: ClickHouse Migration
- [ ] Install ClickHouse
- [ ] Create schemas
- [ ] Migrate historical data
- [ ] Update queries

### Phase 3: Batch Processing
- [ ] Create drift calculation job
- [ ] Set up scheduler (CronJob)
- [ ] Implement alerting
- [ ] Add to Grafana

## Cost Comparison

| Setup | Monthly Cost | Throughput |
|-------|---------------|------------|
| Current (Postgres) | $500 | 10K/min |
| With Kafka + ClickHouse | $300 | 1M/min |

## Performance Targets

- **Ingestion**: 1M+ reflections/minute
- **Storage**: 90-day retention, <10x compression
- **Query**: <1s for any analytical query
- **Drift calculation**: <5 min for 1B rows