import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import './HomeScreen.css';

function HomeScreen() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isEditing, setIsEditing] = useState(false);
  const [editedTamVerse, setEditedTamVerse] = useState('');
  const [editedEngVerse, setEditedEngVerse] = useState('');
  const [editedTamRef, setEditedTamRef] = useState('');
  const [editedEngRef, setEditedEngRef] = useState('');

  // Convert raw MM-DD, excel date, or yyyy-mm-dd to MM-DD
  function formatMonthDay(value) {
    if (!value) return null;
    value = value.toString().trim();

    // Already MM-DD
    if (/^\d{2}-\d{2}$/.test(value)) return value;

    // yyyy-mm-dd → mm-dd
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.slice(5);

    return null;
  }

  // Helper: make text bold once (avoid double **)
  const boldify = (ref) => {
    if (!ref) return "";
    const trimmed = ref.trim();
    if (trimmed.startsWith("*") && trimmed.endsWith("*")) return trimmed;
    return `*${trimmed}*`;
  };

  useEffect(() => {
    fetch('/HolyVerses-Updated.xlsx')
      .then(res => res.arrayBuffer())
      .then(data => {
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];

        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

        const structured = rows.slice(1).map(r => ({
          date: r[0],          // Column A  (Date)
          engRef: r[1],        // Column B  (English Chapter)
          engVerse: r[2],      // Column C  (English Verse)
          tamRef: r[3],        // Column D  (Tamil Chapter)
          tamVerse: r[4]       // Column E  (Tamil Verse)
        }));

        setItems(structured);
        setLoading(false);
      })
      .catch(err => {
        setError("Failed to load verses: " + err.message);
        setLoading(false);
      });
  }, []);

  const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
  const dd = String(selectedDate.getDate()).padStart(2, '0');
  const selectedMMDD = `${mm}-${dd}`;

  let currentVerse = items.find(v => formatMonthDay(v.date) === selectedMMDD);

  if (!currentVerse && selectedMMDD === "02-29") {
    currentVerse = items.find(v => formatMonthDay(v.date) === "02-28");
  }

  const handlePrevious = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    setSelectedDate(d);
  };

  const handleNext = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    setSelectedDate(d);
  };

  // Copy Tamil + English verse (always fetches verse for current selected date)
const copyToClipboardTamil = () => {
  // Get current MM-DD from selected date
  const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
  const dd = String(selectedDate.getDate()).padStart(2, '0');
  const selectedMMDD = `${mm}-${dd}`;

  // Find the matching verse
  let verse = items.find(v => formatMonthDay(v.date) === selectedMMDD);

  // Handle leap year fallback
  if (!verse && selectedMMDD === "02-29") {
    verse = items.find(v => formatMonthDay(v.date) === "02-28");
  }

  if (!verse) {
    alert("No verse found for this date!");
    return;
  }

  const text = `🕊 இன்றைய வேத வசனம் 🕊
  
${boldify(verse.tamRef)}
${verse.tamVerse}

${boldify(verse.engRef)}
${verse.engVerse}

Good Morning 😇 Have a blessed day ahead!

Let's pray for World Peace! 🌏

Stay blessed ever! May LORD bless you abundantly! ✨`;

  navigator.clipboard.writeText(text);
  alert(`Verse copied for ${selectedMMDD}!`);
};

