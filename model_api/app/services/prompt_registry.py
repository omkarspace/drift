"""Prompt registry service with versioning, diff, and auto-eval on change."""

import difflib
import logging
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)


class _InMemoryPromptStore:
    def __init__(self):
        self._prompts: Dict[str, dict] = {}

    def create(
        self,
        name: str,
        description: Optional[str],
        template: str,
        tags: Optional[List[str]],
    ) -> dict:
        pid = str(uuid.uuid4())
        now = datetime.utcnow().isoformat()
        version = {
            "version": 1,
            "template": template,
            "commit_message": "Initial version",
            "tags": tags or [],
            "created_at": now,
            "eval_results": None,
        }
        entry = {
            "id": pid,
            "name": name,
            "description": description or "",
            "tags": tags or [],
            "current_version": 1,
            "versions": [version],
            "created_at": now,
            "updated_at": now,
        }
        self._prompts[pid] = entry
        return entry

    def get(self, pid: str) -> Optional[dict]:
        return self._prompts.get(pid)

    def get_by_name(self, name: str) -> Optional[dict]:
        for p in self._prompts.values():
            if p["name"] == name:
                return p
        return None

    def list_all(self) -> List[dict]:
        return [
            {
                "id": p["id"],
                "name": p["name"],
                "description": p["description"],
                "tags": p["tags"],
                "current_version": p["current_version"],
                "version_count": len(p["versions"]),
                "created_at": p["created_at"],
                "updated_at": p["updated_at"],
            }
            for p in self._prompts.values()
        ]

    def add_version(
        self,
        pid: str,
        template: str,
        commit_message: Optional[str],
        tags: Optional[List[str]],
        eval_results: Optional[dict] = None,
    ) -> Optional[dict]:
        prompt = self._prompts.get(pid)
        if not prompt:
            return None
        now = datetime.utcnow().isoformat()
        next_ver = prompt["current_version"] + 1
        version = {
            "version": next_ver,
            "template": template,
            "commit_message": commit_message or f"Version {next_ver}",
            "tags": tags or [],
            "created_at": now,
            "eval_results": eval_results,
        }
        prompt["versions"].append(version)
        prompt["current_version"] = next_ver
        prompt["updated_at"] = now
        return version

    def diff(self, pid: str, from_version: int, to_version: int) -> Optional[dict]:
        prompt = self._prompts.get(pid)
        if not prompt:
            return None
        versions = {v["version"]: v for v in prompt["versions"]}
        fv = versions.get(from_version)
        tv = versions.get(to_version)
        if not fv or not tv:
            return None
        from_lines = fv["template"].splitlines(keepends=True)
        to_lines = tv["template"].splitlines(keepends=True)
        diff = list(difflib.unified_diff(from_lines, to_lines, n=3))
        additions = [
            line[1:].strip()
            for line in diff
            if line.startswith("+") and not line.startswith("+++")
        ]
        removals = [
            line[1:].strip()
            for line in diff
            if line.startswith("-") and not line.startswith("---")
        ]
        return {
            "from_template": fv["template"],
            "to_template": tv["template"],
            "additions": additions,
            "removals": removals,
        }


_store = _InMemoryPromptStore()


async def create_prompt(
    name: str, description: Optional[str], template: str, tags: Optional[List[str]]
) -> dict:
    existing = _store.get_by_name(name)
    if existing:
        raise ValueError(f"Prompt '{name}' already exists")
    return _store.create(name, description, template, tags)


async def get_prompt(pid: str) -> Optional[dict]:
    return _store.get(pid)


async def list_prompts() -> List[dict]:
    return _store.list_all()


async def create_version(
    pid: str,
    template: str,
    commit_message: Optional[str],
    tags: Optional[List[str]],
    auto_eval: bool = True,
) -> dict:
    prompt = _store.get(pid)
    if not prompt:
        raise ValueError(f"Prompt {pid} not found")

    eval_results = None
    if auto_eval:
        eval_results = await _auto_eval_prompt(template, prompt.get("name", pid))

    version = _store.add_version(pid, template, commit_message, tags, eval_results)
    if not version:
        raise ValueError(f"Prompt {pid} not found")
    return version


async def diff_versions(pid: str, from_version: int, to_version: int) -> dict:
    prompt = _store.get(pid)
    if not prompt:
        raise ValueError(f"Prompt {pid} not found")
    result = _store.diff(pid, from_version, to_version)
    if not result:
        raise ValueError(f"Version {from_version} or {to_version} not found")
    result["prompt_id"] = pid
    result["prompt_name"] = prompt["name"]
    result["from_version"] = from_version
    result["to_version"] = to_version
    return result


async def _auto_eval_prompt(
    template: str, prompt_name: str
) -> Optional[Dict[str, Any]]:
    try:
        from darpan_sdk.evaluators import (
            EvalSuite,
            EvalRunner,
            FaithfulnessEvaluator,
            RelevanceEvaluator,
            HallucinationEvaluator,
        )

        evaluators = [
            FaithfulnessEvaluator(),
            RelevanceEvaluator(),
            HallucinationEvaluator(),
        ]
        suite = EvalSuite(name=f"auto-{prompt_name}", evaluators=evaluators)
        runner = EvalRunner(suite)

        cases = [
            {
                "input": f"Using prompt: {template[:100]}...",
                "output": "<model response>",
                "expected_context": [template],
            },
        ]
        result = await runner.run(cases)
        return (
            result.to_dict()
            if hasattr(result, "to_dict")
            else {"summary": result.summary}
        )
    except ImportError:
        logger.warning("darpan_sdk.evaluators not installed, skipping auto-eval")
        return None
    except Exception as e:
        logger.warning(f"Auto-eval failed for {prompt_name}: {e}")
        return None
