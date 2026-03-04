import React from "react";
import { Card, Typography } from "antd";

const { Title, Text } = Typography;

const OverviewCard = ({ title, value, icon, iconColor, isDarkMode, tagText, style: customStyle = {}, ...props }) => {
  // Modernized, more subtle colors
  const modernIconBgColor = isDarkMode
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(0, 0, 0, 0.03)";

  const modernIconColor = isDarkMode ? "rgba(255, 255, 255, 0.85)" : "#555555";

  return (
    <Card
      style={{
        backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
        borderRadius: "10px",
        boxShadow: isDarkMode
          ? "0 4px 12px rgba(0, 0, 0, 0.15)"
          : "0 2px 8px rgba(0, 0, 0, 0.03)",
        textAlign: "center",
        border: isDarkMode ? "1px solid rgba(255, 255, 255, 0.05)" : "none",
        transition: "transform 0.2s ease, box-shadow 0.2s ease",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        padding: '8px 0',
        ...customStyle
      }}
      hoverable
      {...props}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-start",
          padding: "0",
        }}
      >
        <div
          style={{
            backgroundColor: modernIconBgColor,
            borderRadius: "10px",
            width: "38px",
            height: "38px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginRight: "12px",
          }}
        >
          {React.cloneElement(icon, {
            style: {
              fontSize: "18px",
              color: iconColor || modernIconColor,
            },
          })}
        </div>
        <div style={{ textAlign: "left" }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: 2 }}>
            <span style={{
              color: isDarkMode ? "#e0e0e0" : "#333",
              fontWeight: 600,
              fontSize: "20px",
              letterSpacing: "-0.5px",
              lineHeight: 1.1,
              fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
            }}>{value}</span>
            {tagText && (
              <span style={{
                fontSize: '13px',
                color: isDarkMode ? 'rgba(255,255,255,0.65)' : '#888',
                fontWeight: 400,
                marginLeft: 2,
                lineHeight: 1.2,
                fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
              }}>{tagText}</span>
            )}
          </div>
          <Text
            style={{
              color: isDarkMode ? "rgba(255, 255, 255, 0.65)" : "#666",
              fontSize: "13px",
              fontWeight: 400,
              marginBottom: 0,
              fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
            }}
          >
            {title}
          </Text>
        </div>
      </div>
    </Card>
  );
};

export default OverviewCard;
