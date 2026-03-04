import React, { useState, useEffect, useRef } from 'react';
import { Select } from 'antd';
import { useTheme } from '../../context/ThemeContext';

const PriorityGridCalculator = ({ onPriorityChange, onPriorityDataChange, initialUrgency, initialImpact, initialPriority }) => {
  const { isDarkMode } = useTheme();
  const [urgency, setUrgency] = useState(null);
  const [impact, setImpact] = useState(null);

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

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case 'LOW': return { backgroundColor: '#f6ffed', color: '#52c41a', border: '1px solid #b7eb8f' };
      case 'MEDIUM': return { backgroundColor: '#fff7e6', color: '#fa8c16', border: '1px solid #ffd591' };
      case 'HIGH': return { backgroundColor: '#fff2f0', color: '#ff4d4f', border: '1px solid #ffb3b3' };
      default: return { backgroundColor: isDarkMode ? '#2a2a2a' : '#f5f5f5', color: isDarkMode ? '#a0a0a0' : '#666', border: `1px solid ${isDarkMode ? '#303030' : '#d9d9d9'}` };
    }
  };

  const computedPriority = calculatePriority(urgency, impact);
  const priority = computedPriority || initialPriority || null;

  // Initialize from initial props only once to avoid oscillation
  const didInitRef = useRef(false);
  useEffect(() => {
    if (didInitRef.current) return;
    const toTitleCase = (val) => {
      if (!val || typeof val !== 'string') return null;
      const lower = val.toLowerCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    };
    if (initialUrgency) setUrgency(toTitleCase(initialUrgency));
    if (initialImpact) setImpact(toTitleCase(initialImpact));
    didInitRef.current = true;
  }, [initialUrgency, initialImpact]);

  const didMountRef = useRef(false);
  useEffect(() => {
    if (onPriorityChange) {
      onPriorityChange(priority);
    }
    if (onPriorityDataChange) {
      const toUpper = (v) => (typeof v === 'string' ? v.toUpperCase() : v);
      // Avoid emitting before initial hydration completes
      if (didMountRef.current) {
        onPriorityDataChange({ impact: toUpper(impact), urgency: toUpper(urgency), priority });
      }
    }
    if (!didMountRef.current) didMountRef.current = true;
  }, [priority, impact, urgency, onPriorityChange, onPriorityDataChange]);

  return (
    <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
      <div style={{ flex: 1 }}>
        <span style={{ 
          display: 'block', 
          marginBottom: '4px',
          color: isDarkMode ? '#a0a0a0' : '#666',
          fontSize: '12px'
        }}>
          Urgency
        </span>
        <Select
          placeholder="Select urgency"
          value={urgency}
          onChange={setUrgency}
          style={{ width: '100%' }}
          options={[
            { value: 'High', label: 'High' },
            { value: 'Medium', label: 'Medium' },
            { value: 'Low', label: 'Low' }
          ]}
        />
      </div>
      
      <div style={{ flex: 1 }}>
        <span style={{ 
          display: 'block', 
          marginBottom: '4px',
          color: isDarkMode ? '#a0a0a0' : '#666',
          fontSize: '12px'
        }}>
          Impact
        </span>
        <Select
          placeholder="Select impact"
          value={impact}
          onChange={setImpact}
          style={{ width: '100%' }}
          options={[
            { value: 'High', label: 'High' },
            { value: 'Medium', label: 'Medium' },
            { value: 'Low', label: 'Low' }
          ]}
        />
      </div>

      <div style={{ flex: 1 }}>
        <span style={{ 
          display: 'block', 
          marginBottom: '4px',
          color: isDarkMode ? '#a0a0a0' : '#666',
          fontSize: '12px'
        }}>
          Priority
        </span>
        <div
          style={{
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '16px',
            fontWeight: '500',
            fontSize: '12px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            ...getPriorityStyle(priority)
          }}
        >
          {priority || 'Select above'}
        </div>
      </div>
    </div>
  );
};

export default PriorityGridCalculator;