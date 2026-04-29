const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const fetch = (...args) =>
  import('node-fetch').then(({ default: fetch }) => fetch(...args));

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzxMnUTeIMAnKFhcIf0k3Oej0V6FihSVl23s_ksjG67esaonAgXVYwkVmqMOAcmZtst/exec";

const students = [];

/* Validation */
function validateStudent(data) {
  const errors = [];

  if (!data.name || data.name.trim().length < 2)
    errors.push("Invalid name");

  if (!data.studentId || !/^[A-Za-z0-9\-]+$/.test(data.studentId))
    errors.push("Invalid student ID");

  if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))
    errors.push("Invalid email");

  if (!data.phone || !/^[\d\s\+\-\(\)]{7,20}$/.test(data.phone))
    errors.push("Invalid phone");

  if (!data.dob) errors.push("DOB required");

  if (!data.address || data.address.length < 10)
    errors.push("Invalid address");

  return errors;
}

/* ✅ CORRECT ROUTE */
app.post('/api/register', async (req, res) => {
  const data = req.body;

  const errors = validateStudent(data);
  if (errors.length > 0) {
    return res.status(400).json({ success: false, errors });
  }

  // ✅ duplicate check INSIDE route
  const duplicate = students.find(
    s => s.studentId.toLowerCase() === data.studentId.toLowerCase()
  );

  if (duplicate) {
    return res.status(409).json({
      success: false,
      message: "Student already exists"
    });
  }

  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!result.success) throw new Error("Sheet error");

    students.push(data);

    return res.json({
      success: true,
      message: "Saved to Google Sheets ✅"
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: "Error saving data"
    });
  }
});

/* GET */
app.get('/api/students', (req, res) => {
  res.json(students);
});

/* START SERVER */
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});