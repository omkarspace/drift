import json
import logging
from abc import ABC, abstractmethod
from typing import Optional

logger = logging.getLogger(__name__)


class JudgeModel(ABC):
    provider: str = "base"

    @abstractmethod
    async def judge(self, prompt: str, response: str, rubric: str) -> dict:
        ...


class OpenAIGuardJudge(JudgeModel):
    provider = "openai"

    def __init__(self, model: str = "gpt-4o-mini", api_key: Optional[str] = None, base_url: Optional[str] = None):
        self.model = model
        self.api_key = api_key
        self.base_url = base_url

    async def judge(self, prompt: str, response: str, rubric: str) -> dict:
        import httpx

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": f"You are an expert evaluator. {rubric}"},
                {"role": "user", "content": f"Input: {prompt}\n\nOutput: {response}\n\nEvaluate according to the rubric. Respond with valid JSON only: {{\"score\": 0.0-1.0, \"label\": \"pass/fail\", \"explanation\": \"...\"}}"},
            ],
            "temperature": 0.2,
            "max_tokens": 300,
        }

        url = f"{self.base_url.rstrip('/')}/chat/completions" if self.base_url else "https://api.openai.com/v1/chat/completions"

        async with httpx.AsyncClient() as client:
            resp = await client.post(url, headers=headers, json=payload, timeout=30)
            resp.raise_for_status()
            content = resp.json()["choices"][0]["message"]["content"]

        return self._parse(content)

    def _parse(self, content: str) -> dict:
        if "```json" in content:
            content = content.split("```json")[1].split("```")[0]
        elif "```" in content:
            content = content.split("```")[1].split("```")[0]
        return json.loads(content.strip())


class AnthropicJudge(JudgeModel):
    provider = "anthropic"

    def __init__(self, model: str = "claude-sonnet-4-20250514", api_key: Optional[str] = None):
        self.model = model
        self.api_key = api_key

    async def judge(self, prompt: str, response: str, rubric: str) -> dict:
        import httpx

        payload = {
            "model": self.model,
            "max_tokens": 300,
            "messages": [
                {"role": "user", "content": f"{rubric}\n\nInput: {prompt}\n\nOutput: {response}\n\nRespond with valid JSON only: {{\"score\": 0.0-1.0, \"label\": \"pass/fail\", \"explanation\": \"...\"}}"}
            ],
        }

        async with httpx.AsyncClient() as client:
            resp = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={"x-api-key": self.api_key, "anthropic-version": "2023-06-01", "Content-Type": "application/json"},
                json=payload,
                timeout=30,
            )
            resp.raise_for_status()
            content = resp.json()["content"][0]["text"]

        if "```json" in content:
            content = content.split("```json")[1].split("```")[0]
        elif "```" in content:
            content = content.split("```")[1].split("```")[0]
        return json.loads(content.strip())


class LocalJudge(JudgeModel):
    provider = "local"

    def __init__(self, model: str = "prometheus-2", base_url: str = "http://localhost:11434"):
        self.model = model
        self.base_url = base_url

    async def judge(self, prompt: str, response: str, rubric: str) -> dict:
        import httpx

        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": f"You are an expert evaluator. {rubric}"},
                {"role": "user", "content": f"Input: {prompt}\n\nOutput: {response}\n\nScore 1-5 then provide explanation."},
            ],
            "stream": False,
        }

        url = f"{self.base_url.rstrip('/')}/v1/chat/completions"

        async with httpx.AsyncClient() as client:
            resp = await client.post(url, json=payload, timeout=60)
            resp.raise_for_status()
            content = resp.json()["choices"][0]["message"]["content"]

        return self._parse(content)

    def _parse(self, content: str) -> dict:
        lines = content.strip().split("\n")
        score = 0.5
        explanation = content
        for line in lines:
            if "Score:" in line or "score:" in line.lower():
                parts = line.split(":")
                try:
                    raw = parts[-1].strip().split("/")[0]
                    score = float(raw) / 5.0
                except ValueError:
                    pass
        return {"score": score, "label": "pass" if score >= 0.5 else "fail", "explanation": explanation}
