import React from "react";
import { Card, Typography, Empty, Progress } from "antd";
import { SettingOutlined } from "@ant-design/icons";

const { Text } = Typography;

const CategoryBreakdown = ({ categoryData, getCategoryIcon, themeColors, isDarkMode }) => {
  return (
    <Card
      title={
        <Text
          strong
          style={{ fontSize: 16, color: themeColors.text }}
        >
          <SettingOutlined style={{ marginRight: 8 }} />
          Category Breakdown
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
    >
      <div style={{ padding: "16px 0" }}>
        {categoryData.length > 0 ? (
          categoryData.map((item, index) => (
            <div
              key={index}
              style={{
                marginBottom: 16,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "8px 12px",
                borderRadius: 8,
                backgroundColor: isDarkMode
                  ? "rgba(255,255,255,0.02)"
                  : "rgba(0,0,0,0.02)",
                border: `1px solid ${
                  isDarkMode
                    ? "rgba(255,255,255,0.05)"
                    : "rgba(0,0,0,0.05)"
                }`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: 12,
                    height: 12,
                    backgroundColor: item.color,
                    borderRadius: "50%",
                    marginRight: 12,
                  }}
                ></div>
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    color: themeColors.text,
                    fontSize: 14,
                    fontWeight: 500,
                  }}
                >
                  {getCategoryIcon(item.name)}
                  {item.name}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                }}
              >
                <Progress
                  percent={
                    (item.value /
                      Math.max(
                        ...categoryData.map((d) => d.value)
                      )) *
                    100
                  }
                  showInfo={false}
                  strokeColor={item.color}
                  style={{ width: 100 }}
                  strokeWidth={6}
                />
                <Text
                  strong
                  style={{
                    color: themeColors.text,
                    fontSize: 14,
                  }}
                >
                  {item.value}
                </Text>
                <Text
                  style={{
                    color: themeColors.textSecondary,
                    fontSize: 12,
                  }}
                >
                  (
                  {(
                    (item.value /
                      categoryData.reduce(
                        (s, x) => s + x.value,
                        0
                      )) *
                      100 || 0
                  ).toFixed(0)}
                  %)
                </Text>
              </div>
            </div>
          ))
        ) : (
          <Empty
            description="No category data available"
            style={{ padding: "40px 0" }}
          />
        )}
      </div>
    </Card>
  );
};

export default CategoryBreakdown;