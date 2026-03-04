import React from "react";
import { Card, Typography, Timeline, Empty, Tag, Button, Tooltip as AntdTooltip } from "antd";
import { CalendarOutlined, StarOutlined, MessageOutlined, PaperClipOutlined } from "@ant-design/icons";

const { Text } = Typography;

const RecentActivity = ({
  getRecentFeedback,
  recentCount,
  setRecentCount,
  getCategoryColor,
  getRatingColor,
  handleViewAttachment,
  timeAgo,
  themeColors,
  isDarkMode,
}) => {
  return (
    <Card
      title={
        <Text
          strong
          style={{ fontSize: 16, color: themeColors.text }}
        >
          <CalendarOutlined style={{ marginRight: 8 }} />
          Recent Activity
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
      <Timeline
        style={{
          padding: "16px 10px",
          maxHeight: 350,
          overflowY: "auto",
        }}
      >
        {getRecentFeedback().length > 0 ? (
          getRecentFeedback().map((item, index) => (
            <Timeline.Item
              key={index}
              color={
                item._kind === "satisfaction"
                  ? themeColors.success
                  : themeColors.primary
              }
            >
              <div
                style={{
                  padding: "8px 0",
                  borderBottom:
                    index < getRecentFeedback().length - 1
                      ? `1px solid ${
                          isDarkMode
                            ? "rgba(255,255,255,0.05)"
                            : "rgba(0,0,0,0.05)"
                        }`
                      : "none",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <Text
                    strong
                    style={{
                      color: themeColors.text,
                      fontSize: 14,
                    }}
                  >
                    {item._kind === "satisfaction"
                      ? "Satisfaction"
                      : "Feedback"}
                  </Text>
                  {item._kind === "satisfaction" &&
                  item.rating ? (
                    <Tag
                      color={getRatingColor(item.rating)}
                    >
                      {item.rating}/5 ⭐
                    </Tag>
                  ) : (
                    <Tag
                      color={getCategoryColor(
                        item.category || "GENERAL"
                      )}
                    >
                      {item.category || "GENERAL"}
                    </Tag>
                  )}
                </div>
                <div style={{ marginTop: 2 }}>
                  <AntdTooltip
                    title={new Date(
                      item.created_at
                    ).toLocaleString()}
                  >
                    <Text
                      style={{
                        color: themeColors.textSecondary,
                        fontSize: 12,
                      }}
                    >
                      {item.user ||
                        item.name ||
                        "Anonymous"}{" "}
                      • {timeAgo(item.created_at)}
                    </Text>
                  </AntdTooltip>
                </div>
                <AntdTooltip
                  title={
                    item.comment ||
                    item.message ||
                    "No message"
                  }
                >
                  <Text
                    style={{
                      maxWidth: 450,
                      display: "block",
                      color: themeColors.text,
                      fontSize: 13,
                      marginTop: 4,
                      lineHeight: 1.4,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {item.comment ||
                      item.message ||
                      "No message"}
                  </Text>
                </AntdTooltip>
                {item._kind === "website" &&
                  item.attachment && (
                    <div style={{ marginTop: 6 }}>
                      <Button
                        type="link"
                        size="small"
                        icon={<PaperClipOutlined />}
                        onClick={() =>
                          handleViewAttachment(
                            item.attachment,
                            item.name
                          )
                        }
                        style={{ padding: 0 }}
                      >
                        View attachment
                      </Button>
                    </div>
                  )}
              </div>
            </Timeline.Item>
          ))
        ) : (
          <Empty
            description="No recent activity"
            style={{ padding: "40px 0" }}
          />
        )}
      </Timeline>
      {getRecentFeedback().length > 0 && (
        <div style={{ textAlign: "center", paddingTop: 3 }}>
          <Button
            type="link"
            onClick={() =>
              setRecentCount((c) => (c === 5 ? 15 : 5))
            }
          >
            {recentCount === 5 ? "Show more" : "Show less"}
          </Button>
        </div>
      )}
    </Card>
  );
};

export default RecentActivity;