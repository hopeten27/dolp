import React, { useState, useEffect } from "react";
import { Card, Typography, Button, Empty } from "antd";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { ExpandOutlined } from "@ant-design/icons";
import { useQuery } from '@tanstack/react-query';
import api from '../../api';

const { Text } = Typography;

const TypeChart = ({ isDarkMode, filterType, selectedYear, dateRange }) => {
  const [expanded, setExpanded] = useState(false);
  const [visibleData, setVisibleData] = useState([]);
  const { data: typeData = [], isLoading } = useQuery({
    queryKey: ['incidents', 'type_counts', filterType, selectedYear, dateRange],
    queryFn: async () => {
      const params = {};
      
      if (filterType === 'year' && selectedYear) {
        params.year = selectedYear;
      } else if (filterType === 'range' && dateRange && dateRange.length === 2) {
        params.date_from = dateRange[0].format('YYYY-MM-DD');
        params.date_to = dateRange[1].format('YYYY-MM-DD');
      }
      
      const response = await api.get('/incidents/type_counts/', { params });
      return response.data;
    },
    staleTime: 30000,
  });

  // Beautiful color palette
  const BEAUTIFUL_COLORS = [
    "#22c55e", // green
    "#ec4899", // pink
    "#f59e0b", // amber
    "#10b981", // emerald
    "#3b82f6", // blue
    "#ef4444", // red
    "#06b6d4", // cyan
    "#84cc16", // lime
    "#f97316", // orange
    "#14b8a6", // teal
    "#0ea5e9", // sky
    "#65a30d", // green-600
  ];

  const getColorForEntry = (entry, index) => {
    return BEAUTIFUL_COLORS[index % BEAUTIFUL_COLORS.length];
  };

  // Update visible data when typeData or expanded state changes
  useEffect(() => {
    if (!typeData || typeData.length === 0) {
      setVisibleData([]);
      return;
    }

    // Always sort data by value in descending order for consistency
    const sortedData = [...typeData].sort((a, b) => b.value - a.value);

    // If expanded, show all sorted data
    if (expanded) {
      setVisibleData(sortedData);
      return;
    }

    // Otherwise, show only top 6 items with largest values
    setVisibleData(sortedData.slice(0, 6));
  }, [typeData, expanded]);

  // Toggle expanded view
  const toggleExpanded = () => {
    setExpanded(!expanded);
  };

  return (
    <Card
      title={
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
          }}
        >
          <Text
            style={{
              fontSize: "16px",
              fontWeight: 600,
              color: isDarkMode ? "#e0e0e0" : "#1F2937",
              margin: 0,
              fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
            }}
          >
            Attack Types
          </Text>
          <Button
            type="text"
            icon={<ExpandOutlined />}
            size="small"
            onClick={toggleExpanded}
            style={{
              color: isDarkMode ? "#a0a0a0" : "#6b7280",
              padding: "4px 8px",
            }}
            title={expanded ? "Show less" : "Show all"}
          />
        </div>
      }
      style={{
        backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
        borderRadius: "10px",
        boxShadow: isDarkMode
          ? "0 4px 12px rgba(0, 0, 0, 0.15)"
          : "0 2px 8px rgba(0, 0, 0, 0.03)",
        height: expanded ? "auto" : "300px",
        minHeight: "300px",
        display: "flex",
        flexDirection: "column",
        border: isDarkMode ? "1px solid rgba(255, 255, 255, 0.05)" : "none",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
      }}
      bodyStyle={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        overflow: "hidden",
        padding: "12px 0",
      }}
    >
      {visibleData.length === 0 ? (
        <Empty
          description={
            <span style={{ color: isDarkMode ? "#a0a0a0" : "#6b7280", fontWeight: 400, fontSize: 12 }}>
              No incident type data available
            </span>
          }
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          style={{ margin: "40px 0" }}
        />
      ) : (
        <ResponsiveContainer width="100%" height={expanded ? visibleData.length * 40 + 40 : 220}>
          <BarChart
            data={visibleData}
            layout="vertical"
            margin={{ top: 8, right: 24, left: 24, bottom: 8 }}
            barSize={18}
          >
            <defs>
              {visibleData.map((entry, index) => (
                <linearGradient key={index} id={`typeColor${index}`} x1="1" y1="0" x2="0" y2="0">
                  <stop offset="0%" stopColor={getColorForEntry(entry, index)} stopOpacity={0.85} />
                  <stop offset="100%" stopColor={getColorForEntry(entry, index)} stopOpacity={0.15} />
                </linearGradient>
              ))}
              <filter id="typeBarShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000" floodOpacity="0.10" />
              </filter>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#333' : '#eee'} />
            <XAxis
              type="number"
              axisLine={{ stroke: isDarkMode ? '#444' : '#bbb', strokeWidth: 1.5 }}
              tickLine={false}
              tick={{ fill: isDarkMode ? '#e0e0e0' : '#222', fontSize: 12, fontWeight: 400 }}
              label={{
                value: 'Incident Count',
                position: 'insideBottom',
                offset: -5,
                style: { fill: isDarkMode ? '#e0e0e0' : '#222', fontSize: 12, fontWeight: 500 }
              }}
              allowDecimals={false}
            />
            <YAxis
              dataKey="label"
              type="category"
              width={120}
              axisLine={{ stroke: isDarkMode ? '#444' : '#bbb', strokeWidth: 1.5 }}
              tickLine={false}
              tick={{ fill: isDarkMode ? '#e0e0e0' : '#222', fontSize: 12, fontWeight: 400 }}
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
              radius={[10, 10, 10, 10]}
              isAnimationActive={true}
              animationDuration={1200}
            >
              {visibleData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={`url(#typeColor${index})`}
                  filter="url(#typeBarShadow)"
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
};

export default TypeChart;
