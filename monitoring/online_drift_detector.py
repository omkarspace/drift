"""
Online Concept Drift Detection Module

Implements streaming concept drift detection using River library:
- ADWIN (Adaptive Windowing) - Detects changes in data distribution
- DDM (Drift Detection Method) - Detects sudden concept drifts
- EDDM (Early DDM) - Improved DDM for detecting gradual drifts

This addresses the limitation of batch Evidently which can't detect
gradual/abrupt changes in streaming scenarios.
"""

import os
import time
import logging
from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass, field
from enum import Enum
import numpy as np

logger = logging.getLogger(__name__)

# Try to import River for online drift detection
try:
    from river import drift
    from river.metrics import Accuracy, Precision, Recall, F1
    RIVER_AVAILABLE = True
except ImportError:
    RIVER_AVAILABLE = False
    logger.warning("River not available, using simplified drift detection")


class DriftDetectorType(Enum):
    """Types of drift detectors"""
    ADWIN = "ADWIN"
    DDM = "DDM"
    EDDM = "EDDM"
    # Page-Hinkley is another option
    PAGE_HINKLEY = "PAGE_HINKLEY"


@dataclass
class DriftEvent:
    """Record of a detected drift event"""
    timestamp: float
    detector_type: str
    drift_detected: bool
    warning_detected: bool
    detection_value: float
    message: str


@dataclass
class DriftStatus:
    """Current drift detection status"""
    detector_type: str
    has_drift: bool = False
    has_warning: bool = False
    last_drift_time: Optional[float] = None
    total_drift_events: int = 0
    total_warning_events: int = 0
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "detector_type": self.detector_type,
            "has_drift": self.has_drift,
            "has_warning": self.has_warning,
            "last_drift_time": self.last_drift_time,
            "total_drift_events": self.total_drift_events,
            "total_warning_events": self.total_warning_events
        }


class OnlineDriftDetector:
    """
    Online concept drift detector using River library.
    
    Supports multiple detector types:
    - ADWIN: Adaptive Windowing - Good for gradual drifts
    - DDM: Drift Detection Method - Good for sudden drifts
    - EDDM: Early DDM - Improved for gradual drifts
    
    Usage:
        detector = OnlineDriftDetector(drift_detector_type="ADWIN")
        
        # In prediction loop:
        detector.add_prediction(prediction=1, actual=0)
        
        # Check for drift
        if detector.is_drift_detected():
            print("Concept drift detected! Consider retraining.")
    """
    
    def __init__(
        self,
        drift_detector_type: str = "ADWIN",
        drift_threshold: float = 0.002,  # For DDM/EDDM
        warning_threshold: float = 0.0005,  # For DDM/EDDM
        adwin_delta: float = 0.002,  # For ADWIN
    ):
        """
        Initialize online drift detector.
        
        Args:
            drift_detector_type: Type of detector ("ADWIN", "DDM", "EDDM")
            drift_threshold: Threshold for drift detection (DDM/EDDM)
            warning_threshold: Threshold for warning detection (DDM/EDDM)
            adwin_delta: Delta parameter for ADWIN (controls sensitivity)
        """
        self.drift_detector_type = drift_detector_type.upper()
        self.drift_threshold = drift_threshold
        self.warning_threshold = warning_threshold
        self.adwin_delta = adwin_delta
        
        self._detector = None
        self._init_detector()
        
        # Track drift events
        self.drift_events: List[DriftEvent] = []
        self.drift_status = DriftStatus(detector_type=self.drift_detector_type)
        
    def _init_detector(self):
        """Initialize the River drift detector"""
        if not RIVER_AVAILABLE:
            logger.warning("River not available, using mock detector")
            self._detector = None
            return
            
        try:
            if self.drift_detector_type == "ADWIN":
                self._detector = drift.ADWIN(delta=self.adwin_delta)
            elif self.drift_detector_type == "DDM":
                self._detector = drift.DDM(
                    drift_detector=self.drift_threshold,
                    warning_detector=self.warning_threshold
                )
            elif self.drift_detector_type == "EDDM":
                self._detector = drift.EDDM()
            else:
                logger.warning(f"Unknown detector type: {self.drift_detector_type}, using ADWIN")
                self._detector = drift.ADWIN(delta=self.adwin_delta)
                
            logger.info(f"Initialized {self.drift_detector_type} drift detector")
            
        except Exception as e:
            logger.error(f"Failed to initialize drift detector: {e}")
            self._detector = None
    
    def add_element(self, value: float) -> bool:
        """
        Add a value to the detector.
        
        Args:
            value: Numeric value to add (e.g., prediction probability, error rate)
            
        Returns:
            True if drift was detected, False otherwise
        """
        if self._detector is None:
            return False
            
        try:
            # Update detector
            self._detector.update(value)
            
            # Check for drift/warning
            drift_detected = self._detector.drift_detected
            
            # For DDM/EDDM, check warning attribute
            warning_detected = getattr(self._detector, 'warning_detected', False)
            
            # Record event if drift detected
            if drift_detected:
                event = DriftEvent(
                    timestamp=time.time(),
                    detector_type=self.drift_detector_type,
                    drift_detected=True,
                    warning_detected=warning_detected,
                    detection_value=value,
                    message=f"Drift detected at value {value:.4f}"
                )
                self.drift_events.append(event)
                self.drift_status.total_drift_events += 1
                self.drift_status.last_drift_time = time.time()
                self.drift_status.has_drift = True
                
            if warning_detected:
                event = DriftEvent(
                    timestamp=time.time(),
                    detector_type=self.drift_detector_type,
                    drift_detected=False,
                    warning_detected=True,
                    detection_value=value,
                    message=f"Warning detected at value {value:.4f}"
                )
                self.drift_events.append(event)
                self.drift_status.total_warning_events += 1
                self.drift_status.has_warning = True
            
            # Reset status after one check
            if drift_detected:
                self._init_detector()  # Reset detector after drift
                
            return drift_detected
            
        except Exception as e:
            logger.error(f"Error adding element to detector: {e}")
            return False
    
    def add_prediction(
        self, 
        prediction: int, 
        actual: Optional[int] = None,
        probability: Optional[float] = None
    ) -> bool:
        """
        Add a prediction result for drift detection.
        
        This is a convenience method that can use either:
        - Prediction probability (recommended for ADWIN)
        - Prediction error (1 if wrong, 0 if correct)
        
        Args:
            prediction: The predicted class (0 or 1 for binary)
            actual: The actual class (optional, for error-based detection)
            probability: Prediction probability (optional)
            
        Returns:
            True if drift was detected
        """
        if probability is not None:
            # Use probability directly
            return self.add_element(probability)
        
        if actual is not None:
            # Use prediction error (1 = error, 0 = correct)
            error = 1 if prediction != actual else 0
            return self.add_element(float(error))
        
        # If neither provided, can't detect drift
        logger.warning("No probability or actual provided, cannot detect drift")
        return False
    
    def add_probabilities(
        self, 
        probabilities: List[float], 
        actual: Optional[int] = None
    ) -> bool:
        """
        Add multiple probabilities at once (e.g., for batch processing).
        
        Args:
            probabilities: List of prediction probabilities
            actual: Actual class (optional)
            
        Returns:
            True if drift was detected
        """
        drift_detected = False
        for prob in probabilities:
            if self.add_element(prob):
                drift_detected = True
        return drift_detected
    
    def is_drift_detected(self) -> bool:
        """Check if drift was detected in recent window"""
        return self.drift_status.has_drift
    
    def is_warning_detected(self) -> bool:
        """Check if warning was detected (potential drift coming)"""
        return self.drift_status.has_warning
    
    def get_status(self) -> DriftStatus:
        """Get current drift detection status"""
        return self.drift_status
    
    def get_recent_events(self, minutes: int = 60) -> List[DriftEvent]:
        """Get drift events from the last N minutes"""
        cutoff = time.time() - (minutes * 60)
        return [e for e in self.drift_events if e.timestamp >= cutoff]
    
    def reset(self):
        """Reset the detector"""
        self._init_detector()
        self.drift_status = DriftStatus(detector_type=self.drift_detector_type)
        self.drift_events = []


