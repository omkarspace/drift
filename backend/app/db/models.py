"""
Database Models for Darpan (दर्पण) Platform
SQLAlchemy models for PostgreSQL

Features:
- Partitioned reflections table by time range
- Slice metrics for high-fidelity monitoring
- TTL support for data retention
"""

from datetime import datetime
import uuid
from typing import Optional
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    DateTime,
    Boolean,
    Text,
    JSON,
    ForeignKey,
    Index,
    UniqueConstraint,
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
    tenant_id = Column(String(36), nullable=False, default=lambda: str(uuid.uuid4()))
    supabase_id = Column(String(255), unique=True, nullable=True)
    deleted_at = Column(DateTime, nullable=True)

    # Relationships
    api_keys = relationship(
        "APIKey", back_populates="user", cascade="all, delete-orphan"
    )
    reflections = relationship("Reflection", back_populates="user")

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


class Reflection(Base):
    """
    Mirror Reflection log model (The captured state of a prediction)

    NOTE: For production, this should be partitioned by time range.
    Run migration to create partitions: ALTER TABLE reflections ATTACH PARTITION...
    """

    __tablename__ = "reflections"

    id = Column(Integer, primary_key=True, index=True)
    reflection_uuid = Column(String(50), unique=True, nullable=False, index=True)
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
    workspace_id = Column(String(36), ForeignKey("workspaces.id"))

    # Feedback (ground truth)
    actual_class = Column(Integer)
    feedback_received_at = Column(DateTime)

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    # Relationships
    workspace = relationship("Workspace", back_populates="reflections")
    user = relationship("User", back_populates="reflections")
    api_key = relationship("APIKey")

    # Indexes - optimized for capturing reflections
    __table_args__ = (
        Index("idx_reflections_created", "created_at"),
        Index("idx_reflections_user", "user_id"),
        Index("idx_reflections_model_version", "model_version"),
        Index("idx_reflections_slice", "slice_name", "slice_value"),
        Index("idx_reflections_model_time", "model_version", "created_at"),
    )

    def __repr__(self):
        return f"<Reflection {self.reflection_uuid}>"


