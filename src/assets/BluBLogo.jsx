import React from 'react';

const BluBLogo = ({ width = 120, height = 40, isDarkMode = false }) => {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 120 40"
      xmlns="http://www.w3.org/2000/svg"
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <text
        x="5"
        y="35"
        fontSize="42"
        fontWeight="700"
        fontFamily="'Montserrat', 'Inter', 'Poppins', 'Open Sans', 'Roboto', sans-serif"
        fill={isDarkMode ? "#ffffff" : "#2c3e50"}
        letterSpacing="-1px"
      >
        Blue
      </text>
      <text
        x="78%"
        y="35"
        fontSize="42"
        fontWeight="700"
        fontFamily="'Montserrat', 'Inter', 'Poppins', 'Open Sans', 'Roboto', sans-serif"
        fill="#3498db"
        letterSpacing="-1px"
      >
        B
      </text>
    </svg>
  );
};

export default BluBLogo;