class MultiDetectorDriftMonitor:
    """
    Monitor that runs multiple drift detectors for more robust detection.
    
    Combines ADWIN (good for gradual drifts) with DDM (good for sudden drifts)
    to provide comprehensive coverage.
    """
    
    def __init__(
        self,
        adwin_delta: float = 0.002,
        ddm_drift_threshold: float = 0.002,
        ddm_warning_threshold: float = 0.0005
    ):
        """
        Initialize multi-detector monitor.
        
        Args:
            adwin_delta: Delta for ADWIN detector
            ddm_drift_threshold: Drift threshold for DDM
            ddm_warning_threshold: Warning threshold for DDM
        """
        self.detectors = {
            'ADWIN': OnlineDriftDetector(
                drift_detector_type='ADWIN',
                adwin_delta=adwin_delta
            ),
            'DDM': OnlineDriftDetector(
                drift_detector_type='DDM',
                drift_threshold=ddm_drift_threshold,
                warning_threshold=ddm_warning_threshold
            ),
            'EDDM': OnlineDriftDetector(
                drift_detector_type='EDDM'
            )
        }
        
    def add_prediction(
        self,
        prediction: int,
        actual: Optional[int] = None,
        probability: Optional[float] = None
    ) -> Dict[str, bool]:
        """
        Add prediction to all detectors.
        
        Returns:
            Dict mapping detector name to whether drift was detected
        """
        results = {}
        for name, detector in self.detectors.items():
            results[name] = detector.add_prediction(
                prediction=prediction,
                actual=actual,
                probability=probability
            )
        return results
    
    def any_drift_detected(self) -> bool:
        """Check if any detector detected drift"""
        return any(d.is_drift_detected() for d in self.detectors.values())
    
    def get_status_summary(self) -> Dict[str, Any]:
        """Get summary of all detector statuses"""
        return {
            name: detector.get_status().to_dict()
            for name, detector in self.detectors.items()
        }
    
    def get_consensus_status(self) -> str:
        """
        Get consensus drift status across all detectors.
        
        Returns:
            "drift", "warning", or "stable"
        """
        drift_count = sum(1 for d in self.detectors.values() if d.is_drift_detected())
        warning_count = sum(1 for d in self.detectors.values() if d.is_warning_detected())
        
        if drift_count >= 2:
            return "drift"  # Multiple detectors agree on drift
        elif drift_count == 1 and warning_count >= 1:
            return "drift"  # One drift + one warning
        elif warning_count >= 2:
            return "warning"  # Multiple detectors see warning
        else:
            return "stable"


# Convenience function for quick setup
def create_drift_detector(
    detector_type: str = "ADWIN",
    **kwargs
) -> OnlineDriftDetector:
    """Create a drift detector with default settings"""
    return OnlineDriftDetector(
        drift_detector_type=detector_type,
        **kwargs
    )


# Default instance
default_monitor = MultiDetectorDriftMonitor() if RIVER_AVAILABLE else None
