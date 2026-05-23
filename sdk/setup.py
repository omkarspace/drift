"""
Darpan (दर्पण) SDK - The Reflexive Observer's Python Client

High-fidelity observability for production ML models.

Install with:
    pip install darpan-sdk

For integrations (sklearn, xgboost, pytorch, huggingface):
    pip install darpan-sdk[integrations]
"""

from setuptools import setup, find_packages

with open("README.md", "r", encoding="utf-8") as f:
    long_description = f.read()

setup(
    name="darpan-sdk",
    version="1.0.0",
    author="Darpan Mirror Team",
    author_email="contact@darpan-mirror.io",
    description="Python SDK for Darpan ML Monitoring Platform (The Reflexive Observer)",
    long_description=long_description,
    long_description_content_type="text/markdown",
    url="https://github.com/darpan-mirror/darpan-sdk",
    packages=find_packages(),
    classifiers=[
        "Development Status :: 4 - Beta",
        "Intended Audience :: Developers",
        "License :: OSI Approved :: MIT License",
        "Operating System :: OS Independent",
        "Programming Language :: Python :: 3",
        "Programming Language :: Python :: 3.8",
        "Programming Language :: Python :: 3.9",
        "Programming Language :: Python :: 3.10",
        "Programming Language :: Python :: 3.11",
    ],
    python_requires=">=3.8",
    install_requires=[
        "requests>=2.28.0",
    ],
    extras_require={
        "integrations": [
            "scikit-learn>=1.0.0",
            "xgboost>=1.7.0",
            "torch>=2.0.0",
            "transformers>=4.30.0",
            "pandas>=1.5.0",
            "numpy>=1.21.0",
        ],
        "dev": [
            "pytest>=7.0.0",
            "black>=22.0.0",
            "flake8>=5.0.0",
            "mypy>=0.990",
        ],
    },
    # CLI entry point commented out until cli.py is implemented
    # entry_points={
    #     "console_scripts": [
    #         "darpan=darpan_sdk.cli:main",
    #     ],
    # },
)