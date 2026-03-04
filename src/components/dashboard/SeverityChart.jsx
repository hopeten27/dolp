import React from 'react';
import { Card, Typography } from 'antd';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import api from '../../api';

const { Text } = Typography;

const SeverityChart = ({ isDarkMode, filterType, selectedYear, dateRange }) => {
  const { data: severityData = [], isLoading } = useQuery({
    queryKey: ['incidents', 'severity_counts', filterType, selectedYear, dateRange],
    queryFn: async () => {
      const params = {};
      
      if (filterType === 'year' && selectedYear) {
        params.year = selectedYear;
      } else if (filterType === 'range' && dateRange && dateRange.length === 2) {
        params.date_from = dateRange[0].format('YYYY-MM-DD');
        params.date_to = dateRange[1].format('YYYY-MM-DD');
      }
      
      const response = await api.get('/incidents/severity_counts/', { params });
      return response.data;
    },
    staleTime: 30000,
  });

  // Severity color palette matching IncidentTable.jsx
  const getSeverityColor = (label) => {
    switch ((label || '').toUpperCase()) {
      case 'CRITICAL':
        return '#f44336';
      case 'HIGH':
        return '#ff9800';
      case 'MEDIUM':
        return '#ffeb3b';
      case 'LOW':
        return '#4caf50';
      default:
        return '#e0e0e0';
    }
  };

  return (
    <Card
      title={
        <Text style={{ 
          fontSize: "16px", 
          fontWeight: 600, 
          color: isDarkMode ? '#e0e0e0' : '#1F2937',
          margin: 0,
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
        }}>
          Severity Distribution
        </Text>
      }
      style={{
        backgroundColor: isDarkMode ? '#1a1a1a' : "#ffffff",
        borderRadius: "10px",
        boxShadow: isDarkMode 
          ? '0 4px 12px rgba(0, 0, 0, 0.15)' 
          : '0 2px 8px rgba(0, 0, 0, 0.03)',
        height: "300px",
        display: "flex",
        flexDirection: "column",
        border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.05)' : 'none',
        overflow: 'hidden',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
      }}
      bodyStyle={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: '12px'
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={severityData}
          barSize={18}
          margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
        >
          <defs>
            <filter id="barShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000" floodOpacity="0.10" />
            </filter>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#333' : '#eee'} />
          <XAxis
            dataKey="label"
            axisLine={{ stroke: isDarkMode ? '#444' : '#bbb', strokeWidth: 1.5 }}
            tickLine={false}
            tick={{ fill: isDarkMode ? '#e0e0e0' : '#222', fontSize: 12, fontWeight: 400 }}
            label={{
              value: 'Severity',
              position: 'insideBottom',
              offset: -5,
              style: { fill: isDarkMode ? '#e0e0e0' : '#222', fontSize: 12, fontWeight: 500 }
            }}
          />
          <YAxis
            axisLine={{ stroke: isDarkMode ? '#444' : '#bbb', strokeWidth: 1.5 }}
            tickLine={false}
            tick={{ fill: isDarkMode ? '#e0e0e0' : '#222', fontSize: 12, fontWeight: 400 }}
            domain={[0, 'dataMax']}
            allowDecimals={false}
            label={{
              value: 'Incident Count',
              angle: -90,
              position: 'insideLeft',
              dy: 30, // Move label lower so it is not cut off
              style: { fill: isDarkMode ? '#e0e0e0' : '#222', fontSize: 12, fontWeight: 500 }
            }}
          />
          <Tooltip
            cursor={{ fill: isDarkMode ? 'rgba(54,162,235,0.08)' : 'rgba(54,162,235,0.08)' }}
            contentStyle={{
              backgroundColor: isDarkMode ? '#1a1a1a' : '#fff',
              color: isDarkMode ? '#e0e0e0' : '#333',
              borderRadius: 10,
              border: 'none',
              fontSize: 12,
              fontWeight: 400,
              boxShadow: isDarkMode ? '0 4px 16px #0008' : '0 2px 8px #0002',
              padding: '10px 16px',
              minWidth: 80
            }}
            formatter={(value, name, props) => [<span style={{color: isDarkMode ? '#e0e0e0' : '#222', fontWeight: 400, fontSize: 12}}>{value} cases</span>, '']}
          />
          <Bar
            dataKey="value"
            radius={[10, 10, 0, 0]}
            isAnimationActive={true}
            animationDuration={1200}
          >
            {severityData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={getSeverityColor(entry.label)}
                filter="url(#barShadow)"
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
     
    </Card>
  );
};

export default SeverityChart;