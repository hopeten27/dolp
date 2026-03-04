import React, { useState, useEffect } from "react";
import { Card, Select, Typography } from "antd";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  BarChart,
} from "recharts";
import { useQuery } from '@tanstack/react-query';
import api from '../../api';

const { Option } = Select;
const { Text } = Typography;

const StatusChart = ({ isDarkMode, filterType, selectedYear, dateRange }) => {
  const [period, setPeriod] = useState("Monthly");
  const [trendData, setTrendData] = useState([]);
  const { data = [], isLoading } = useQuery({
    queryKey: ['incidents', 'incident_trends', period, filterType, selectedYear, dateRange],
    queryFn: async () => {
      const params = { period };
      
      if (filterType === 'year' && selectedYear) {
        params.year = selectedYear;
      } else if (filterType === 'range' && dateRange && dateRange.length === 2) {
        params.date_from = dateRange[0].format('YYYY-MM-DD');
        params.date_to = dateRange[1].format('YYYY-MM-DD');
      }
      
      const response = await api.get('/incidents/incident_trends/', { params });
      return response.data;
    },
    staleTime: 30000,
  });
  useEffect(() => {
    setTrendData(data);
  }, [data]);

  // Status line colors
  // const lineColors = {
  //   completed: "#10b981", // emerald
  //   rejected: "#ef4444", // red
  //   falsePositive: "#f59e0b", // amber
  // };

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
              color: isDarkMode ? "#e0e0e0" : "#1F2937",
              fontWeight: 600,
              fontSize: "16px",
              margin: 0,
              fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
            }}
          >
            Incident Trends {filterType === 'year' && selectedYear ? `(${selectedYear})` : 
                            filterType === 'range' && dateRange ? `(${dateRange[0].format('MMM YYYY')} - ${dateRange[1].format('MMM YYYY')})` : ''}
          </Text>
          <Select
            defaultValue="Monthly"
            size="small"
            style={{
              width: "100px",
              fontSize: "12px",
              border: isDarkMode
                ? "1px solid rgba(255, 255, 255, 0.1)"
                : "1px solid rgba(0, 0, 0, 0.06)",
              borderRadius: "6px",
            }}
            dropdownStyle={{ fontSize: "12px" }}
            onChange={(value) => setPeriod(value)}
          >
            <Option value="Monthly">Monthly</Option>
            <Option value="Quarterly">Quarterly</Option>
            {filterType !== 'year' && <Option value="Yearly">Yearly</Option>}
          </Select>
        </div>
      }
      style={{
        borderRadius: "10px",
        boxShadow: isDarkMode
          ? "0 4px 12px rgba(0, 0, 0, 0.15)"
          : "0 1px 3px rgba(0, 0, 0, 0.03)",
        backgroundColor: isDarkMode ? "#1a1a1a" : "#FFFFFF",
        height: "300px",
        border: isDarkMode ? "1px solid rgba(255, 255, 255, 0.05)" : "none",
        overflow: "hidden",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
      }}
      bodyStyle={{
        padding: "16px",
        height: "100%",
      }}
    >

        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={trendData} margin={{ top: 16, right: 24, left: 0, bottom: 52 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#333' : '#eee'} />
            <XAxis
              dataKey="period"
              tick={{ fill: isDarkMode ? '#e0e0e0' : '#222', fontSize: 12, fontWeight: 400 }}
              label={{
                value: filterType === 'year' && selectedYear ? `${period} (${selectedYear})` : 
                       filterType === 'range' && dateRange ? `${period} (${dateRange[0].format('MMM YYYY')} - ${dateRange[1].format('MMM YYYY')})` : 
                       period,
                position: 'insideBottom',
                offset: -5,
                style: { fill: isDarkMode ? '#e0e0e0' : '#222', fontSize: 12, fontWeight: 500 }
              }}
              axisLine={{ stroke: isDarkMode ? '#444' : '#bbb', strokeWidth: 1.5 }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: isDarkMode ? '#e0e0e0' : '#222', fontSize: 12, fontWeight: 400 }}
              label={{
                value: 'Incident Count',
                angle: -90,
                position: 'insideLeft',
                dy: 30, // Move label lower so it is not cut off
                style: { fill: isDarkMode ? '#e0e0e0' : '#222', fontSize: 12, fontWeight: 500 }
              }}
              axisLine={{ stroke: isDarkMode ? '#444' : '#bbb', strokeWidth: 1.5 }}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip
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
              cursor={{ fill: isDarkMode ? 'rgba(54,162,235,0.08)' : 'rgba(54,162,235,0.08)' }}
              formatter={(value, name, props) => {
                let displayName = name;
                if (name === 'falsePositive') displayName = 'Attempt';
                if (name === 'completed') displayName = 'Completed';
                if (name === 'rejected') displayName = 'Rejected';
                const { payload } = props;
                const periodInfo = payload?.year ? ` (${payload.period} ${payload.year})` : ` (${payload?.period || ''})`;
                return [`${value} incidents${periodInfo}`, displayName];
              }}
            />
            <Line type="monotone" dataKey="completed" stroke="#10b981" strokeWidth={4} dot={false} isAnimationActive={true} animationDuration={1200} />
            <Line type="monotone" dataKey="rejected" stroke="#ef4444" strokeWidth={4} dot={false} isAnimationActive={true} animationDuration={1200} />
            <Line type="monotone" dataKey="falsePositive" stroke="#f59e0b" strokeWidth={4} dot={false} isAnimationActive={true} animationDuration={1200} />
          </LineChart>
        </ResponsiveContainer>
    </Card>
  );
};

export default StatusChart;
