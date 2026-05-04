import re
from typing import Any, Dict, List, Optional, Set, Union
from pydantic import BaseModel, Field, validator


SANITIZE_STRIP_PATTERN = re.compile(r'[^\w\s\-_@.]')
SANITIZE_ALPHA_NUMERIC = re.compile(r'[^a-zA-Z0-9]')
DANGEROUS_PATTERNS = [
    r'(\bOR\b|\bAND\b).*=.*',
    r';\s*(DROP|DELETE|INSERT|UPDATE)',
    r'<script',
    r'javascript:',
    r'on\w+\s*=',
]


class ValidationResult(BaseModel):
    valid: bool
    errors: List[str] = []
    sanitized: Optional[str] = None


class InputValidator:
    """Input validation and sanitization utilities."""
    
    ALLOWED_EMAIL_LOCAL = set('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._%+-')
    ALLOWED_ID_CHARS = set('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_')
    
    @staticmethod
    def sanitize_string(value: str, allow_spaces: bool = True) -> str:
        """Sanitize a string by removing dangerous characters."""
        if allow_spaces:
            return SANITIZE_STRIP_PATTERN.sub('', value)
        return SANITIZE_ALPHA_NUMERIC.sub('', value)
    
    @staticmethod
    def validate_email(email: str) -> ValidationResult:
        """Validate an email address."""
        errors = []
        sanitized = None
        
        if not email or len(email) > 254:
            errors.append('Email must be between 1 and 254 characters')
        
        if '@' not in email:
            errors.append('Email must contain @')
        else:
            local, domain = email.rsplit('@', 1)
            if not local or not domain:
                errors.append('Invalid email format')
            elif len(local) > 64:
                errors.append('Email local part too long')
            elif '.' not in domain:
                errors.append('Invalid domain')
        
        if errors:
            return ValidationResult(valid=False, errors=errors)
        
        sanitized = email.lower().strip()
        return ValidationResult(valid=True, sanitized=sanitized)
    
    @staticmethod
    def validate_id(id_value: Union[str, int], field_name: str = 'id') -> ValidationResult:
        """Validate an ID (string or integer)."""
        errors = []
        
        if isinstance(id_value, str):
            sanitized = id_value.strip()
            if not sanitized:
                errors.append(f'{field_name} cannot be empty')
            elif not all(c in InputValidator.ALLOWED_ID_CHARS for c in sanitized):
                chars = ''.join(c for c in sanitized if c not in InputValidator.ALLOWED_ID_CHARS)
                errors.append(f'Invalid characters in {field_name}: {chars}')
            return ValidationResult(valid=len(errors) == 0, errors=errors, sanitized=sanitized)
        
        if isinstance(id_value, int):
            if id_value <= 0:
                errors.append(f'{field_name} must be positive')
            return ValidationResult(valid=len(errors) == 0, errors=errors)
        
        errors.append(f'{field_name} must be string or integer')
        return ValidationResult(valid=False, errors=errors)
    
    @staticmethod
    def validate_length(
        value: str, 
        field_name: str, 
        min_length: Optional[int] = None,
        max_length: Optional[int] = None
    ) -> ValidationResult:
        """Validate string length."""
        errors = []
        
        if min_length and len(value) < min_length:
            errors.append(f'{field_name} must be at least {min_length} characters')
        
        if max_length and len(value) > max_length:
            errors.append(f'{field_name} must be at most {max_length} characters')
        
        return ValidationResult(valid=len(errors) == 0, errors=errors)
    
    @staticmethod
    def detect_dangerous_patterns(value: str) -> bool:
        """Detect potentially dangerous patterns in input."""
        for pattern in DANGEROUS_PATTERNS:
            if re.search(pattern, value, re.IGNORECASE):
                return True
        return False
    
    @staticmethod
    def validate_safe_input(value: str, field_name: str = 'input') -> ValidationResult:
        """Comprehensive validation for user input."""
        errors = []
        
        if not value:
            errors.append(f'{field_name} is required')
            return ValidationResult(valid=False, errors=errors)
        
        if len(value) > 10000:
            errors.append(f'{field_name} too long (max 10000 characters)')
            return ValidationResult(valid=False, errors=errors)
        
        if InputValidator.detect_dangerous_patterns(value):
            errors.append(f'Dangerous patterns detected in {field_name}')
            return ValidationResult(valid=False, errors=errors)
        
        sanitized = InputValidator.sanitize_string(value)
        return ValidationResult(valid=True, sanitized=sanitized)


def validate_model_input(data: Dict[str, schema: type[BaseModel]) -> ValidationResult:
    """Validate input against a Pydantic schema."""
    try:
        validated = schema(**data)
        return ValidationResult(valid=True, sanitized=validated.model_dump())
    except Exception as e:
        return ValidationResult(valid=False, errors=[str(e)])


def sanitize_user_input(data: Dict[str, Any]) -> Dict[str, Any]:
    """Recursively sanitize user input dictionary."""
    if isinstance(data, dict):
        return {k: sanitize_user_input(v) for k, v in data.items()}
    if isinstance(data, list):
        return [sanitize_user_input(item) for item in data]
    if isinstance(data, str):
        return InputValidator.sanitize_string(data)
    return data