"""
Tests for Darpan LLM-as-Judge evaluators.

These tests use heuristic fallback mode (no judge model API key required).
"""

import pytest
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'sdk'))


class TestFaithfulnessEvaluator:
    """Faithfulness: are response claims supported by context?"""

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_fully_faithful(self):
        from darpan_sdk.evaluators import FaithfulnessEvaluator
        eval = FaithfulnessEvaluator()
        result = await eval.evaluate(
            input="What is Python?",
            output="Python is a programming language created by Guido van Rossum.",
            expected_context=["Python is a programming language created by Guido van Rossum in 1991."],
        )
        assert result.score >= 0.7
        assert result.passed is True

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_unfaithful(self):
        from darpan_sdk.evaluators import FaithfulnessEvaluator
        eval = FaithfulnessEvaluator()
        result = await eval.evaluate(
            input="What is Python?",
            output="Python is a type of snake found in South America.",
            expected_context=["Python is a programming language created by Guido van Rossum."],
        )
        assert result.score < 0.7

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_empty_context(self):
        from darpan_sdk.evaluators import FaithfulnessEvaluator
        eval = FaithfulnessEvaluator()
        result = await eval.evaluate(
            input="Hello",
            output="Hi there!",
            expected_context=[],
        )
        assert result.score == 0

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_custom_threshold(self):
        from darpan_sdk.evaluators import FaithfulnessEvaluator
        eval = FaithfulnessEvaluator(threshold=0.9)
        result = await eval.evaluate(
            input="What is AI?",
            output="AI is artificial intelligence.",
            expected_context=["AI stands for Artificial Intelligence."],
        )
        assert result.passed == (result.score >= 0.9)


class TestHallucinationEvaluator:
    """Hallucination: are there fabricated claims?"""

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_no_hallucination(self):
        from darpan_sdk.evaluators import HallucinationEvaluator
        eval = HallucinationEvaluator()
        result = await eval.evaluate(
            input="What is RAG?",
            output="RAG is retrieval augmented generation.",
            expected_context=["RAG stands for Retrieval Augmented Generation."],
        )
        assert result.score >= 0.8

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_hallucination_detected(self):
        from darpan_sdk.evaluators import HallucinationEvaluator
        eval = HallucinationEvaluator()
        result = await eval.evaluate(
            input="What is RAG?",
            output="RAG is a type of pasta dish from Italy. It also improves retrieval quality.",
            expected_context=["RAG stands for Retrieval Augmented Generation in AI."],
        )
        assert result.score < 0.8

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_no_context_returns_warning(self):
        from darpan_sdk.evaluators import HallucinationEvaluator
        eval = HallucinationEvaluator()
        result = await eval.evaluate(
            input="Hi",
            output="Hello world",
            expected_context=[],
        )
        assert result.passed is False


class TestRelevanceEvaluator:
    """Relevance: does the response address the input?"""

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_relevant(self):
        from darpan_sdk.evaluators import RelevanceEvaluator
        eval = RelevanceEvaluator()
        result = await eval.evaluate(
            input="What is the capital of France?",
            output="The capital of France is Paris.",
        )
        assert result.score >= 0.5

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_irrelevant(self):
        from darpan_sdk.evaluators import RelevanceEvaluator
        eval = RelevanceEvaluator()
        result = await eval.evaluate(
            input="What is the capital of France?",
            output="I like pizza with pineapple.",
        )
        assert result.score < 0.5


class TestAnswerRelevancyEvaluator:
    """Answer Relevancy: RAGAS-compatible relevancy scoring."""

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_direct_answer(self):
        from darpan_sdk.evaluators import AnswerRelevancyEvaluator
        eval = AnswerRelevancyEvaluator()
        result = await eval.evaluate(
            input="What is 2+2?",
            output="2+2 equals 4.",
        )
        assert result.score >= 0.5


class TestContextPrecisionEvaluator:
    """Context Precision: how much retrieved context is relevant."""

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_all_relevant(self):
        from darpan_sdk.evaluators import ContextPrecisionEvaluator
        eval = ContextPrecisionEvaluator()
        result = await eval.evaluate(
            input="What is Python?",
            output="Python is a programming language.",
            expected_context=[
                "Python is a high-level programming language.",
                "Python was created by Guido van Rossum.",
            ],
        )
        assert result.score >= 0.5

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_no_context(self):
        from darpan_sdk.evaluators import ContextPrecisionEvaluator
        eval = ContextPrecisionEvaluator()
        result = await eval.evaluate(
            input="Hi", output="Hello", expected_context=[]
        )
        assert result.score == 0
        assert result.passed is False


class TestContextRecallEvaluator:
    """Context Recall: was all necessary info retrieved?"""

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_full_recall(self):
        from darpan_sdk.evaluators import ContextRecallEvaluator
        eval = ContextRecallEvaluator()
        result = await eval.evaluate(
            input="What is ML?",
            output="Machine learning is a subset of AI.",
            ground_truth="Machine learning is a subset of artificial intelligence.",
            expected_context=["ML stands for Machine Learning, a subset of AI."],
        )
        assert result.score >= 0.5

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_no_context(self):
        from darpan_sdk.evaluators import ContextRecallEvaluator
        eval = ContextRecallEvaluator()
        result = await eval.evaluate(
            input="Hi", output="Hello",
            ground_truth="Hello",
            expected_context=[],
        )
        assert result.passed is False


