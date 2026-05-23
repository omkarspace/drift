"""
Database seed script for development.
Creates sample data for testing.
"""

import os
import sys
import random
from datetime import datetime, timedelta

# Add project to path
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker


def get_db_url():
    """Get database URL from environment."""
    return os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/mlmonitoring")


def seed_models(session):
    """Seed models."""
    from model_api.app.models.database import Model
    
    models = [
        Model(
            id="model_churn_v2",
            name="Churn Prediction v2",
            type="Classification",
            framework="sklearn",
            status="active",
            drift_score=0.12,
            created_at=datetime.now() - timedelta(days=30)
        ),
        Model(
            id="model_fraud_detector",
            name="Fraud Detector",
            type="Classification",
            framework="xgboost",
            status="drift",
            drift_score=0.35,
            created_at=datetime.now() - timedelta(days=60)
        ),
        Model(
            id="model_recommendation",
            name="Recommendation Engine",
            type="Ranking",
            framework="pytorch",
            status="active",
            drift_score=0.05,
            created_at=datetime.now() - timedelta(days=90)
        ),
        Model(
            id="model_sentiment",
            name="Sentiment Analyzer",
            type="NLP",
            framework="transformers",
            status="inactive",
            drift_score=0.0,
            created_at=datetime.now() - timedelta(days=120)
        ),
    ]
    
    session.add_all(models)
    session.commit()
    print(f"Created {len(models)} models")


def seed_reflections(session):
    """Seed reflection data."""
    from model_api.app.models.database import Reflection
    
    model_ids = ["model_churn_v2", "model_fraud_detector", "model_recommendation"]
    reflections = []
    
    for _ in range(500):
        model_id = random.choice(model_ids)
        timestamp = datetime.now() - timedelta(
            hours=random.randint(0, 168),
            minutes=random.randint(0, 59)
        )
        
        if "churn" in model_id:
            prediction = {"class": random.choice(["churn", "no_churn"]), "probability": random.uniform(0.5, 0.99)}
            actual = {"class": random.choice(["churn", "no_churn"])}
            features = {
                "age": random.randint(18, 70),
                "tenure": random.randint(1, 60),
                "contract": random.choice(["monthly", "yearly", "two_year"]),
                "monthly_charge": random.uniform(20, 200),
                "total_charges": random.uniform(100, 5000)
            }
        elif "fraud" in model_id:
            prediction = {"is_fraud": random.choice([True, False]), "probability": random.uniform(0.3, 0.95)}
            actual = {"is_fraud": random.choice([True, False])}
            features = {
                "amount": random.uniform(1, 10000),
                "transaction_count": random.randint(1, 100),
                "account_age": random.randint(1, 3650),
                "country": random.choice(["US", "UK", "CA", "AU"])
            }
        else:
            prediction = {"items": [random.randint(1, 100) for _ in range(10)], "scores": [random.random() for _ in range(10)]}
            features = {"user_id": random.randint(1, 10000), "page_views": random.randint(1, 50)}
            actual = None
        
        reflections.append(Reflection(
            id=f"ref_{random.randint(100000, 999999)}",
            model_id=model_id,
            prediction=prediction,
            features=features,
            actual=actual,
            timestamp=timestamp,
            latency_ms=random.uniform(10, 200)
        ))
    
    session.add_all(reflections)
    session.commit()
    print(f"Created {len(reflections)} reflections")


def seed_alerts(session):
    """Seed alerts."""
    from model_api.app.models.database import Alert
    
    model_ids = ["model_churn_v2", "model_fraud_detector", "model_recommendation"]
    alerts = []
    
    alert_types = ["drift_detected", "model_degraded", "accuracy_drop", "latency_spike"]
    severities = ["info", "warning", "critical"]
    
    for i in range(50):
        model_id = random.choice(model_ids)
        created_at = datetime.now() - timedelta(
            hours=random.randint(0, 720)
        )
        
        alerts.append(Alert(
            id=f"alert_{i:04d}",
            model_id=model_id,
            type=random.choice(alert_types),
            severity=random.choice(severities),
            message=f"Sample alert {i+1}",
            acknowledged=random.choice([True, False]),
            created_at=created_at
        ))
    
    session.add_all(alerts)
    session.commit()
    print(f"Created {len(alerts)} alerts")


def seed_api_keys(session):
    """Seed API keys."""
    from model_api.app.models.database import APIKey
    
    keys = [
        APIKey(
            id="key_001",
            name="Development Key",
            key_hash="dummy_hash_1",
            key_prefix="dk_devxxx",
            scopes=["read:all", "write:reflections"],
            workspace_id="default",
            is_active=True,
            created_at=datetime.now() - timedelta(days=30)
        ),
        APIKey(
            id="key_002",
            name="Production Key",
            key_hash="dummy_hash_2",
            key_prefix="dk_prodxxx",
            scopes=["read:models", "read:reflections"],
            workspace_id="default",
            is_active=True,
            created_at=datetime.now() - timedelta(days=7)
        ),
    ]
    
    session.add_all(keys)
    session.commit()
    print(f"Created {len(keys)} API keys")


def seed_webhooks(session):
    """Seed webhooks."""
    from model_api.app.models.database import Webhook
    
    webhooks = [
        Webhook(
            id="wh_001",
            name="Slack Alerts",
            url="https://hooks.slack.com/services/xxx",
            events=["drift_detected", "model_degraded"],
            enabled=True,
            workspace_id="default",
            created_at=datetime.now() - timedelta(days=14)
        ),
        Webhook(
            id="wh_002",
            name="PagerDuty",
            url="https://events.pagerduty.com/v2/enqueue",
            events=["alert_triggered"],
            enabled=True,
            workspace_id="default",
            created_at=datetime.now() - timedelta(days=7)
        ),
    ]
    
    session.add_all(webhooks)
    session.commit()
    print(f"Created {len(webhooks)} webhooks")


def main():
    """Run all seed functions."""
    print("Seeding database...")
    
    engine = create_engine(get_db_url())
    Session = sessionmaker(bind=engine)
    session = Session()
    
    try:
        # Check if data already exists
        from model_api.app.models.database import Model
        existing = session.query(Model).first()
        if existing:
            response = input("Database already has data. Clear and reseed? [y/N]: ")
            if response.lower() != "y":
                print("Aborting.")
                return
            
            # Clear existing data
            session.query(APIKey).delete()
            session.query(Webhook).delete()
            session.query(Alert).delete()
            session.query(Reflection).delete()
            session.query(Model).delete()
            session.commit()
        
        seed_models(session)
        seed_reflections(session)
        seed_alerts(session)
        seed_api_keys(session)
        seed_webhooks(session)
        
        print("\n✅ Database seeded successfully!")
        
    except Exception as e:
        print(f"Error seeding database: {e}")
        session.rollback()
        sys.exit(1)
    finally:
        session.close()


if __name__ == "__main__":
    main()