class Workspace(Base):
    __tablename__ = "workspaces"
    id = Column(String(36), primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    slug = Column(String(100), unique=True, nullable=False, index=True)
    owner_id = Column(String(36), nullable=False, index=True)
    plan = Column(String(20), default="free")
    settings = Column(Text, default="{}")
    created_at = Column(DateTime, default=datetime.utcnow)
    reflections = relationship("Reflection", back_populates="workspace")
    members = relationship(
        "WorkspaceMember", back_populates="workspace", cascade="all, delete-orphan"
    )
    invites = relationship(
        "WorkspaceInvite", back_populates="workspace", cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<Workspace {self.name} {self.id}>"


class WorkspaceMember(Base):
    """Workspace member."""

    __tablename__ = "workspace_members"

    id = Column(String(36), primary_key=True, index=True)
    workspace_id = Column(
        String(36), ForeignKey("workspaces.id"), nullable=False, index=True
    )
    user_id = Column(String(36), nullable=False, index=True)
    role = Column(String(20), nullable=False, default="viewer")
    joined_at = Column(DateTime, default=datetime.utcnow)

    workspace = relationship("Workspace", back_populates="members")

    __table_args__ = (
        UniqueConstraint("workspace_id", "user_id", name="uq_workspace_member"),
    )

    def __repr__(self):
        return f"<WorkspaceMember {self.user_id} role={self.role}>"


class WorkspaceInvite(Base):
    """Workspace invitation."""

    __tablename__ = "workspace_invitations"

    id = Column(String(36), primary_key=True, index=True)
    workspace_id = Column(
        String(36), ForeignKey("workspaces.id"), nullable=False, index=True
    )
    email = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="viewer")
    token = Column(String(64), unique=True, nullable=False, index=True)
    expires_at = Column(DateTime, nullable=False)
    created_by = Column(String(36), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    workspace = relationship("Workspace", back_populates="invites")

    def __repr__(self):
        return f"<WorkspaceInvite {self.email} token={self.token[:8]}...>"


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
    Per-segment model metrics for high-fidelity monitoring.

    Tracks accuracy, precision, recall, TPR, FPR per segment
    to detect reflective bias and ensure fair model behavior.
    """

    __tablename__ = "slice_metrics"

    id = Column(Integer, primary_key=True, index=True)

    # Slice identification
    slice_name = Column(
        String(100), nullable=False, index=True
    )  # e.g., "region", "user_type"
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
        Index("idx_slice_model_time", "slice_name", "model_version", "calculated_at"),
        UniqueConstraint(
            "slice_name",
            "slice_value",
            "model_version",
            "window_start",
            name="uq_slice_metric_per_window",
        ),
    )

    def __repr__(self):
        return (
            f"<SliceMetric {self.slice_name}={self.slice_value} v{self.model_version}>"
        )


class OnlineReflectionEvent(Base):
    """
    Store online reflection (drift) detection events for auditing.
    """

    __tablename__ = "online_reflection_events"

    id = Column(Integer, primary_key=True, index=True)

    # Detector identification
    detector_type = Column(String(50), nullable=False)  # ADWIN, DDM, EDDM

    # Event details
    event_type = Column(
        String(20), nullable=False
    )  # 'reflection_shift', 'warning', 'reset'
    detection_value = Column(Float)

    # Context
    model_version = Column(String(50))
    window_size = Column(Integer)

    # Timestamp
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    __table_args__ = (
        Index("idx_reflection_event_time", "detector_type", "created_at"),
    )

    def __repr__(self):
        return f"<OnlineReflectionEvent {self.detector_type}={self.event_type}>"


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
    __table_args__ = (Index("idx_metrics_name_time", "metric_name", "timestamp"),)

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
    status = Column(
        String(20), default="firing", index=True
    )  # firing, acknowledged, resolved
    fired_at = Column(DateTime, default=datetime.utcnow)
    acknowledged_at = Column(DateTime)
    resolved_at = Column(DateTime)

    # Notifications
    notified_channels = Column(String(255))  # Comma-separated

    def __repr__(self):
        return f"<Alert {self.alert_name} status={self.status}>"


class AlertRule(Base):
    """Custom alert rules for monitoring"""

    __tablename__ = "alert_rules"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    description = Column(Text)

    # Rule definition
    metric_name = Column(String(100), nullable=False)
    condition = Column(String(10), nullable=False)  # >, <, >=, <=, =
    threshold = Column(Float, nullable=False)
    severity = Column(String(20), default="warning")  # info, warning, critical

    # Notification channels
    channels = Column(String(255))  # Comma-separated: slack,email,webhook

    # Status
    is_active = Column(Boolean, default=True)

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<AlertRule {self.name} ({self.metric_name} {self.condition} {self.threshold})>"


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
        Index("idx_audit_user_time", "user_id", "timestamp"),
        Index("idx_audit_action_time", "action", "timestamp"),
    )

    def __repr__(self):
        return f"<AuditLog action={self.action} user_id={self.user_id}>"


class ABExperiment(Base):
    """A/B test experiment for comparing model versions"""

    __tablename__ = "ab_experiments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    model_a = Column(String(100), nullable=False)
    model_b = Column(String(100), nullable=False)
    traffic_split = Column(Float, default=0.5)
    status = Column(
        String(20), default="active", index=True
    )  # active, completed, paused
    created_at = Column(DateTime, default=datetime.utcnow)

    reflections = relationship(
        "ABReflection", back_populates="experiment", cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<ABExperiment {self.name} ({self.model_a} vs {self.model_b})>"


class ABReflection(Base):
    """Individual reflection recorded for A/B testing"""

    __tablename__ = "ab_reflections"

    id = Column(Integer, primary_key=True, index=True)
    experiment_id = Column(
        Integer,
        ForeignKey("ab_experiments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    model_version = Column(String(50), nullable=False, index=True)
    prediction = Column(Integer)
    actual = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)

    experiment = relationship("ABExperiment", back_populates="reflections")

    def __repr__(self):
        return f"<ABReflection exp={self.experiment_id} model={self.model_version}>"


class EvalDataset(Base):
    """Persisted evaluation dataset for RAG & LLM regression suites."""

    __tablename__ = "eval_datasets"

    id = Column(String(36), primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=True)
    cases = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    runs = relationship(
        "EvalRun", back_populates="dataset", cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<EvalDataset {self.name} ({len(self.cases or [])} cases)>"


class EvalRun(Base):
    """Persisted evaluation suite run and aggregated metric scores."""

    __tablename__ = "eval_runs"

    id = Column(String(36), primary_key=True, index=True)
    dataset_id = Column(
        String(36),
        ForeignKey("eval_datasets.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    suite_name = Column(String(255), nullable=False, index=True)
    evaluators = Column(JSON, nullable=False, default=list)
    summary_scores = Column(JSON, nullable=False, default=dict)
    results = Column(JSON, nullable=False, default=list)
    total_cases = Column(Integer, nullable=False, default=0)
    passed_cases = Column(Integer, nullable=False, default=0)
    pass_rate = Column(Float, nullable=False, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    dataset = relationship("EvalDataset", back_populates="runs")

    def __repr__(self):
        return f"<EvalRun {self.suite_name} pass_rate={self.pass_rate:.2f}>"
