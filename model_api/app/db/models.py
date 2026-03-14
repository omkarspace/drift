"""
Database Models for ML Model Monitoring
SQLAlchemy models for PostgreSQL

Features:
- Partitioned predictions table by time range
- Slice metrics for fairness monitoring
- TTL support for data retention
"""

from datetime import datetime
from typing import Optional
from sqlalchemy import (
    Column, Integer, String, Float, DateTime, Boolean, 
    Text, ForeignKey, Index, UniqueConstraint
)
from sqlalchemy.orm import relationship, declarative_base

Base = declarative_base()


class User(Base):
    """User model for authentication"""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255))
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_login = Column(DateTime)
    
    # Relationships
    api_keys = relationship("APIKey", back_populates="user", cascade="all, delete-orphan")
    predictions = relationship("Prediction", back_populates="user")
    
    def __repr__(self):
        return f"<User {self.username}>"


class APIKey(Base):
    """API Key model for programmatic access"""
    __tablename__ = "api_keys"
    
    id = Column(Integer, primary_key=True, index=True)
    key_id = Column(String(50), unique=True, nullable=False, index=True)
    key_hash = Column(String(64), nullable=False)  # SHA-256 hash
    key_prefix = Column(String(20), nullable=False)  # For display
    name = Column(String(100), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    scopes = Column(String(255), default="predict")  # Comma-separated
    rate_limit = Column(Integer, default=1000)  # Requests per hour
    is_active = Column(Boolean, default=True)
    expires_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
    last_used_at = Column(DateTime)
    usage_count = Column(Integer, default=0)
    
    # Relationships
    user = relationship("User", back_populates="api_keys")
    
    def __repr__(self):
        return f"<APIKey {self.name}>"


class Prediction(Base):
    """
    Prediction log model
    
    NOTE: For production, this should be partitioned by time range.
    Run migration to create partitions: ALTER TABLE predictions ATTACH PARTITION...
    """
    __tablename__ = "predictions"
    
    id = Column(Integer, primary_key=True, index=True)
    prediction_uuid = Column(String(50), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    api_key_id = Column(Integer, ForeignKey("api_keys.id"))
    
    # Input features
    sepal_length = Column(Float, nullable=False)
    sepal_width = Column(Float, nullable=False)
    petal_length = Column(Float, nullable=False)
    petal_width = Column(Float, nullable=False)
    
    # Prediction results
    prediction = Column(Integer, nullable=False)
    confidence = Column(Float)
    
    # Metadata
    model_version = Column(String(50), default="1.0.0")
    processing_time_ms = Column(Float)
    request_id = Column(String(50), index=True)
    client_ip = Column(String(45))
    user_agent = Column(String(500))
    
    # Slice/segment information for fairness monitoring
    slice_name = Column(String(100))  # e.g., "region", "user_type"
    slice_value = Column(String(100))  # e.g., "US", "premium"
    
    # Feedback (ground truth)
    actual_class = Column(Integer)
    feedback_received_at = Column(DateTime)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    
    # Relationships
    user = relationship("User", back_populates="predictions")
    api_key = relationship("APIKey")
    
    # Indexes - optimized for common queries
    __table_args__ = (
        Index('idx_predictions_created', 'created_at'),
        Index('idx_predictions_user', 'user_id'),
        Index('idx_predictions_model_version', 'model_version'),
        Index('idx_predictions_slice', 'slice_name', 'slice_value'),
        Index('idx_predictions_model_time', 'model_version', 'created_at'),
    )
    
    def __repr__(self):
        return f"<Prediction {self.prediction_uuid}>"


class ModelVersion(Base):
    """Model version tracking"""
    __tablename__ = "model_versions"
    
    id = Column(Integer, primary_key=True, index=True)
    version = Column(String(50), unique=True, nullable=False, index=True)
    model_type = Column(String(100), nullable=False)
    description = Column(Text)
    accuracy = Column(Float)
    precision = Column(Float)
    recall = Column(Float)
    f1_score = Column(Float)
    training_date = Column(DateTime)
    deployment_date = Column(DateTime)
    is_active = Column(Boolean, default=False)
    is_production = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Model artifact reference (can be S3 path, etc.)
    artifact_path = Column(String(500))
    checksum = Column(String(64))  # SHA-256
    
    def __repr__(self):
        return f"<ModelVersion {self.version}>"


class SliceMetric(Base):
    """
    Per-segment model metrics for fairness monitoring.
    
    Tracks accuracy, precision, recall, TPR, FPR per segment
    to detect bias and ensure fair model behavior.
    """
    __tablename__ = "slice_metrics"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # Slice identification
    slice_name = Column(String(100), nullable=False, index=True)  # e.g., "region", "user_type"
    slice_value = Column(String(100), nullable=False)  # e.g., "US", "premium"
    
    # Model version this metric applies to
    model_version = Column(String(50), nullable=False, index=True)
    
    # Metrics for this slice
    sample_size = Column(Integer, nullable=False, default=0)
    predictions_count = Column(Integer, default=0)
    
    # Classification metrics
    accuracy = Column(Float)
    precision = Column(Float)
    recall = Column(Float)
    f1 = Column(Float)
    
    # Fairness-specific metrics
    true_positives = Column(Integer, default=0)
    false_positives = Column(Integer, default=0)
    true_negatives = Column(Integer, default=0)
    false_negatives = Column(Integer, default=0)
    
    # Calculated rates
    @property
    def tpr(self) -> Optional[float]:
        """True Positive Rate (Sensitivity/Recall)"""
        denom = self.true_positives + self.false_negatives
        return self.true_positives / denom if denom > 0 else None
    
    @property
    def fpr(self) -> Optional[float]:
        """False Positive Rate"""
        denom = self.false_positives + self.true_negatives
        return self.false_positives / denom if denom > 0 else None
    
    @property
    def fnr(self) -> Optional[float]:
        """False Negative Rate"""
        denom = self.true_positives + self.false_negatives
        return self.false_negatives / denom if denom > 0 else None
    
    @property
    def tnr(self) -> Optional[float]:
        """True Negative Rate (Specificity)"""
        denom = self.false_positives + self.true_negatives
        return self.true_negatives / denom if denom > 0 else None
    
    # Drift metrics for this slice
    slice_drift_score = Column(Float)  # Drift in this segment vs reference
    
    # Timestamp
    calculated_at = Column(DateTime, default=datetime.utcnow, index=True)
    window_start = Column(DateTime, nullable=False)
    window_end = Column(DateTime, nullable=False)
    
    # Constraints
    __table_args__ = (
        Index('idx_slice_model_time', 'slice_name', 'model_version', 'calculated_at'),
        UniqueConstraint('slice_name', 'slice_value', 'model_version', 'window_start', 
                      name='uq_slice_metric_per_window'),
    )
    
    def __repr__(self):
        return f"<SliceMetric {self.slice_name}={self.slice_value} v{self.model_version}>"


class OnlineDriftEvent(Base):
    """
    Store online drift detection events for auditing.
    """
    __tablename__ = "online_drift_events"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # Detector identification
    detector_type = Column(String(50), nullable=False)  # ADWIN, DDM, EDDM
    
    # Event details
    event_type = Column(String(20), nullable=False)  # 'drift', 'warning', 'reset'
    detection_value = Column(Float)
    
    # Context
    model_version = Column(String(50))
    window_size = Column(Integer)
    
    # Timestamp
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    
    __table_args__ = (
        Index('idx_drift_event_time', 'detector_type', 'created_at'),
    )
    
    def __repr__(self):
        return f"<OnlineDriftEvent {self.detector_type}={self.event_type}>"


class MonitoringMetric(Base):
    """Monitoring metrics storage"""
    __tablename__ = "monitoring_metrics"
    
    id = Column(Integer, primary_key=True, index=True)
    metric_name = Column(String(100), nullable=False, index=True)
    metric_type = Column(String(50), nullable=False)  # gauge, counter, histogram
    
    # Value and labels
    value = Column(Float, nullable=False)
    labels = Column(String(500))  # JSON string of labels
    
    # Timestamp
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    
    # Index for efficient queries
    __table_args__ = (
        Index('idx_metrics_name_time', 'metric_name', 'timestamp'),
    )
    
    def __repr__(self):
        return f"<MonitoringMetric {self.metric_name}={self.value}>"


class Alert(Base):
    """Alert history"""
    __tablename__ = "alerts"
    
    id = Column(Integer, primary_key=True, index=True)
    alert_name = Column(String(100), nullable=False, index=True)
    severity = Column(String(20), nullable=False)  # info, warning, critical
    message = Column(Text, nullable=False)
    
    # Metric context
    metric_name = Column(String(100))
    metric_value = Column(Float)
    threshold = Column(Float)
    
    # Status
    status = Column(String(20), default="firing", index=True)  # firing, resolved
    fired_at = Column(DateTime, default=datetime.utcnow)
    resolved_at = Column(DateTime)
    
    # Notifications
    notified_channels = Column(String(255))  # Comma-separated
    
    def __repr__(self):
        return f"<Alert {self.alert_name} status={self.status}>"


class AuditLog(Base):
    """Audit log for compliance"""
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    api_key_id = Column(Integer, ForeignKey("api_keys.id"))
    
    # Action details
    action = Column(String(100), nullable=False, index=True)
    resource = Column(String(100), nullable=False)
    resource_id = Column(String(100))
    
    # Request context
    method = Column(String(10))
    path = Column(String(500))
    ip_address = Column(String(45))
    user_agent = Column(String(500))
    
    # Result
    status_code = Column(Integer)
    error_message = Column(Text)
    
    # Timestamp
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    
    # Index
    __table_args__ = (
        Index('idx_audit_user_time', 'user_id', 'timestamp'),
        Index('idx_audit_action_time', 'action', 'timestamp'),
    )
    
    def __repr__(self):
        return f"<AuditLog action={self.action} user_id={self.user_id}>"
