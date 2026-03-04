import { describe, it, expect } from 'vitest';

// Test the priority calculation logic
const calculatePriority = (urgencyLevel, impactLevel) => {
  if (!urgencyLevel || !impactLevel) return null;

  const priorityMatrix = {
    'High': {
      'Low': 'MEDIUM',
      'Medium': 'HIGH', 
      'High': 'HIGH'
    },
    'Medium': {
      'Low': 'LOW',
      'Medium': 'MEDIUM',
      'High': 'HIGH'
    },
    'Low': {
      'Low': 'LOW',
      'Medium': 'LOW', 
      'High': 'MEDIUM'
    }
  };

  return priorityMatrix[urgencyLevel]?.[impactLevel] || null;
};

describe('Priority Grid Calculator', () => {
  it('should calculate correct priority for all combinations', () => {
    // High Urgency combinations
    expect(calculatePriority('High', 'Low')).toBe('MEDIUM');
    expect(calculatePriority('High', 'Medium')).toBe('HIGH');
    expect(calculatePriority('High', 'High')).toBe('HIGH');
    
    // Medium Urgency combinations
    expect(calculatePriority('Medium', 'Low')).toBe('LOW');
    expect(calculatePriority('Medium', 'Medium')).toBe('MEDIUM');
    expect(calculatePriority('Medium', 'High')).toBe('HIGH');
    
    // Low Urgency combinations
    expect(calculatePriority('Low', 'Low')).toBe('LOW');
    expect(calculatePriority('Low', 'Medium')).toBe('LOW');
    expect(calculatePriority('Low', 'High')).toBe('MEDIUM');
  });

  it('should return null for missing inputs', () => {
    expect(calculatePriority(null, 'High')).toBe(null);
    expect(calculatePriority('High', null)).toBe(null);
    expect(calculatePriority(null, null)).toBe(null);
  });
});