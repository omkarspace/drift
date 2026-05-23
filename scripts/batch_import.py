#!/usr/bin/env python3
"""
Batch import script for loading historical data into Darpan.
"""

import argparse
import csv
import json
import logging
import sys
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Any

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


class BatchImporter:
    """Import historical data into Darpan."""
    
    def __init__(self, api_url: str, api_key: str = None):
        self.api_url = api_url.rstrip("/")
        self.api_key = api_key
        self.imported = 0
        self.failed = 0
    
    def _get_headers(self) -> dict:
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        return headers
    
    def import_csv(
        self,
        csv_path: str,
        model_id: str,
        prediction_column: str = "prediction",
        features_columns: List[str] = None,
        actual_column: str = None,
        timestamp_column: str = "timestamp"
    ):
        """Import data from CSV file."""
        logger.info(f"Importing {csv_path}...")
        
        import requests
        
        with open(csv_path, 'r') as f:
            reader = csv.DictReader(f)
            
            batch = []
            batch_size = 100
            
            for row in reader:
                # Parse prediction
                prediction = json.loads(row.get(prediction_column, "{}"))
                
                # Parse features
                if features_columns:
                    features = {col: row[col] for col in features_columns if col in row}
                else:
                    # Use all columns except specified ones
                    excluded = {prediction_column, actual_column, timestamp_column}
                    features = {k: v for k, v in row.items() if k not in excluded}
                
                # Parse actual (optional)
                actual = json.loads(row[actual_column]) if actual_column and row.get(actual_column) else None
                
                # Parse timestamp
                timestamp = row.get(timestamp_column)
                
                reflection = {
                    "model_id": model_id,
                    "prediction": prediction,
                    "features": features,
                    "actual": actual
                }
                
                if timestamp:
                    reflection["timestamp"] = timestamp
                
                batch.append(reflection)
                
                # Send batch
                if len(batch) >= batch_size:
                    self._send_batch(batch)
                    batch = []
            
            # Send remaining
            if batch:
                self._send_batch(batch)
        
        logger.info(f"Import complete: {self.imported} imported, {self.failed} failed")
    
    def import_json(
        self,
        json_path: str,
        model_id: str
    ):
        """Import data from JSON file."""
        logger.info(f"Importing {json_path}...")
        
        with open(json_path, 'r') as f:
            data = json.load(f)
        
        if isinstance(data, list):
            reflections = [{"model_id": model_id, **r} for r in data]
        elif isinstance(data, dict) and "reflections" in data:
            reflections = [{"model_id": model_id, **r} for r in data["reflections"]]
        else:
            logger.error("Invalid JSON format")
            return
        
        # Process in batches
        batch_size = 100
        for i in range(0, len(reflections), batch_size):
            batch = reflections[i:i+batch_size]
            self._send_batch(batch)
        
        logger.info(f"Import complete: {self.imported} imported, {self.failed} failed")
    
    def import_parquet(
        self,
        parquet_path: str,
        model_id: str
    ):
        """Import data from Parquet file."""
        try:
            import pandas as pd
            import pyarrow as pa
            
            logger.info(f"Importing {parquet_path}...")
            
            df = pd.read_parquet(parquet_path)
            
            # Convert to reflections
            reflections = []
            for _, row in df.iterrows():
                reflection = {
                    "model_id": model_id,
                    "prediction": row.get("prediction", {}),
                    "features": {k: v for k, v in row.items() if k not in ["prediction", "actual", "timestamp"]},
                    "actual": row.get("actual"),
                    "timestamp": row.get("timestamp")
                }
                reflections.append(reflection)
            
            # Process in batches
            batch_size = 100
            for i in range(0, len(reflections), batch_size):
                batch = reflections[i:i+batch_size]
                self._send_batch(batch)
            
            logger.info(f"Import complete: {self.imported} imported, {self.failed} failed")
            
        except ImportError:
            logger.error("pyarrow not installed: pip install pyarrow")
            sys.exit(1)
    
    def _send_batch(self, batch: List[Dict]):
        """Send a batch of reflections."""
        import requests
        
        try:
            response = requests.post(
                f"{self.api_url}/api/v1/reflections/batch",
                json={"reflections": batch},
                headers=self._get_headers(),
                timeout=30
            )
            
            if response.status_code == 200:
                self.imported += len(batch)
            else:
                self.failed += len(batch)
                logger.warning(f"Batch failed: {response.status_code}")
                
        except Exception as e:
            self.failed += len(batch)
            logger.error(f"Error sending batch: {e}")


def main():
    parser = argparse.ArgumentParser(description="Darpan Batch Import")
    parser.add_argument("file", help="File to import (CSV, JSON, or Parquet)")
    parser.add_argument("--model-id", required=True, help="Model ID to import to")
    parser.add_argument("--api-url", default="http://localhost:8000", help="API URL")
    parser.add_argument("--api-key", help="API key")
    parser.add_argument("--format", choices=["csv", "json", "parquet"], help="File format (auto-detect if not specified)")
    parser.add_argument("--prediction-column", default="prediction", help="CSV column for prediction")
    parser.add_argument("--features-columns", nargs="+", help="CSV columns for features")
    parser.add_argument("--actual-column", help="CSV column for actual")
    parser.add_argument("--timestamp-column", default="timestamp", help="CSV column for timestamp")
    
    args = parser.parse_args()
    
    # Determine format
    file_format = args.format
    if not file_format:
        suffix = Path(args.file).suffix.lower()
        if suffix == ".csv":
            file_format = "csv"
        elif suffix == ".json":
            file_format = "json"
        elif suffix == ".parquet":
            file_format = "parquet"
        else:
            logger.error("Could not determine file format. Use --format to specify.")
            sys.exit(1)
    
    # Create importer and import
    importer = BatchImporter(args.api_url, args.api_key)
    
    if file_format == "csv":
        importer.import_csv(
            args.file,
            args.model_id,
            args.prediction_column,
            args.features_columns,
            args.actual_column,
            args.timestamp_column
        )
    elif file_format == "json":
        importer.import_json(args.file, args.model_id)
    elif file_format == "parquet":
        importer.import_parquet(args.file, args.model_id)


if __name__ == "__main__":
    main()