// Copy English-only verse (always fetches verse for current selected date)
const copyToClipboardEnglish = () => {
  const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
  const dd = String(selectedDate.getDate()).padStart(2, '0');
  const selectedMMDD = `${mm}-${dd}`;

  let verse = items.find(v => formatMonthDay(v.date) === selectedMMDD);
  if (!verse && selectedMMDD === "02-29") {
    verse = items.find(v => formatMonthDay(v.date) === "02-28");
  }

  if (!verse) {
    alert("No verse found for this date!");
    return;
  }

  const text = `🕊 Bible Verse for the Day 🕊

${boldify(verse.engRef)}
${verse.engVerse}

Good Morning 😇 Have a blessed day ahead!

Let's pray for World Peace! 🌏

Stay blessed ever! May LORD bless you abundantly! ✨`;

  navigator.clipboard.writeText(text);
  alert(`English verse copied for ${selectedMMDD}!`);
};

  const handleEdit = () => {
    if (currentVerse) {
      setEditedTamVerse(currentVerse.tamVerse);
      setEditedEngVerse(currentVerse.engVerse);
      setEditedTamRef(currentVerse.tamRef);
      setEditedEngRef(currentVerse.engRef);
      setIsEditing(true);
    }
  };

  const handleSave = () => {
    const updatedItems = items.map(item => {
      if (item === currentVerse) {
        return {
          ...item,
          tamVerse: editedTamVerse,
          engVerse: editedEngVerse,
          tamRef: editedTamRef,
          engRef: editedEngRef
        };
      }
      return item;
    });
    setItems(updatedItems);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const downloadUpdatedExcel = () => {
    const ws = XLSX.utils.json_to_sheet([
      { A: 'Date', B: 'English Chapter', C: 'English Verse', D: 'Tamil Chapter', E: 'Tamil Verse' },
      ...items.map(item => ({
        A: item.date,
        B: item.engRef,
        C: item.engVerse,
        D: item.tamRef,
        E: item.tamVerse
      }))
    ], { header: ['A', 'B', 'C', 'D', 'E'] });

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Verses');
    XLSX.writeFile(wb, 'HolyVerses-Updated.xlsx');
  };

  if (loading) return <div>Loading verses...</div>;
  if (error) return <div>{error}</div>;

  return (
    <div className="home-screen-content">
      <div style={{ display: "flex", justifyContent: "center", margin: "1em 0" }}>
        <button onClick={handlePrevious}>Previous</button>
        <DatePicker selected={selectedDate} onChange={setSelectedDate} showYearDropdown />
        <button onClick={handleNext}>Next</button>
      </div>

      {currentVerse ? (
        <div
          className="verse-box"
          style={{
            background: "#faf4f6",
            borderRadius: "1em",
            padding: "2em",
            maxWidth: 600,
            margin: "auto",
            textAlign: "center"
          }}
        >
          {/* Edit Icon */}
          {!isEditing && (
            <div style={{ textAlign: "right", marginBottom: "1em" }}>
              <button
                onClick={handleEdit}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "1.5em"
                }}
                title="Edit Verse"
              >
                ✏️
              </button>
            </div>
          )}

          {/* Tamil Section */}
          <div style={{ marginTop: "0.6em", fontSize: "1em", color: "#7e6a37", fontWeight: 500 }}>
            {isEditing ? (
              <input
                type="text"
                value={editedTamRef}
                onChange={(e) => setEditedTamRef(e.target.value)}
                style={{ width: "100%", fontSize: "1em", padding: "0.5em" }}
                placeholder="Tamil Reference"
              />
            ) : (
              currentVerse.tamRef
            )}
          </div>
          <div style={{ fontSize: "1.25em", color: "#40007d", fontWeight: 600, marginBottom: "0.5em" }}>
            {isEditing ? (
              <textarea
                value={editedTamVerse}
                onChange={(e) => setEditedTamVerse(e.target.value)}
                style={{ width: "100%", minHeight: "100px", fontSize: "1.25em" }}
                placeholder="Tamil Verse"
              />
            ) : (
              currentVerse.tamVerse
            )}
          </div>

          {/* English Section */}
          <div style={{ marginTop: "0.6em", fontSize: "1em", color: "#7e6a37", fontWeight: 500 }}>
            {isEditing ? (
              <input
                type="text"
                value={editedEngRef}
                onChange={(e) => setEditedEngRef(e.target.value)}
                style={{ width: "100%", fontSize: "1em", padding: "0.5em" }}
                placeholder="English Reference"
              />
            ) : (
              currentVerse.engRef
            )}
          </div>
          <div style={{ fontSize: "1.1em", color: "#007a5a", marginTop: "0.3em" }}>
            {isEditing ? (
              <textarea
                value={editedEngVerse}
                onChange={(e) => setEditedEngVerse(e.target.value)}
                style={{ width: "100%", minHeight: "100px", fontSize: "1.1em" }}
                placeholder="English Verse"
              />
            ) : (
              currentVerse.engVerse
            )}
          </div>

          {/* Buttons */}
          {isEditing ? (
            <div style={{ display: "flex", justifyContent: "center", gap: "1em", marginTop: "1.5em" }}>
              <button
                onClick={handleSave}
                style={{
                  backgroundColor: "#28a745",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  padding: "0.5em 1.2em",
                  cursor: "pointer",
                  fontWeight: 500
                }}
              >
                Save
              </button>
              <button
                onClick={handleCancel}
                style={{
                  backgroundColor: "#dc3545",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  padding: "0.5em 1.2em",
                  cursor: "pointer",
                  fontWeight: 500
                }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", justifyContent: "center", gap: "1em", marginTop: "1.5em" }}>
              <button
                onClick={copyToClipboardTamil}
                style={{
                  backgroundColor: "#7c3aed",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  padding: "0.5em 1.2em",
                  cursor: "pointer",
                  fontWeight: 500
                }}
              >
                Copy Tamil + English
              </button>

              <button
                onClick={copyToClipboardEnglish}
                style={{
                  backgroundColor: "#059669",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  padding: "0.5em 1.2em",
                  cursor: "pointer",
                  fontWeight: 500
                }}
              >
                Copy English Only
              </button>

              <button
                onClick={downloadUpdatedExcel}
                style={{
                  backgroundColor: "#007bff",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  padding: "0.5em 1.2em",
                  cursor: "pointer",
                  fontWeight: 500
                }}
              >
                Download Updated Excel
              </button>
            </div>
          )}
        </div>
      ) : (
        <div>No verse found for this date.</div>
      )}
    </div>
  );
}

export default HomeScreen;