class TestAnswerCorrectnessEvaluator:
    """Answer Correctness: factual alignment with ground truth."""

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_correct(self):
        from darpan_sdk.evaluators import AnswerCorrectnessEvaluator
        eval = AnswerCorrectnessEvaluator()
        result = await eval.evaluate(
            input="What is 2+2?",
            output="4",
            ground_truth="4",
        )
        assert result.score >= 0.5

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_incorrect(self):
        from darpan_sdk.evaluators import AnswerCorrectnessEvaluator
        eval = AnswerCorrectnessEvaluator()
        result = await eval.evaluate(
            input="What is 2+2?",
            output="5",
            ground_truth="4",
        )
        assert result.score < 0.5

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_no_ground_truth(self):
        from darpan_sdk.evaluators import AnswerCorrectnessEvaluator
        eval = AnswerCorrectnessEvaluator()
        result = await eval.evaluate(
            input="Hi", output="Hello", ground_truth=None
        )
        assert result.score == 0.5
        assert result.passed is False


class TestCustomCriteriaEvaluator:
    """Custom criteria (G-Eval style)."""

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_no_judge_returns_warning(self):
        from darpan_sdk.evaluators import CustomCriteriaEvaluator
        eval = CustomCriteriaEvaluator(
            criteria_name="friendliness",
            criteria_description="Is the response friendly?",
            scoring_rubric="Score 1.0 for warm tone, 0.0 for cold tone",
        )
        result = await eval.evaluate(
            input="Hello", output="Hi there! How can I help?"
        )
        assert result.score == 0.5
        assert result.passed is False


class TestEvalRunner:
    """EvalRunner batch evaluation."""

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_single_case(self):
        from darpan_sdk.evaluators import EvalSuite, EvalRunner, FaithfulnessEvaluator
        suite = EvalSuite(name="test", evaluators=[FaithfulnessEvaluator()])
        runner = EvalRunner(suite)

        result = await runner.run([
            {"input": "What is Python?", "output": "Python is a language.",
             "expected_context": ["Python is a programming language."]}
        ])
        assert result.total_examples == 1
        assert "faithfulness_avg" in result.summary
        assert "overall_avg" in result.summary
        assert result.run_id is not None

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_multiple_evaluators(self):
        from darpan_sdk.evaluators import (
            EvalSuite, EvalRunner,
            FaithfulnessEvaluator, RelevanceEvaluator,
        )
        suite = EvalSuite(name="multi", evaluators=[
            FaithfulnessEvaluator(),
            RelevanceEvaluator(),
        ])
        runner = EvalRunner(suite)

        result = await runner.run([
            {"input": "Hi", "output": "Hello there!",
             "expected_context": ["Greetings exchange."]}
        ])
        assert "faithfulness_avg" in result.summary
        assert "relevance_avg" in result.summary
        assert "faithfulness_pass_rate" in result.summary
        assert "relevance_pass_rate" in result.summary

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_empty_cases(self):
        from darpan_sdk.evaluators import EvalSuite, EvalRunner, FaithfulnessEvaluator
        suite = EvalSuite(name="empty", evaluators=[FaithfulnessEvaluator()])
        runner = EvalRunner(suite)
        result = await runner.run([])
        assert result.total_examples == 0
        assert result.summary == {}


class TestEvalResult:
    """EvalResult dataclass behavior."""

    @pytest.mark.unit
    def test_default_passed_from_score(self):
        from darpan_sdk.evaluators import EvalResult
        r = EvalResult(score=0.8, label="pass", explanation="good")
        assert r.passed is True

    @pytest.mark.unit
    def test_default_failed(self):
        from darpan_sdk.evaluators import EvalResult
        r = EvalResult(score=0.3, label="fail", explanation="bad")
        assert r.passed is False

    @pytest.mark.unit
    def test_explicit_passed(self):
        from darpan_sdk.evaluators import EvalResult
        r = EvalResult(score=0.8, label="pass", explanation="good", passed=False)
        assert r.passed is False

    @pytest.mark.unit
    def test_to_dict(self):
        from darpan_sdk.evaluators import EvalResult
        r = EvalResult(score=0.9, label="pass", explanation="great", metadata={"extra": "data"})
        d = r.to_dict()
        assert d["score"] == 0.9
        assert d["label"] == "pass"
        assert d["metadata"]["extra"] == "data"
        assert d["passed"] is True


class TestEvalSuite:
    """EvalSuite configuration."""

    @pytest.mark.unit
    def test_to_dict(self):
        from darpan_sdk.evaluators import EvalSuite, FaithfulnessEvaluator
        suite = EvalSuite(name="test_suite", evaluators=[FaithfulnessEvaluator()], description="A test")
        d = suite.to_dict()
        assert d["name"] == "test_suite"
        assert d["description"] == "A test"
        assert len(d["evaluators"]) == 1
        assert d["evaluators"][0]["name"] == "faithfulness"
