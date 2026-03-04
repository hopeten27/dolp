import React from "react";
import { Card, Typography, Space, Tooltip } from "antd";
import { BulbOutlined, StarOutlined, PaperClipOutlined, InfoCircleOutlined } from "@ant-design/icons";

const { Text } = Typography;

const QuickInsights = ({ periodStats, getCategoryIcon, themeColors, isDarkMode }) => {
  return (
    <Card
      title={
        <Text
          strong
          style={{ fontSize: 16, color: themeColors.text }}
        >
          <BulbOutlined style={{ marginRight: 8 }} />
          Quick Insights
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
      <Space
        direction="vertical"
        size={16}
        style={{ width: "100%" }}
      >
        <Tooltip title="Most common feedback category and its percentage of total feedback">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              {getCategoryIcon(periodStats.topCategory || "GENERAL")}
              <Text style={{ color: themeColors.text }}>
                Top category
              </Text>
            </div>
            <Text strong style={{ color: themeColors.text }}>
              {periodStats.topCategory || "N/A"} ·{" "}
              {(periodStats.topCategoryShare * 100).toFixed(0)}%
            </Text>
          </div>
        </Tooltip>
        <Tooltip title="Percentage of satisfaction survey ratings that are 4 or 5 stars">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <StarOutlined style={{ color: isDarkMode ? '#fff' : 'inherit' }} />
              <Text style={{ color: themeColors.text }}>
                High survey ratings (4-5)
              </Text>
            </div>
            <Text strong style={{ color: themeColors.text }}>
              {(periodStats.highRatingsShare * 100).toFixed(
                0
              )}
              %
            </Text>
          </div>
        </Tooltip>
  <Tooltip title="Percentage of feedback ratings that are 4 or 5 stars">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <StarOutlined style={{ color: isDarkMode ? '#fff' : 'inherit' }} />
              <Text style={{ color: themeColors.text }}>
                High feedback ratings (4-5)
              </Text>
            </div>
            <Text strong style={{ color: themeColors.text }}>
              {(periodStats.highWebsiteRatingsShare * 100).toFixed(
                0
              )}
              %
            </Text>
          </div>
        </Tooltip>
  <Tooltip title="Percentage of feedback that includes file attachments">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <PaperClipOutlined style={{ color: isDarkMode ? '#fff' : 'inherit' }} />
              <Text style={{ color: themeColors.text }}>
                Feedback with attachments
              </Text>
            </div>
            <Text strong style={{ color: themeColors.text }}>
              {(periodStats.attachmentRate * 100).toFixed(0)}%
            </Text>
          </div>
        </Tooltip>
        <Tooltip title="Change in average satisfaction rating compared to previous 30 days. Positive values indicate improvement.">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <InfoCircleOutlined style={{ color: isDarkMode ? '#fff' : 'inherit' }} />
              <Text style={{ color: themeColors.text }}>
                Avg rating delta (30d)
              </Text>
            </div>
            <Text
              strong
              style={{
                color:
                  periodStats.deltaAvg >= 0
                    ? themeColors.success
                    : themeColors.error,
              }}
            >
              {periodStats.deltaAvg >= 0 ? "+" : ""}
              {periodStats.deltaAvg.toFixed(1)}
            </Text>
          </div>
        </Tooltip>
        <Tooltip title="Total number of feedback items received in the last 30 days">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <InfoCircleOutlined style={{ color: isDarkMode ? '#fff' : 'inherit' }} />
              <Text style={{ color: themeColors.text }}>
                Recent activity (30d)
              </Text>
            </div>
            <Text strong style={{ color: themeColors.text }}>
              {periodStats.recentActivity || 0}
            </Text>
          </div>
        </Tooltip>
      </Space>
    </Card>
  );
};

export default QuickInsights;