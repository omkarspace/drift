"""
Tests for WorkspaceService (ORM-backed).
Uses SQLite in-memory to avoid requiring PostgreSQL.
"""

from contextlib import contextmanager

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.db.models import Base
from app.db.database import DatabaseManager
from app.services.workspace import WorkspaceService


@pytest.fixture(autouse=True)
def _sqlite_overrides(monkeypatch):
    """Override DatabaseManager to use SQLite in-memory."""
    engine = create_engine("sqlite:///:memory:", echo=False)
    Base.metadata.create_all(bind=engine)
    session_factory = sessionmaker(
        bind=engine, autocommit=False, autoflush=False, expire_on_commit=False
    )

    @contextmanager
    def mock_get_session():
        session = session_factory()
        try:
            yield session
            session.commit()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    monkeypatch.setattr(DatabaseManager, "get_session", mock_get_session)


@pytest.fixture
def svc():
    return WorkspaceService()


class TestWorkspaceCreate:
    def test_create_workspace(self, svc):
        ws = svc.create_workspace(name="My Workspace", owner_id="user_1")
        assert ws.id.startswith("ws_")
        assert ws.name == "My Workspace"
        assert ws.slug == "my-workspace"
        assert ws.owner_id == "user_1"
        assert ws.plan == "free"

    def test_create_workspace_adds_owner_as_admin(self, svc):
        ws = svc.create_workspace(name="Test", owner_id="user_2")
        members = svc.list_members(ws.id)
        assert len(members) == 1
        assert members[0].user_id == "user_2"
        assert members[0].role == "admin"


class TestWorkspaceQuery:
    def test_get_workspace_exists(self, svc):
        ws = svc.create_workspace(name="Find Me", owner_id="user_1")
        found = svc.get_workspace(ws.id)
        assert found is not None
        assert found.name == "Find Me"

    def test_get_workspace_not_found(self, svc):
        assert svc.get_workspace("nonexistent") is None

    def test_list_workspaces(self, svc):
        svc.create_workspace(name="A", owner_id="user_x")
        svc.create_workspace(name="B", owner_id="user_x")

        workspaces = svc.list_workspaces("user_x")
        assert len(workspaces) == 2

    def test_list_workspaces_other_user_not_included(self, svc):
        svc.create_workspace(name="Private", owner_id="user_a")
        assert svc.list_workspaces("user_b") == []


class TestWorkspaceMembers:
    def test_add_member(self, svc):
        ws = svc.create_workspace(name="Team", owner_id="owner")
        member = svc.add_member(ws.id, "user_new", role="editor")
        assert member is not None
        assert member.user_id == "user_new"
        assert member.role == "editor"

    def test_add_duplicate_member_returns_none(self, svc):
        ws = svc.create_workspace(name="Team", owner_id="owner")
        svc.add_member(ws.id, "dup_user", role="viewer")
        dup = svc.add_member(ws.id, "dup_user", role="editor")
        assert dup is None

    def test_remove_member(self, svc):
        ws = svc.create_workspace(name="Team", owner_id="owner")
        svc.add_member(ws.id, "remove_me", role="viewer")
        assert svc.remove_member(ws.id, "remove_me") is True
        members = svc.list_members(ws.id)
        assert len(members) == 1

    def test_remove_nonexistent_member(self, svc):
        ws = svc.create_workspace(name="Team", owner_id="owner")
        assert svc.remove_member(ws.id, "nobody") is False

    def test_update_member_role(self, svc):
        ws = svc.create_workspace(name="Team", owner_id="owner")
        svc.add_member(ws.id, "promote_me", role="viewer")
        updated = svc.update_member_role(ws.id, "promote_me", "admin")
        assert updated is not None
        assert updated.role == "admin"

    def test_list_members(self, svc):
        ws = svc.create_workspace(name="Team", owner_id="owner")
        svc.add_member(ws.id, "m1", role="editor")
        svc.add_member(ws.id, "m2", role="viewer")
        members = svc.list_members(ws.id)
        assert len(members) == 3  # owner + m1 + m2


class TestPermissions:
    def test_owner_is_admin(self, svc):
        ws = svc.create_workspace(name="Perms", owner_id="admin_user")
        assert svc.check_permission(ws.id, "admin_user", "admin") is True

    def test_viewer_cannot_manage(self, svc):
        ws = svc.create_workspace(name="Perms", owner_id="owner")
        svc.add_member(ws.id, "viewer_user", role="viewer")
        assert svc.check_permission(ws.id, "viewer_user", "admin") is False

    def test_editor_can_write(self, svc):
        ws = svc.create_workspace(name="Perms", owner_id="owner")
        svc.add_member(ws.id, "editor_user", role="editor")
        assert svc.check_permission(ws.id, "editor_user", "editor") is True

    def test_non_member_has_no_access(self, svc):
        ws = svc.create_workspace(name="Perms", owner_id="owner")
        assert svc.check_permission(ws.id, "stranger", "viewer") is False


class TestWorkspaceInvites:
    def test_create_invite(self, svc):
        ws = svc.create_workspace(name="Invites", owner_id="owner")
        invite = svc.invite_member(ws.id, "new@example.com", "editor", "owner")
        assert invite.id.startswith("inv_")
        assert invite.email == "new@example.com"
        assert invite.role == "editor"
        assert invite.token is not None
        assert invite.expires_at is not None

    def test_accept_invite(self, svc):
        ws = svc.create_workspace(name="Invites", owner_id="owner")
        invite = svc.invite_member(ws.id, "join@example.com", "viewer", "owner")

        member = svc.accept_invite(invite.token, "new_user")
        assert member is not None
        assert member.user_id == "new_user"
        assert member.role == "viewer"

        members = svc.list_members(ws.id)
        assert any(m.user_id == "new_user" for m in members)

    def test_accept_invalid_token(self, svc):
        assert svc.accept_invite("bad_token", "user") is None


class TestWorkspaceSettings:
    def test_get_default_settings(self, svc):
        ws = svc.create_workspace(name="Settings", owner_id="owner")
        settings = svc.get_workspace_settings(ws.id)
        assert settings == {}

    def test_update_and_get_settings(self, svc):
        ws = svc.create_workspace(name="Settings", owner_id="owner")
        svc.update_workspace_settings(ws.id, {"drift_threshold": 0.3, "alerts": True})
        settings = svc.get_workspace_settings(ws.id)
        assert settings["drift_threshold"] == 0.3
        assert settings["alerts"] is True
