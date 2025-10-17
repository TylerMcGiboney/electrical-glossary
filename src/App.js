import React, { useState, useEffect, useMemo } from 'react';
import { X } from 'lucide-react';

const GlossaryApp = () => {
  const [glossaryData, setGlossaryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTags, setSelectedTags] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Google Sheets export URL
        const sheetId = '1O59GQgIPqJ8RoltP4zbjsdeiES52RuOQR3Z7nbr1cyk';
        const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
        
        const response = await fetch(csvUrl);

        if (!response.ok) {
          throw new Error('Failed to fetch data from Google Sheets');
        }

        const csvText = await response.text();
        
        // Parse CSV with proper handling for quoted fields
        const lines = csvText.trim().split('\n');
        
        const parseCSVLine = (line) => {
          const result = [];
          let current = '';
          let insideQuotes = false;
          
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            const nextChar = line[i + 1];
            
            if (char === '"') {
              if (insideQuotes && nextChar === '"') {
                current += '"';
                i++;
              } else {
                insideQuotes = !insideQuotes;
              }
            } else if (char === ',' && !insideQuotes) {
              result.push(current.trim());
              current = '';
            } else {
              current += char;
            }
          }
          result.push(current.trim());
          return result;
        };
        
        const parsedData = lines.slice(1).map(line => {
          if (!line.trim()) return null;
          
          const values = parseCSVLine(line);
          return {
            term: values[0] || '',
            definition: values[1] || '',
            tags: values[2] ? values[2].split(',').map(tag => tag.trim()).filter(tag => tag) : []
          };
        }).filter(item => item && item.term && item.term !== 'Term');
        
        setGlossaryData(parsedData);
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const allTags = useMemo(() => {
    return Array.from(new Set(glossaryData.flatMap(item => item.tags))).sort();
  }, [glossaryData]);

  const filteredGlossary = useMemo(() => {
    if (selectedTags.length === 0) {
      return glossaryData;
    }
    return glossaryData.filter(item =>
      selectedTags.every(tag => item.tags.includes(tag))
    );
  }, [selectedTags, glossaryData]);

  const toggleTag = (tag) => {
    setSelectedTags(prev =>
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const clearTags = () => {
    setSelectedTags([]);
  };

  if (loading) {
    return (
      <div className="w-full h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading glossary data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error loading glossary: {error}</p>
          <p className="text-slate-600 mb-2">Please verify:</p>
          <ul className="text-slate-600 text-sm">
            <li>✓ Google Sheet is shared publicly</li>
            <li>✓ Sheet has columns: Term, Definition, Tags</li>
            <li>✓ Tags are comma separated</li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6 overflow-hidden flex flex-col">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Electrical Control Glossary</h1>
        <p className="text-slate-600">Select tags to filter terms. No tags selected shows all entries.</p>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-slate-700">Tags</h2>
          {selectedTags.length > 0 && (
            <button
              onClick={clearTags}
              className="text-sm px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition"
            >
              Clear All
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
          {allTags.map(tag => (
            <button
              key={tag}
              onClick={() => toggleTag(tag)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition whitespace-nowrap ${
                selectedTags.includes(tag)
                  ? 'bg-blue-500 text-white shadow-md'
                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-white rounded-lg shadow-md p-6">
        <div className="mb-4 text-sm text-slate-600">
          Showing {filteredGlossary.length} of {glossaryData.length} terms
        </div>
        
        <div className="space-y-4">
          {filteredGlossary.map((item, idx) => (
            <div key={idx} className="border-l-4 border-blue-400 pl-4 py-3 hover:bg-slate-50 rounded transition">
              <h3 className="font-bold text-slate-800 mb-1">{item.term}</h3>
              <p className="text-slate-700 text-sm mb-2">{item.definition}</p>
              <div className="flex flex-wrap gap-1">
                {item.tags.map(tag => (
                  <span
                    key={tag}
                    className={`text-xs px-2 py-1 rounded-full ${
                      selectedTags.includes(tag)
                        ? 'bg-blue-100 text-blue-700 font-semibold'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GlossaryApp;
