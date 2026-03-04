import React, { useState, useEffect } from 'react';
import { Button } from 'antd';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const quillModules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike', 'blockquote'],
    [{ 'list': 'ordered' }, { 'list': 'bullet' }],
    [{ 'indent': '-1' }, { 'indent': '+1' }],
    [{ 'color': [] }, { 'background': [] }],
    [{ 'align': [] }],
    ['link', 'image', 'video'],
    ['clean']
  ],
  clipboard: {
    matchVisual: false,
  },
};

const quillFormats = [
  'header',
  'bold', 'italic', 'underline', 'strike', 'blockquote',
  'list', 'bullet', 'indent',
  'link', 'image', 'video',
  'color', 'background', 'align'
];

const RichTextEditor = ({ form, isDarkMode, fieldName, value, onChange, placeholder }) => {
  const [editorValue, setEditorValue] = useState(value || '');

  useEffect(() => {
    setEditorValue(value || '');
  }, [value]);

  const quillStyle = {
    backgroundColor: isDarkMode ? '#2a2a2a' : '#ffffff',
    color: isDarkMode ? '#d0d0d0' : '#000000',
    borderColor: isDarkMode ? '#444' : undefined,
    minHeight: '250px',
  };

  // Keep form in sync with editor
  const handleChange = (content) => {
    setEditorValue(content);
    if (onChange) {
      onChange(content);
    }
  };

  return (
    <div style={{ height: '100%' }}>
      <style>
        {`
          .quill {
            display: flex;
            flex-direction: column;
            height: 100%;
          }
          .quill .ql-container {
            flex: 1;
            overflow: auto;
            height: auto;
            max-height: 500px;
          }
          .quill .ql-editor {
            min-height: 250px;
            max-height: 500px;
            overflow-y: auto;
          }
          .quill .ql-toolbar {
            background-color: ${isDarkMode ? '#333' : '#f0f0f0'};
            border-color: ${isDarkMode ? '#444' : '#d9d9d9'};
          }
          .ql-snow .ql-tooltip {
            background-color: ${isDarkMode ? '#333' : '#fff'};
            color: ${isDarkMode ? '#d0d0d0' : '#000'};
            border-color: ${isDarkMode ? '#444' : '#d9d9d9'};
          }
          .ql-snow .ql-picker {
            color: ${isDarkMode ? '#d0d0d0' : '#000'};
          }
        `}
      </style>
      <ReactQuill
        theme="snow"
        value={editorValue}
        onChange={handleChange}
        modules={quillModules}
        formats={quillFormats}
        style={quillStyle}
        placeholder={placeholder}
      />
    </div>
  );
};

export default RichTextEditor;