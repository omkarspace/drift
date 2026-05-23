"""
Database models for Darpan.
"""

from datetime import datetime
from typing import Optional
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, Text,
    ForeignKey, Index, JSON
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship

Base = declarative_base()


class Model(Base):
    """ML Model metadata."""
    __tablename__ = "models"
    
    id = Column(String, primary_key=True)
    name = Column(String(100), nullable=False)
    type = Column(String(50), nullable=False)  # Classification, Regression, etc.
    framework = Column(String(50), nullable=False)  # sklearn, pytorch, etc.
    status = Column(String(20), default="active")  # active, drift, inactive
    drift_score = Column(Float, default=0.0)
    description = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    workspace_id = Column(String, default="default")
    
    reflections = relationship("Reflection", back_populates="model")
    alerts = relationship("Alert", back_populates="model")
    
    __table_args__ = (
        Index('idx_workspace_id', 'workspace_id'),
    )


class Reflection(Base):
    """Prediction log entry."""
    __tablename__ = "reflections"
    
    id = Column(String, primary_key=True)
    model_id = Column(String, ForeignKey("models.id"), nullable=False)
    prediction = Column(JSON, nullable=False)
    features = Column(JSON, nullable=False)
    actual = Column(JSON)
    timestamp = Column(DateTime, default=datetime.utcnow)
    latency_ms = Column(Float)
    workspace_id = Column(String, default="default")
    
    model = relationship("Model", back_populates="reflections")
    
    __table_args__ = (
        Index('idx_model_timestamp', 'model_id', 'timestamp'),
        Index('idx_workspace_timestamp', 'workspace_id', 'timestamp'),
    )


class Alert(Base):
    """Alert notification."""
    __tablename__ = "alerts"
    
    id = Column(String, primary_key=True)
    model_id = Column(String, ForeignKey("models.id"), nullable=False)
    type = Column(String(50), nullable=False)  # drift_detected, model_degraded, etc.
    severity = Column(String(20), nullable=False)  # info, warning, critical
    message = Column(Text, nullable=False)
    acknowledged = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    acknowledged_at = Column(DateTime)
    workspace_id = Column(String, default="default")
    
    model = relationship("Model", back_populates="alerts")
    
    __table_args__ = (
        Index('idx_model_created', 'model_id', 'created_at'),
        Index('idx_workspace_severity', 'workspace_id', 'severity'),
    )


class APIKey(Base):
    """API Key for programmatic access."""
    __tablename__ = "api_keys"
    
    id = Column(String, primary_key=True)
    name = Column(String(100), nullable=False)
    key_hash = Column(String(256), nullable=False)
    key_prefix = Column(String(20), nullable=False)
    scopes = Column(JSON, default=list)
    workspace_id = Column(String, default="default")
    user_id = Column(String)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    expires_at = Column(DateTime)
    last_used_at = Column(DateTime)
    
    __table_args__ = (
        Index('idx_workspace_id', 'workspace_id'),
    )


class Webhook(Base):
    """Webhook configuration."""
    __tablename__ = "webhooks"
    
    id = Column(String, primary_key=True)
    name = Column(String(100), nullable=False)
    url = Column(String(500), nullable=False)
    events = Column(JSON, default=list)
    secret = Column(String(256))
    enabled = Column(Boolean, default=True)
    workspace_id = Column(String, default="default")
    created_at = Column(DateTime, default=datetime.utcnow)
    last_triggered_at = Column(DateTime)
    failure_count = Column(Integer, default=0)
    
    __table_args__ = (
        Index('idx_workspace_id', 'workspace_id'),
    )


class Notification(Base):
    """User notification."""
    __tablename__ = "notifications"
    
    id = Column(String, primary_key=True)
    type = Column(String(50), nullable=False)
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    severity = Column(String(20), default="info")
    model_id = Column(String)
    workspace_id = Column(String, default="default")
    user_id = Column(String)
    read = Column(Boolean, default=False)
    action_url = Column(String(500))
    created_at = Column(DateTime, default=datetime.utcnow)
    
    __table_args__ = (
        Index('idx_workspace_read', 'workspace_id', 'read'),
        Index('idx_user_created', 'user_id', 'created_at'),
    )


class AuditLog(Base):
    """Audit log for SOC2 compliance."""
    __tablename__ = "audit_log"
    
    id = Column(String, primary_key=True)
    action = Column(String(100), nullable=False)
    resource_type = Column(String(50), nullable=False)
    resource_id = Column(String)
    user_id = Column(String, nullable=False)
    workspace_id = Column(String, default="default")
    details = Column(JSON)
    ip_address = Column(String(45))
    user_agent = Column(String(500))
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    __table_args__ = (
        Index('idx_workspace_timestamp', 'workspace_id', 'timestamp'),
        Index('idx_user_timestamp', 'user_id', 'timestamp'),
    )


class Workspace(Base):
    """Multi-tenant workspace."""
    __tablename__ = "workspaces"
    
    id = Column(String, primary_key=True)
    name = Column(String(100), nullable=False)
    slug = Column(String(100), nullable=False, unique=True)
    owner_id = Column(String, nullable=False)
    plan = Column(String(20), default="free")
    settings = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    __table_args__ = (
        Index('idx_owner_id', 'owner_id'),
    )


class WorkspaceMember(Base):
    """Workspace member."""
    __tablename__ = "workspace_members"
    
    id = Column(String, primary_key=True)
    workspace_id = Column(String, ForeignKey("workspaces.id"), nullable=False)
    user_id = Column(String, nullable=False)
    role = Column(String(20), nullable=False)  # admin, editor, viewer
    joined_at = Column(DateTime, default=datetime.utcnow)
    
    __table_args__ = (
        Index('idx_workspace_user', 'workspace_id', 'user_id', unique=True),
    )


class DataResidencyConfig(Base):
    __tablename__ = "data_residency_configs"

    id = Column(Integer, primary_key=True, index=True)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"), nullable=False, unique=True)
    preferred_region = Column(String(50), nullable=False, default="us-east-1")
    compliance_standard = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class DriftHistory(Base):
    """Historical drift scores."""
    __tablename__ = "drift_history"
    
    id = Column(String, primary_key=True)
    model_id = Column(String, nullable=False)
    score = Column(Float, nullable=False)
    status = Column(String(20))  # ok, warning, critical
    components = Column(JSON)  # drift by component
    checked_at = Column(DateTime, default=datetime.utcnow)
    workspace_id = Column(String, default="default")
    
    __table_args__ = (
        Index('idx_model_checked', 'model_id', 'checked_at'),
    )


def get_engine(database_url: str):
    """Create database engine."""
    from sqlalchemy import create_engine
    return create_engine(database_url)


def init_db(database_url: str):
    """Initialize database tables."""
    engine = get_engine(database_url)
    Base.metadata.create_all(engine)
    return engine