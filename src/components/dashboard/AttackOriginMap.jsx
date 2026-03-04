import React, { useState, useEffect, useMemo, useCallback } from "react";
import { ComposableMap, Geographies, Geography, Marker, ZoomableGroup } from "react-simple-maps";
// Removed unused import: import { scaleLinear } from "d3-scale";
import api from "../../api";
import { Card, Typography, Spin, Row, Col, Statistic, List, Avatar } from "antd";
import { FireOutlined, GlobalOutlined, WarningOutlined, AlertOutlined, ThunderboltOutlined } from "@ant-design/icons";
// Import the country mappings from the new file
import { topoJsonToIso3, normalizeCountryName as normalizeCountry } from "../../utils/countryMappings";
import { useQuery } from '@tanstack/react-query';

const { Title, Text } = Typography;

const AttackOriginMap = ({ isDarkMode, filterType = 'all', selectedYear = null, dateRange = null }) => {
  const [countryMapping, setCountryMapping] = useState({});
  const [error, setError] = useState(null);
  const [tooltipContent, setTooltipContent] = useState({});
  const [allCentroids, setAllCentroids] = useState({}); // Keep this as it's used in fetchTopoJson
  const [loading, setLoading] = useState(true);
  // Add state for mouse position - used in tooltip positioning
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  
  const { data: originData = [], isLoading: originLoading } = useQuery({
    queryKey: ['incidents', 'attack_origin_counts', filterType, selectedYear, dateRange?.map(d => d?.format?.('YYYY-MM-DD')).join('-')],
    queryFn: async () => {
      const params = {};
      
      if (filterType === 'year' && selectedYear) {
        params.year = selectedYear;
      } else if (filterType === 'range' && dateRange && dateRange.length === 2) {
        params.date_from = dateRange[0].format('YYYY-MM-DD');
        params.date_to = dateRange[1].format('YYYY-MM-DD');
      }
      
      console.log('AttackOriginMap API call with params:', params);
      const response = await api.get('/incidents/attack_origin_counts/', { params });
      return response.data;
    },
    staleTime: 0,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    const fetchCountryMapping = async () => {
      try {
        const response = await api.get("/countries/");
        setCountryMapping(response.data);
      } catch (err) {
        console.error("Error fetching country mapping:", err);
        setError("Failed to load country mapping data");
      }
    };
    fetchCountryMapping();

    const fetchTopoJson = async () => {
      try {
        const response = await fetch(
          "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json"
        );
        const topoData = await response.json();
        const centroidMap = {};
        topoData.objects.countries.geometries.forEach(geo => {
          const topoJsonId = geo.id || geo.properties.id;
          const countryCode = topoJsonToIso3[topoJsonId] || topoJsonId;
          const centroid = geo.centroid || [0, 0];
          centroidMap[countryCode] = centroid;
        });
        setAllCentroids(centroidMap);
      } catch (error) {
        console.error("Failed to fetch TopoJSON:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTopoJson();
  }, []);

  // Use the imported normalizeCountry function with the countryMapping parameter
  const normalizeCountryName = useCallback((name) => {
    return normalizeCountry(name, countryMapping);
  }, [countryMapping]);

  // Build attacksByCountry from originData
  const attacksByCountry = useMemo(() => {
    const countryData = {};
    if (Object.keys(countryMapping).length === 0 || !originData || originData.length === 0) {
      return {};
    }
    originData.forEach(item => {
      // item.label is the country name, item.value is the count
      const countryName = normalizeCountryName(item.label);
      const countryCode = countryMapping[countryName];
      if (countryCode) {
        countryData[countryCode] = item.value;
      }
    });
    return countryData;
  }, [originData, countryMapping, normalizeCountryName]);

  // Get top 3 countries with most attacks
  const topCountries = useMemo(() => {
    if (Object.keys(attacksByCountry).length === 0) return [];
    // Create array of [countryCode, attackCount] pairs
    const countryPairs = Object.entries(attacksByCountry);
    // Sort by attack count in descending order
    // Add secondary sort by country name to ensure consistent ordering when counts are equal
    countryPairs.sort((a, b) => {
      // First sort by attack count in descending order
      const countDiff = b[1] - a[1];
      if (countDiff !== 0) return countDiff;
      // If counts are equal, sort alphabetically by country name
      const nameA = Object.keys(countryMapping).find(key => countryMapping[key] === a[0]) || a[0];
      const nameB = Object.keys(countryMapping).find(key => countryMapping[key] === b[0]) || b[0];
      return nameA.localeCompare(nameB);
    });
    // Take top 3 (or fewer if less than 3 countries)
    const top3 = countryPairs.slice(0, 3);
    // Map to objects with country names
    return top3.map(([code, count]) => {
      const countryName = Object.keys(countryMapping).find(
        (key) => countryMapping[key] === code
      ) || code;
      return { code, name: countryName, count };
    });
  }, [attacksByCountry, countryMapping]);

  // Calculate total attacks for percentage calculation
  const totalAttacks = useMemo(() => {
    return Object.values(attacksByCountry).reduce((sum, count) => sum + count, 0);
  }, [attacksByCountry]);

  if (error) {
    return (
      <Card 
      id="tour-attack-origin-map"
        title={
          <Text style={{ 
            fontSize: "16px", 
            fontWeight: "600", 
            color: isDarkMode ? '#e0e0e0' : '#1F2937',
            margin: 0,
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
          }}>
            Attack Origin Map
          </Text>
        }
        style={{
          backgroundColor: isDarkMode ? '#1a1a1a' : "#ffffff",
          borderRadius: "10px",
          boxShadow: isDarkMode 
            ? '0 4px 12px rgba(0, 0, 0, 0.15)' 
            : '0 2px 8px rgba(0, 0, 0, 0.03)',
          border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.05)' : 'none',
          overflow: 'hidden'
        }}
      >
        <div style={{ padding: '20px', textAlign: 'center' }}>
          <Text style={{ color: '#ff4d4f', fontSize: '14px' }}>{error}</Text>
        </div>
      </Card>
    );
  }

  if (originLoading || Object.keys(countryMapping).length === 0) {
    return (
      <Card 
      id="tour-attack-origin-map"
        title={
          <Text style={{ 
            fontSize: "16px", 
            fontWeight: "600", 
            color: isDarkMode ? '#e0e0e0' : '#1F2937',
            margin: 0,
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
          }}>
            Attack Origin Map
          </Text>
        }
        style={{
          backgroundColor: isDarkMode ? '#1a1a1a' : "#ffffff",
          borderRadius: "10px",
          boxShadow: isDarkMode 
            ? '0 4px 12px rgba(0, 0, 0, 0.15)' 
            : '0 2px 8px rgba(0, 0, 0, 0.03)',
          border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.05)' : 'none',
          overflow: 'hidden'
        }}
      >
        <div style={{ padding: '20px', textAlign: 'center' }}>
          <Spin tip="Loading map data..." />
        </div>
      </Card>
    );
  }

  // Use a better color scale for the map - viridis-inspired color palette
  const getMapColor = (value, max) => {
    if (!value) return isDarkMode ? "#2a2a2a" : "#e6e6e6";
    
    // Normalize value between 0 and 1
    const normalized = value / max;
    
    // Viridis-inspired color palette (from purple to yellow-green)
    const colors = [
      [68, 1, 84],    // Dark purple
      [59, 82, 139],  // Blue
      [33, 144, 141], // Teal
      [93, 201, 99],  // Green
      [253, 231, 37]  // Yellow
    ];
    
    // Find the two colors to interpolate between
    const idx = Math.min(Math.floor(normalized * (colors.length - 1)), colors.length - 2);
    const t = (normalized - idx / (colors.length - 1)) * (colors.length - 1);
    
    // Linear interpolation between the two colors
    const r = Math.round(colors[idx][0] + t * (colors[idx + 1][0] - colors[idx][0]));
    const g = Math.round(colors[idx][1] + t * (colors[idx + 1][1] - colors[idx][1]));
    const b = Math.round(colors[idx][2] + t * (colors[idx + 1][2] - colors[idx][2]));
    
    return `rgb(${r}, ${g}, ${b})`;
  };

  const handleMouseEnter = (geo, event) => {
    // Update to capture the mouse event
    const topoJsonId = geo.id || geo.properties.id;
    const countryCode = topoJsonToIso3[topoJsonId] || topoJsonId;
    const attackCount = attacksByCountry[countryCode] || 0;
    const countryName = Object.keys(countryMapping).find(
      (key) => countryMapping[key] === countryCode
    ) || geo.properties.name || "Unknown";
    
    // Store the tooltip content without coordinates
    setTooltipContent({
      content: `${countryName}: ${attackCount} attacks`
    });
    
    // Store the current mouse position
    if (event) {
      setMousePosition({ x: event.clientX, y: event.clientY });
    }
  };

  const handleMouseMove = (event) => {
    // Update mouse position on move
    if (tooltipContent.content) {
      setMousePosition({ x: event.clientX, y: event.clientY });
    }
  };

  const handleMouseLeave = () => {
    setTooltipContent({});
  };

  // Get medal colors for top 3
  const getMedalColor = (index) => {
    switch(index) {
      case 0: return '#FFD700'; // Gold
      case 1: return '#C0C0C0'; // Silver
      case 2: return '#CD7F32'; // Bronze
      default: return '#1890ff';
    }
  };

  // Get medal icon for top 3
  // Replace the getMedalIcon function with getAttackIcon
  const getAttackIcon = (index) => {
    switch(index) {
      case 0: return <ThunderboltOutlined style={{ color: '#FFD700', fontSize: '24px' }} />;
      case 1: return <AlertOutlined style={{ color: '#C0C0C0', fontSize: '22px' }} />;
      case 2: return <WarningOutlined style={{ color: '#CD7F32', fontSize: '20px' }} />;
      default: return <GlobalOutlined />;
    }
  };

  const maxAttacks = Math.max(...Object.values(attacksByCountry), 1);

  return (
    <Card 
    id="tour-attack-origin-map"
      title={
        <Text style={{ 
          fontSize: "16px", 
          fontWeight: "600", 
          color: isDarkMode ? '#e0e0e0' : '#1F2937',
          margin: 0,
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        }}>
          Attack Origin Map
        </Text>
      }
      style={{
        backgroundColor: isDarkMode ? '#1a1a1a' : "#ffffff",
        borderRadius: "10px",
        boxShadow: isDarkMode 
          ? '0 4px 12px rgba(0, 0, 0, 0.15)' 
          : '0 2px 8px rgba(0, 0, 0, 0.03)',
        border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.05)' : 'none',
        overflow: 'hidden'
      }}
    >
      
      <Row gutter={[16, 16]} style={{ padding: '0 16px 16px' }}>
        {/* Left Column - Map */}
        <Col xs={24} md={16} style={{ height: '400px' }}>
          <div 
          id="tour-attack-origin-map-canvas"
            style={{ position: "relative", height: '100%', borderRadius: '8px', overflow: 'hidden' }}
            onMouseMove={handleMouseMove} // Add mouse move handler to the container
          >
            <ComposableMap
              projection="geoMercator"
              projectionConfig={{
                scale: 130,
                center: [0, 30],
              }}
              style={{
                width: "100%",
                height: "100%",
                backgroundColor: isDarkMode ? "#121212" : "#f0f7ff",
                borderRadius: "8px",
              }}
            >
              <ZoomableGroup zoom={1} minZoom={1} maxZoom={3}>
                <Geographies geography="https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json">
                  {({ geographies }) =>
                    geographies.map((geo) => {
                      const topoJsonId = geo.id || geo.properties.id;
                      const countryCode = topoJsonToIso3[topoJsonId] || topoJsonId;
                      
                      // Check if country is in top 3
                      const isTopCountry = topCountries.some(c => c.code === countryCode);
                      const topIndex = topCountries.findIndex(c => c.code === countryCode);
                      
                      return (
                        <Geography
                          key={geo.rsmKey}
                          geography={geo}
                          fill={
                            isTopCountry 
                              ? getMedalColor(topIndex) // Use medal color for top 3
                              : getMapColor(attacksByCountry[countryCode], maxAttacks) // Use viridis color scale for others
                          }
                          stroke={isDarkMode ? "#444444" : "#d9d9d9"}
                          strokeWidth={isTopCountry ? 1 : 0.5}
                          style={{
                            default: {
                              outline: "none",
                              transition: "all 250ms",
                            },
                            hover: {
                              fill: isTopCountry
                                ? getMedalColor(topIndex)
                                : attacksByCountry[countryCode]
                                  ? getMapColor(attacksByCountry[countryCode] * 1.2, maxAttacks)
                                  : isDarkMode ? "#3a3a3a" : "#d9d9d9",
                              stroke: isDarkMode ? "#ffffff" : "#000000",
                              strokeWidth: 0.75,
                              outline: "none",
                              cursor: "pointer",
                              opacity: 0.9,
                            },
                            pressed: {
                              outline: "none",
                            },
                          }}
                          onMouseEnter={(event) => handleMouseEnter(geo, event.nativeEvent)} // Pass the event
                          onMouseLeave={handleMouseLeave}
                        />
                      );
                    })
                  }
                </Geographies>
                
              </ZoomableGroup>
            </ComposableMap>
            {tooltipContent.content && (
              <div
                style={{
                  position: "absolute",
                  background: isDarkMode ? "rgba(33, 33, 33, 0.9)" : "rgba(255, 255, 255, 0.9)",
                  color: isDarkMode ? "#f0f0f0" : "#000000",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  pointerEvents: "none",
                  zIndex: 1000,
                  top: "10px", // Fixed position at the top
                  left: "10px", // Fixed position at the left
                  boxShadow: isDarkMode ? "0 2px 8px rgba(0,0,0,0.5)" : "0 2px 8px rgba(0,0,0,0.15)",
                  fontSize: "14px",
                  fontWeight: "500",
                  border: isDarkMode ? "1px solid #444" : "1px solid #e8e8e8",
                  maxWidth: "250px",
                  whiteSpace: "nowrap",
                }}
              >
                {tooltipContent.content}
              </div>
            )}
          </div>
        </Col>
        
        {/* Right Column - Top 3 Countries */}
        <Col xs={24} md={8}>
          <Card
          id="tour-top-attack-origins"
            title="Top Attack Origins"
            headStyle={{ 
              backgroundColor: isDarkMode ? '#2a2a2a' : '#f0f7ff',
              color: isDarkMode ? '#f0f0f0' : '#000000',
              borderBottom: isDarkMode ? '1px solid #333' : '1px solid #e8e8e8',
              padding: '12px 16px'
            }}
            bodyStyle={{ 
              padding: '0', 
              height: '352px',
              backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: topCountries.length === 0 ? 'center' : 'flex-start'
            }}
            style={{ 
              height: '100%',
              borderRadius: '8px',
              boxShadow: isDarkMode ? '0 2px 8px rgba(0,0,0,0.2)' : '0 2px 8px rgba(0,0,0,0.1)',
            }}
          >
            {topCountries.length > 0 ? (
              <List
                itemLayout="horizontal"
                dataSource={topCountries}
                renderItem={(country, index) => {
                  const percentage = Math.round((country.count / totalAttacks) * 100);
                  return (
                    <List.Item
                      style={{ 
                        padding: '16px', 
                        borderBottom: index < topCountries.length - 1 ? 
                          (isDarkMode ? '1px solid #333' : '1px solid #f0f0f0') : 'none',
                        backgroundColor: index % 2 === 0 ? 
                          (isDarkMode ? '#222' : '#fafafa') : 
                          (isDarkMode ? '#1a1a1a' : '#ffffff')
                      }}
                    >
                      <List.Item.Meta
                        avatar={
                          <Avatar 
                            icon={getAttackIcon(index)} 
                            style={{ 
                              backgroundColor: isDarkMode ? '#2a2a2a' : '#f0f0f0',
                              border: `2px solid ${getMedalColor(index)}`,
                            }} 
                            size="large"
                          />
                        }
                        title={
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Text strong style={{ color: isDarkMode ? '#f0f0f0' : '#000000', fontSize: '16px' }}>
                              {country.name}
                            </Text>
                            <Text style={{ color: isDarkMode ? '#d9d9d9' : '#595959' }}>
                              {percentage}%
                            </Text>
                          </div>
                        }
                        description={
                          <div style={{ marginTop: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <FireOutlined style={{ color: '#ff4d4f' }} />
                              <Text style={{ color: isDarkMode ? '#d9d9d9' : '#595959' }}>
                                {country.count} {country.count === 1 ? 'attack' : 'attacks'}
                              </Text>
                            </div>
                            <div 
                              style={{ 
                                height: '6px', 
                                backgroundColor: isDarkMode ? '#333' : '#f0f0f0', 
                                borderRadius: '3px',
                                marginTop: '8px',
                                overflow: 'hidden'
                              }}
                            >
                              <div 
                                style={{ 
                                  width: `${percentage}%`, 
                                  height: '100%', 
                                  backgroundColor: getMedalColor(index),
                                  borderRadius: '3px'
                                }}
                              />
                            </div>
                          </div>
                        }
                      />
                    </List.Item>
                  );
                }}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: '20px' }}>
                <GlobalOutlined style={{ fontSize: '48px', color: isDarkMode ? '#555' : '#d9d9d9', marginBottom: '16px' }} />
                <Text style={{ color: isDarkMode ? '#d9d9d9' : '#595959', display: 'block' }}>
                  No attack data available
                </Text>
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </Card>
  );
};

export default AttackOriginMap;