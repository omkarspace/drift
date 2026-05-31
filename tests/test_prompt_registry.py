"""
Tests for the Prompt Registry service and API.
"""

import pytest
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))


class TestPromptRegistryService:
    """Test prompt registry service directly."""

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_create_prompt(self):
        from app.services.prompt_registry import create_prompt
        prompt = await create_prompt(
            name="test-prompt",
            description="A test prompt",
            template="Answer the question: {input}",
            tags=["test", "qa"],
        )
        assert prompt["name"] == "test-prompt"
        assert prompt["current_version"] == 1
        assert len(prompt["versions"]) == 1

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_duplicate_name(self):
        from app.services.prompt_registry import create_prompt
        await create_prompt(name="dup-name", description="", template="Hello", tags=None)
        with pytest.raises(ValueError, match="already exists"):
            await create_prompt(name="dup-name", description="", template="World", tags=None)

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_get_prompt(self):
        from app.services.prompt_registry import create_prompt, get_prompt
        created = await create_prompt(name="get-test", description="", template="Hi", tags=None)
        fetched = await get_prompt(created["id"])
        assert fetched is not None
        assert fetched["id"] == created["id"]

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_get_prompt_not_found(self):
        from app.services.prompt_registry import get_prompt
        assert await get_prompt("nonexistent") is None

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_list_prompts(self):
        from app.services.prompt_registry import create_prompt, list_prompts
        await create_prompt(name="list-a", description="", template="A", tags=None)
        await create_prompt(name="list-b", description="", template="B", tags=None)
        prompts = await list_prompts()
        assert len(prompts) >= 2
        names = [p["name"] for p in prompts]
        assert "list-a" in names
        assert "list-b" in names

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_create_version(self):
        from app.services.prompt_registry import create_prompt, create_version
        prompt = await create_prompt(name="ver-test", description="", template="v1", tags=None)
        version = await create_version(
            pid=prompt["id"],
            template="v2 template",
            commit_message="Updated template",
            tags=["v2"],
            auto_eval=False,
        )
        assert version["version"] == 2
        assert version["template"] == "v2 template"
        assert version["commit_message"] == "Updated template"

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_create_version_not_found(self):
        from app.services.prompt_registry import create_version
        with pytest.raises(ValueError, match="not found"):
            await create_version("nonexistent", "template", None, None, auto_eval=False)

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_diff_versions(self):
        from app.services.prompt_registry import create_prompt, create_version, diff_versions
        prompt = await create_prompt(name="diff-test", description="", template="Hello {name}", tags=None)
        await create_version(prompt["id"], "Hi {name}", "Greeting change", None, auto_eval=False)

        result = await diff_versions(prompt["id"], 1, 2)
        assert result["from_version"] == 1
        assert result["to_version"] == 2
        assert result["prompt_name"] == "diff-test"

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_diff_not_found(self):
        from app.services.prompt_registry import create_prompt, diff_versions
        prompt = await create_prompt(name="diff-notfound", description="", template="X", tags=None)
        with pytest.raises(ValueError):
            await diff_versions(prompt["id"], 1, 99)

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_version_increments(self):
        from app.services.prompt_registry import create_prompt, create_version, get_prompt
        prompt = await create_prompt(name="increment", description="", template="v1", tags=None)
        assert prompt["current_version"] == 1

        await create_version(prompt["id"], "v2", None, None, auto_eval=False)
        await create_version(prompt["id"], "v3", None, None, auto_eval=False)

        updated = await get_prompt(prompt["id"])
        assert updated["current_version"] == 3
        assert len(updated["versions"]) == 3


class TestPromptRegistryAPI:
    """Test prompt registry API endpoints via TestClient."""

    @pytest.fixture(autouse=True)
    def setup(self):
        from model_api.app.main import app
        from starlette.testclient import TestClient
        self.client = TestClient(app, headers={"X-User-Role": "admin"})

    @pytest.mark.integration
    def test_create_prompt(self):
        resp = self.client.post("/api/v1/prompts", json={
            "name": "api-test-prompt",
            "description": "API test",
            "template": "Answer: {input}",
            "tags": ["api-test"],
        })
        assert resp.status_code == 201
        data = resp.json()
        assert data["name"] == "api-test-prompt"
        assert data["currentVersion"] == 1

    @pytest.mark.integration
    def test_create_duplicate(self):
        self.client.post("/api/v1/prompts", json={
            "name": "api-dup", "template": "Hello",
        })
        resp = self.client.post("/api/v1/prompts", json={
            "name": "api-dup", "template": "World",
        })
        assert resp.status_code == 409

    @pytest.mark.integration
    def test_list_prompts(self):
        resp = self.client.get("/api/v1/prompts")
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)

    @pytest.mark.integration
    def test_get_prompt(self):
        create = self.client.post("/api/v1/prompts", json={
            "name": "api-get", "template": "Test",
        })
        pid = create.json()["id"]
        resp = self.client.get(f"/api/v1/prompts/{pid}")
        assert resp.status_code == 200
        assert resp.json()["id"] == pid

    @pytest.mark.integration
    def test_get_prompt_not_found(self):
        resp = self.client.get("/api/v1/prompts/nonexistent")
        assert resp.status_code == 404

    @pytest.mark.integration
    def test_create_version(self):
        create = self.client.post("/api/v1/prompts", json={
            "name": "api-version", "template": "v1",
        })
        pid = create.json()["id"]
        resp = self.client.post(f"/api/v1/prompts/{pid}/versions", json={
            "template": "v2 template",
            "commitMessage": "Second version",
            "autoEval": False,
        })
        assert resp.status_code == 201
        assert resp.json()["version"] == 2

    @pytest.mark.integration
    def test_create_version_not_found(self):
        resp = self.client.post("/api/v1/prompts/nonexistent/versions", json={
            "template": "v2",
            "autoEval": False,
        })
        assert resp.status_code == 404

    @pytest.mark.integration
    def test_diff_versions(self):
        create = self.client.post("/api/v1/prompts", json={
            "name": "api-diff", "template": "Hello {name}",
        })
        pid = create.json()["id"]
        self.client.post(f"/api/v1/prompts/{pid}/versions", json={
            "template": "Hi {name}",
            "commitMessage": "Greeting change",
            "autoEval": False,
        })
        resp = self.client.post("/api/v1/prompts/diff", json={
            "promptId": pid,
            "fromVersion": 1,
            "toVersion": 2,
        })
        assert resp.status_code == 200
        data = resp.json()
        assert data["fromVersion"] == 1
        assert data["toVersion"] == 2
