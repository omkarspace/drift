"""
Online Mirror Reflection Detection Module (Darpan दर्पण)

Implements streaming reflection detection using River library:
- ADWIN (Adaptive Windowing) - Detects changes in data distribution
- DDM (Reflection Detection Method) - Detects sudden concept reflections
- EDDM (Early DDM) - Improved DDM for detecting gradual reflections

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
    logger.warning("River not available, using simplified reflection detection")


class ReflectionDetectorType(Enum):
    """Types of reflection detectors"""
    ADWIN = "ADWIN"
    DDM = "DDM"
    EDDM = "EDDM"
    PAGE_HINKLEY = "PAGE_HINKLEY"


@dataclass
class ReflectionEvent:
    """Record of a detected reflection event"""
    timestamp: float
    detector_type: str
    reflection_detected: bool
    warning_detected: bool
    detection_value: float
    message: str


@dataclass
class ReflectionStatus:
    """Current reflection detection status"""
    detector_type: str
    has_reflection: bool = False
    has_warning: bool = False
    last_reflection_time: Optional[float] = None
    total_reflection_events: int = 0
    total_warning_events: int = 0
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "detector_type": self.detector_type,
            "has_reflection": self.has_reflection,
            "has_warning": self.has_warning,
            "last_reflection_time": self.last_reflection_time,
            "total_reflection_events": self.total_reflection_events,
            "total_warning_events": self.total_warning_events
        }


class OnlineReflectionDetector:
    """
    Online reflection detector using River library.
    
    Supports multiple detector types:
    - ADWIN: Adaptive Windowing - Good for gradual reflections
    - DDM: Reflection Detection Method - Good for sudden reflections
    - EDDM: Early DDM - Improved for gradual reflections
    
    Usage:
        detector = OnlineReflectionDetector(reflection_detector_type="ADWIN")
        
        # In prediction loop:
        detector.add_prediction(prediction=1, actual=0)
        
        # Check for reflection
        if detector.is_reflection_detected():
            print("Reflection shift detected! Consider re-calibrating mirror.")
    """
    
    def __init__(
        self,
        reflection_detector_type: str = "ADWIN",
        reflection_threshold: float = 0.002,  # For DDM/EDDM
        warning_threshold: float = 0.0005,  # For DDM/EDDM
        adwin_delta: float = 0.002,  # For ADWIN
    ):
        """
        Initialize online reflection detector.
        
        Args:
            reflection_detector_type: Type of detector ("ADWIN", "DDM", "EDDM")
            reflection_threshold: Threshold for reflection detection (DDM/EDDM)
            warning_threshold: Threshold for warning detection (DDM/EDDM)
            adwin_delta: Delta parameter for ADWIN (controls sensitivity)
        """
        self.reflection_detector_type = reflection_detector_type.upper()
        self.reflection_threshold = reflection_threshold
        self.warning_threshold = warning_threshold
        self.adwin_delta = adwin_delta
        
        self._detector = None
        self._init_detector()
        
        # Track reflection events
        self.reflection_events: List[ReflectionEvent] = []
        self.reflection_status = ReflectionStatus(detector_type=self.reflection_detector_type)
        
    def _init_detector(self):
        """Initialize the River reflection detector"""
        if not RIVER_AVAILABLE:
            logger.warning("River not available, using mock detector")
            self._detector = None
            return
            
        try:
            if self.reflection_detector_type == "ADWIN":
                self._detector = drift.ADWIN(delta=self.adwin_delta)
            elif self.reflection_detector_type == "DDM":
                self._detector = drift.DDM(
                    drift_detector=self.reflection_threshold,
                    warning_detector=self.warning_threshold
                )
            elif self.reflection_detector_type == "EDDM":
                self._detector = drift.EDDM()
            else:
                logger.warning(f"Unknown detector type: {self.reflection_detector_type}, using ADWIN")
                self._detector = drift.ADWIN(delta=self.adwin_delta)
                
            logger.info(f"Initialized {self.reflection_detector_type} reflection detector")
            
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
            
            # Check for reflection/warning
            reflection_detected = self._detector.drift_detected
            
            # For DDM/EDDM, check warning attribute
            warning_detected = getattr(self._detector, 'warning_detected', False)
            
            # Record event if reflection detected
            if reflection_detected:
                event = ReflectionEvent(
                    timestamp=time.time(),
                    detector_type=self.reflection_detector_type,
                    reflection_detected=True,
                    warning_detected=warning_detected,
                    detection_value=value,
                    message=f"Reflection shift detected at value {value:.4f}"
                )
                self.reflection_events.append(event)
                self.reflection_status.total_reflection_events += 1
                self.reflection_status.last_reflection_time = time.time()
                self.reflection_status.has_reflection = True
                
            if warning_detected:
                event = ReflectionEvent(
                    timestamp=time.time(),
                    detector_type=self.reflection_detector_type,
                    reflection_detected=False,
                    warning_detected=True,
                    detection_value=value,
                    message=f"Warning detected at value {value:.4f}"
                )
                self.reflection_events.append(event)
                self.reflection_status.total_warning_events += 1
                self.reflection_status.has_warning = True
            
            # Reset status after one check
            if reflection_detected:
                self._init_detector()  # Reset detector after shift
                
            return reflection_detected
            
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
        Add a prediction result for reflection detection.
        
        This is a convenience method that can use either:
        - Prediction probability (recommended for ADWIN)
        - Prediction error (1 if wrong, 0 if correct)
        
        Args:
            prediction: The predicted class (0 or 1 for binary)
            actual: The actual class (optional, for error-based detection)
            probability: Prediction probability (optional)
            
        Returns:
            True if reflection was detected
        """
        if probability is not None:
            # Use probability directly
            return self.add_element(probability)
        
        if actual is not None:
            # Use prediction error (1 = error, 0 = correct)
            error = 1 if prediction != actual else 0
            return self.add_element(float(error))
        
        # If neither provided, can't detect reflection
        logger.warning("No probability or actual provided, cannot detect reflection")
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
            True if reflection was detected
        """
        reflection_detected = False
        for prob in probabilities:
            if self.add_element(prob):
                reflection_detected = True
        return reflection_detected
    
    def is_reflection_detected(self) -> bool:
        """Check if reflection shift was detected in recent window"""
        return self.reflection_status.has_reflection
    
    def is_warning_detected(self) -> bool:
        """Check if warning was detected (potential shift coming)"""
        return self.reflection_status.has_warning
    
    def get_status(self) -> ReflectionStatus:
        """Get current reflection detection status"""
        return self.reflection_status
    
    def get_recent_events(self, minutes: int = 60) -> List[ReflectionEvent]:
        """Get reflection events from the last N minutes"""
        cutoff = time.time() - (minutes * 60)
        return [e for e in self.reflection_events if e.timestamp >= cutoff]
    
    def reset(self):
        """Reset the detector"""
        self._init_detector()
        self.reflection_status = ReflectionStatus(detector_type=self.reflection_detector_type)
        self.reflection_events = []


class MultiDetectorReflectionMonitor:
    """
    Monitor that runs multiple reflection detectors for more robust detection.
    
    Combines ADWIN (good for gradual shifts) with DDM (good for sudden shifts)
    to provide comprehensive coverage.
    """
    
    def __init__(
        self,
        adwin_delta: float = 0.002,
        ddm_reflection_threshold: float = 0.002,
        ddm_warning_threshold: float = 0.0005
    ):
        """
        Initialize multi-detector monitor.
        
        Args:
            adwin_delta: Delta for ADWIN detector
            ddm_reflection_threshold: Reflection threshold for DDM
            ddm_warning_threshold: Warning threshold for DDM
        """
        self.detectors = {
            'ADWIN': OnlineReflectionDetector(
                reflection_detector_type='ADWIN',
                adwin_delta=adwin_delta
            ),
            'DDM': OnlineReflectionDetector(
                reflection_detector_type='DDM',
                reflection_threshold=ddm_reflection_threshold,
                warning_threshold=ddm_warning_threshold
            ),
            'EDDM': OnlineReflectionDetector(
                reflection_detector_type='EDDM'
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
            Dict mapping detector name to whether reflection was detected
        """
        results = {}
        for name, detector in self.detectors.items():
            results[name] = detector.add_prediction(
                prediction=prediction,
                actual=actual,
                probability=probability
            )
        return results
    
    def any_reflection_detected(self) -> bool:
        """Check if any detector detected reflection"""
        return any(d.is_reflection_detected() for d in self.detectors.values())
    
    def get_status_summary(self) -> Dict[str, Any]:
        """Get summary of all detector statuses"""
        return {
            name: detector.get_status().to_dict()
            for name, detector in self.detectors.items()
        }
    
    def get_consensus_status(self) -> str:
        """
        Get consensus reflection status across all detectors.
        
        Returns:
            "reflection", "warning", or "stable"
        """
        reflection_count = sum(1 for d in self.detectors.values() if d.is_reflection_detected())
        warning_count = sum(1 for d in self.detectors.values() if d.is_warning_detected())
        
        if reflection_count >= 2:
            return "reflection"  # Multiple detectors agree on reflection shift
        elif reflection_count == 1 and warning_count >= 1:
            return "reflection"  # One reflection + one warning
        elif warning_count >= 2:
            return "warning"  # Multiple detectors see warning
        else:
            return "stable"


# Convenience function for quick setup
def create_reflection_detector(
    detector_type: str = "ADWIN",
    **kwargs
) -> OnlineReflectionDetector:
    """Create a reflection detector with default settings"""
    return OnlineReflectionDetector(
        reflection_detector_type=detector_type,
        **kwargs
    )


# Default instance
default_monitor = MultiDetectorDriftMonitor() if RIVER_AVAILABLE else None
