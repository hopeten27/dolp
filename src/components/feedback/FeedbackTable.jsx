import React from "react";
import { Card, Table, Button, Typography } from "antd";
import { DownloadOutlined } from "@ant-design/icons";

const { Text } = Typography;

const FeedbackTable = ({
  title,
  columns,
  dataSource,
  onExport,
  exportFilename,
  expandableRowRender,
  themeColors,
  isDarkMode,
}) => {
  return (
    <Card
      title={
        <Text
          strong
          style={{ fontSize: 18, color: themeColors.text, fontWeight: 600 }}
        >
          {title}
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
      extra={
        <Button
          icon={<DownloadOutlined />}
          type="primary"
          style={{
            background: themeColors.primary,
            borderColor: themeColors.primary,
            borderRadius: "6px",
          }}
          onClick={() => onExport(exportFilename)}
        >
          Export
        </Button>
      }
    >
      <Table
        columns={columns}
        dataSource={dataSource}
        rowKey="id"
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total, range) =>
            `${range[0]}-${range[1]} of ${total} items`,
          style: {
            color: themeColors.text,
          },
        }}
        scroll={{ x: 900 }}
        size="middle"
        expandable={expandableRowRender ? {
          expandedRowRender: expandableRowRender,
        } : undefined}
      />
    </Card>
  );
};

export default FeedbackTable;