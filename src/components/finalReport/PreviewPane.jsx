import React from 'react';

const PreviewPane = ({ form, isDarkMode }) => {
  return (
    <div style={{ 
      padding: 16, 
      backgroundColor: isDarkMode ? '#2a2a2a' : '#f5f5f5', 
      border: `1px solid ${isDarkMode ? '#444' : '#d9d9d9'}`, 
      borderRadius: 4, 
      height: '100%', 
      overflowY: 'auto',
      color: isDarkMode ? '#d0d0d0' : undefined
    }}>
      <h2 style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>Real-time Preview</h2>
      <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }} dangerouslySetInnerHTML={{ __html: form.getFieldValue('executive_summary') || '' }} />
      <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }} dangerouslySetInnerHTML={{ __html: form.getFieldValue('introduction') || '' }} />
      <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }} dangerouslySetInnerHTML={{ __html: form.getFieldValue('activities_done') || '' }} />
      <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }} dangerouslySetInnerHTML={{ __html: form.getFieldValue('findings') || '' }} />
      <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }} dangerouslySetInnerHTML={{ __html: form.getFieldValue('impact') || '' }} />
      <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }} dangerouslySetInnerHTML={{ __html: form.getFieldValue('analysis') || '' }} />
      <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }} dangerouslySetInnerHTML={{ __html: form.getFieldValue('conclusion') || '' }} />
      <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }} dangerouslySetInnerHTML={{ __html: form.getFieldValue('recommendations') || '' }} />
      <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }} dangerouslySetInnerHTML={{ __html: form.getFieldValue('references') || '' }} />
    </div>
  );
};

export default PreviewPane;