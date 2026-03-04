import React from "react";
import { Card, Row, Col, Typography, Empty } from "antd";
import { BugOutlined, StarOutlined } from "@ant-design/icons";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const { Text } = Typography;

const FeedbackCharts = ({ categoryData, ratingData, themeColors, isDarkMode }) => {
  return (
    <Row gutter={[32, 32]} style={{ marginBottom: 32 }}>
      <Col xs={24} lg={12}>
        <Card
          title={
            <Text
              strong
              style={{ fontSize: 16, color: themeColors.text }}
            >
              <BugOutlined style={{ marginRight: 8 }} />
              Feedback Categories
            </Text>
          }
          style={{
            background: themeColors.cardBg,
            borderRadius: 16,
            boxShadow: isDarkMode
              ? "0 8px 24px rgba(0,0,0,0.12)"
              : "0 4px 12px rgba(0,0,0,0.05)",
            border: isDarkMode
              ? "1px solid rgba(255, 255, 255, 0.08)"
              : "1px solid rgba(0,0,0,0.06)",
          }}
          bodyStyle={{ height: 380, padding: "16px" }}
        >
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={120}
                  paddingAngle={3}
                  dataKey="value"
                  strokeWidth={2}
                  stroke={isDarkMode ? "#2a2a2a" : "#fff"}
                >
                  {categoryData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      style={{
                        filter:
                          "drop-shadow(0 2px 4px rgba(0,0,0,0.1))",
                      }}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDarkMode
                      ? "#1a1a1a"
                      : "#fff",
                    color: isDarkMode ? "#e0e0e0" : "#333",
                    borderRadius: 8,
                    border: isDarkMode
                      ? "1px solid #333"
                      : "1px solid #e8e8e8",
                    fontSize: 13,
                    fontWeight: 500,
                    boxShadow: isDarkMode
                      ? "0 4px 16px rgba(0,0,0,0.3)"
                      : "0 4px 12px rgba(0,0,0,0.1)",
                    padding: "8px 12px",
                  }}
                  formatter={(value) => [
                    value,
                    "Feedback Count",
                  ]}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  wrapperStyle={{
                    fontSize: 12,
                    color: themeColors.text,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <Empty
              description="No category data available"
              style={{ padding: "60px 0" }}
            />
          )}
        </Card>
      </Col>
      <Col xs={24} lg={12}>
        <Card
          title={
            <Text
              strong
              style={{ fontSize: 16, color: themeColors.text }}
            >
              <StarOutlined style={{ marginRight: 8 }} />
              Satisfaction Ratings
            </Text>
          }
          style={{
            background: themeColors.cardBg,
            borderRadius: 16,
            boxShadow: isDarkMode
              ? "0 8px 24px rgba(0,0,0,0.12)"
              : "0 4px 12px rgba(0,0,0,0.05)",
            border: isDarkMode
              ? "1px solid rgba(255, 255, 255, 0.08)"
              : "1px solid rgba(0,0,0,0.06)",
          }}
          bodyStyle={{ height: 380, padding: "16px" }}
        >
          {ratingData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={ratingData}
                margin={{
                  top: 16,
                  right: 24,
                  left: 0,
                  bottom: 8,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDarkMode ? "#333" : "#eee"}
                  strokeOpacity={0.5}
                />
                <XAxis
                  dataKey="name"
                  tick={{
                    fill: themeColors.textSecondary,
                    fontSize: 12,
                  }}
                  axisLine={{
                    stroke: isDarkMode ? "#444" : "#ddd",
                    strokeWidth: 1,
                  }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{
                    fill: themeColors.textSecondary,
                    fontSize: 12,
                  }}
                  axisLine={{
                    stroke: isDarkMode ? "#444" : "#ddd",
                    strokeWidth: 1,
                  }}
                  tickLine={false}
                  width={40}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDarkMode
                      ? "#1a1a1a"
                      : "#fff",
                    color: isDarkMode ? "#e0e0e0" : "#333",
                    borderRadius: 8,
                    border: isDarkMode
                      ? "1px solid #333"
                      : "1px solid #e8e8e8",
                    fontSize: 13,
                    fontWeight: 500,
                    boxShadow: isDarkMode
                      ? "0 4px 16px rgba(0,0,0,0.3)"
                      : "0 4px 12px rgba(0,0,0,0.1)",
                    padding: "8px 12px",
                  }}
                  formatter={(value) => [value, "Responses"]}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {ratingData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <Empty
              description="No rating data available"
              style={{ padding: "60px 0" }}
            />
          )}
        </Card>
      </Col>
    </Row>
  );
};

export default FeedbackCharts;