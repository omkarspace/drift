#!/usr/bin/env python3
"""
Sample Data Generator for Drift

This script generates realistic sample prediction data for demonstration purposes.
It creates both reference data (training data) and prediction logs with some drift.
"""

import os
import sys
import argparse
import numpy as np
import pandas as pd
from datetime import datetime, timedelta

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def generate_iris_reference_data(n_samples: int = 150, output_path: str = None) -> pd.DataFrame:
    """Generate reference data based on Iris dataset statistics"""
    np.random.seed(42)
    
    # Iris dataset statistics (from sklearn)
    iris_stats = {
        'sepal_length': {'mean': 5.84, 'std': 0.83},
        'sepal_width': {'mean': 3.05, 'std': 0.43},
        'petal_length': {'mean': 3.76, 'std': 1.77},
        'petal_width': {'mean': 1.20, 'std': 0.76},
    }
    
    data = []
    for i in range(n_samples):
        row = {
            'timestamp': int((datetime.now() - timedelta(days=30)).timestamp()) + i * 1800,
            'prediction_id': f'ref-{i:05d}',
            'sepal_length': np.random.normal(iris_stats['sepal_length']['mean'], iris_stats['sepal_length']['std']),
            'sepal_width': np.random.normal(iris_stats['sepal_width']['mean'], iris_stats['sepal_width']['std']),
            'petal_length': np.random.normal(iris_stats['petal_length']['mean'], iris_stats['petal_length']['std']),
            'petal_width': np.random.normal(iris_stats['petal_width']['mean'], iris_stats['petal_width']['std']),
        }
        # Add ground truth (simulate accurate labels)
        if row['petal_length'] < 2.5:
            row['actual'] = 0  # setosa
        elif row['petal_length'] < 5.0:
            row['actual'] = 1  # versicolor
        else:
            row['actual'] = 2  # virginica
        row['prediction'] = row['actual']
        
        data.append(row)
    
    df = pd.DataFrame(data)
    
    if output_path:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        df.to_csv(output_path, index=False)
        print(f"Reference data saved to: {output_path}")
    
    return df


def generate_prediction_data(
    n_samples: int = 500,
    drift_factor: float = 0.0,
    error_rate: float = 0.05,
    output_path: str = None
) -> pd.DataFrame:
    """
    Generate prediction data with optional drift and errors.
    
    Args:
        n_samples: Number of predictions to generate
        drift_factor: 0.0 = no drift, 1.0 = maximum drift
        error_rate: Fraction of predictions with wrong labels
        output_path: Path to save CSV file
    """
    np.random.seed(42)
    
    # Base Iris statistics
    base_stats = {
        'sepal_length': {'mean': 5.84, 'std': 0.83},
        'sepal_width': {'mean': 3.05, 'std': 0.43},
        'petal_length': {'mean': 3.76, 'std': 1.77},
        'petal_width': {'mean': 1.20, 'std': 0.76},
    }
    
    # Drift modifications
    drift_shifts = {
        'sepal_length': drift_factor * 0.5,
        'sepal_width': drift_factor * -0.3,
        'petal_length': drift_factor * 1.0,
        'petal_width': drift_factor * 0.6,
    }
    
    drift_stretch = {
        'sepal_length': 1 + drift_factor * 0.3,
        'sepal_width': 1 + drift_factor * 0.2,
        'petal_length': 1 + drift_factor * 0.4,
        'petal_width': 1 + drift_factor * 0.3,
    }
    
    data = []
    base_time = datetime.now() - timedelta(days=7)
    
    for i in range(n_samples):
        # Calculate time-based drift (more drift over time)
        time_factor = i / n_samples
        
        # Generate features with drift
        sepal_length = np.random.normal(
            base_stats['sepal_length']['mean'] + drift_shifts['sepal_length'] * time_factor,
            base_stats['sepal_length']['std'] * drift_stretch['sepal_length']
        )
        sepal_width = np.random.normal(
            base_stats['sepal_width']['mean'] + drift_shifts['sepal_width'] * time_factor,
            base_stats['sepal_width']['std'] * drift_stretch['sepal_width']
        )
        petal_length = np.random.normal(
            base_stats['petal_length']['mean'] + drift_shifts['petal_length'] * time_factor,
            base_stats['petal_length']['std'] * drift_stretch['petal_length']
        )
        petal_width = np.random.normal(
            base_stats['petal_width']['mean'] + drift_shifts['petal_width'] * time_factor,
            base_stats['petal_width']['std'] * drift_stretch['petal_width']
        )
        
        # Determine ground truth
        if petal_length < 2.5:
            actual = 0
        elif petal_length < 5.0:
            actual = 1
        else:
            actual = 2
        
        # Simulate model prediction (with some errors)
        if np.random.random() < error_rate:
            prediction = (actual + np.random.randint(1, 3)) % 3
        else:
            prediction = actual
        
        row = {
            'timestamp': int((base_time + timedelta(minutes=i*2)).timestamp()),
            'prediction_id': f'pred-{i:06d}',
            'sepal_length': round(sepal_length, 1),
            'sepal_width': round(sepal_width, 1),
            'petal_length': round(petal_length, 1),
            'petal_width': round(petal_width, 1),
            'prediction': prediction,
            'actual': actual,  # Include ground truth for accuracy calculation
        }
        data.append(row)
    
    df = pd.DataFrame(data)
    
    if output_path:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        df.to_csv(output_path, index=False)
        print(f"Prediction data saved to: {output_path}")
        print(f"  - Total samples: {len(df)}")
        print(f"  - Drift factor: {drift_factor}")
        print(f"  - Error rate: {error_rate:.1%}")
        print(f"  - Class distribution: {df['prediction'].value_counts().to_dict()}")
    
    return df


def generate_sample_data(
    data_dir: str = './data',
    n_reference: int = 150,
    n_predictions: int = 500,
    drift_factor: float = 0.2,
    error_rate: float = 0.08
):
    """Generate all sample data files"""
    
    # Generate reference data
    ref_path = os.path.join(data_dir, 'reference.csv')
    generate_iris_reference_data(n_samples=n_reference, output_path=ref_path)
    
    # Generate prediction data with some drift
    pred_path = os.path.join(data_dir, 'predictions.csv')
    generate_prediction_data(
        n_samples=n_predictions,
        drift_factor=drift_factor,
        error_rate=error_rate,
        output_path=pred_path
    )
    
    print("\n✅ Sample data generation complete!")
    print(f"\nTo test with higher drift, run:")
    print(f"  python scripts/generate_sample_data.py --drift 0.5 --predictions 1000")


def main():
    parser = argparse.ArgumentParser(
        description='Generate sample data for Drift'
    )
    parser.add_argument(
        '--data-dir', 
        default='./data',
        help='Directory to save data files'
    )
    parser.add_argument(
        '--reference', 
        type=int, 
        default=150,
        help='Number of reference samples'
    )
    parser.add_argument(
        '--predictions', 
        type=int, 
        default=500,
        help='Number of prediction samples'
    )
    parser.add_argument(
        '--drift', 
        type=float, 
        default=0.2,
        help='Drift factor (0.0 = no drift, 1.0 = max drift)'
    )
    parser.add_argument(
        '--error-rate', 
        type=float, 
        default=0.08,
        help='Prediction error rate (0.0-1.0)'
    )
    
    args = parser.parse_args()
    
    generate_sample_data(
        data_dir=args.data_dir,
        n_reference=args.reference,
        n_predictions=args.predictions,
        drift_factor=args.drift,
        error_rate=args.error_rate
    )


if __name__ == '__main__':
    main()
