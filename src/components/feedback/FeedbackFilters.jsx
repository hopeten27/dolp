import React from "react";
import { Card, Row, Col, Select, DatePicker, Input, Segmented, Tag, Typography } from "antd";

const { Option } = Select;
const { RangePicker } = DatePicker;
const { Text } = Typography;

const FeedbackFilters = ({
  filterType,
  setFilterType,
  selectedYear,
  setSelectedYear,
  dateRange,
  setDateRange,
  categoryFilter,
  setCategoryFilter,
  ratingFilter,
  setRatingFilter,
  categoryOptions,
  isFiltered,
  themeColors,
  isDarkMode,
}) => {
  return (
    <Card
      style={{
        marginBottom: 5,
        borderRadius: 12,
        backgroundColor: themeColors.cardBg,
        border: isDarkMode
          ? "1px solid rgba(255, 255, 255, 0.08)"
          : "1px solid #e8e8e8",
        boxShadow: isDarkMode
          ? "0 4px 16px rgba(0,0,0,0.12)"
          : "0 2px 8px rgba(0,0,0,0.04)",
      }}
      bodyStyle={{ padding: "20px 24px" }}
      id="tour-feedback-filters"
    >
      <Row gutter={[16, 16]} align="middle" justify="space-between" className="filters-bar">
        <Col>
          <Text
            style={{
              color: themeColors.text,
              fontSize: 14,
              fontWeight: 600,
            }}
            id="tour-feedback-filters-label"
          >
            Filters:
          </Text>
        </Col>
        <Col>
          <Row gutter={[16, 16]} align="middle">
        <Col>
          <Select
            value={filterType}
            onChange={(value) => {
              setFilterType(value);
              if (value === "all") {
                setSelectedYear(null);
                setDateRange(null);
                setCategoryFilter("all");
                setRatingFilter("all");
              }
            }}
            size="small"
            style={{ width: 100 }}
            id="tour-feedback-filter-type"
          >
            <Option value="all">All Time</Option>
            <Option value="year">Year</Option>
            <Option value="range">Range</Option>
          </Select>
        </Col>
        {filterType === "year" && (
          <Col>
            <Select
              placeholder="Year"
              value={selectedYear}
              onChange={setSelectedYear}
              size="small"
              style={{ width: 80 }}
              allowClear
              id="tour-feedback-filter-year"
            >
              {Array.from(
                { length: 10 },
                (_, i) => new Date().getFullYear() - i
              ).map((year) => (
                <Option key={year} value={year}>
                  {year}
                </Option>
              ))}
            </Select>
          </Col>
        )}
        {filterType === "range" && (
          <Col>
            <RangePicker
              value={dateRange}
              onChange={setDateRange}
              format="YYYY-MM-DD"
              placeholder={["Start", "End"]}
              size="small"
              id="tour-feedback-filter-range"
            />
          </Col>
        )}

        <Col>
          <Select
            size="small"
            style={{ width: 140 }}
            value={categoryFilter}
            onChange={setCategoryFilter}
            id="tour-feedback-filter-category"
          >
            <Option value="all">All Categories</Option>
            {categoryOptions.map((c) => (
              <Option key={c} value={c}>
                {c}
              </Option>
            ))}
          </Select>
        </Col>
        <Col>
          <Select
            size="small"
            style={{ width: 120 }}
            value={ratingFilter}
            onChange={setRatingFilter}
            id="tour-feedback-filter-rating"
          >
            <Option value="all">All Ratings</Option>
            {[1, 2, 3, 4, 5].map((r) => (
              <Option key={r} value={r}>
                {r} Star{r > 1 ? "s" : ""}
              </Option>
            ))}
          </Select>
        </Col>

            {isFiltered && (
              <Col>
                <Tag 
                  color="blue" 
                  style={{ 
                    borderRadius: 20,
                    padding: "4px 12px",
                    fontSize: 12,
                    fontWeight: 500
                  }}
                >
                  Filters Applied
                </Tag>
              </Col>
            )}
          </Row>
        </Col>
      </Row>
    </Card>
  );
};

export default FeedbackFilters;