
"use strict";

// =====================================
// NOTEPAD XL15 - MAIN JAVASCRIPT
// =====================================

const $ = (id) => document.getElementById(id);

const PASSWORD = "Ntp xl15";
const STORAGE_KEY = "notepadXL15_notes";

const EMAIL_SERVICE_URL =
"https://script.google.com/macros/s/AKfycbxu3m9VBDfffrMTeMxJBFGHwckLMcPCcWoRtzur9RLYW32xWoX0Tbx8q_XSraZr08Cg/exec";

let notes = [];
let editingId = null;
let isLoggedIn = false;

// =====================================
// LOAD SAVED NOTES
// =====================================

try {
  notes = JSON.parse(
    localStorage.getItem(STORAGE_KEY) || "[]"
  );

  if (!Array.isArray(notes)) notes = [];

} catch (error) {
  notes = [];
}

// =====================================
// EMAIL NOTIFICATION
// =====================================

async function sendEmailNotification(data) {
  try {
    await fetch(EMAIL_SERVICE_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(data)
    });

    return true;

  } catch (error) {
    console.error("Email request failed:", error);
    return false;
  }
}

// =====================================
// LOADING SCREEN
// =====================================

window.addEventListener("load", () => {
  setTimeout(() => {
    $("loader").classList.add("hidden");
    $("loginScreen").classList.remove("hidden");
  }, 1400);
});

// =====================================
// LOGIN SYSTEM
// =====================================

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const enteredPassword = $("password").value;

  if (enteredPassword === PASSWORD) {

    $("loginError").textContent = "";
    isLoggedIn = true;

    $("loginScreen").classList.add("hidden");
    $("appScreen").classList.remove("hidden");

    renderNotes();

    $("saveStatus").textContent = "Welcome to Notepad XL15";

    await sendEmailNotification({
      action: "login",
      time: new Date().toISOString()
    });

  } else {

    $("loginError").textContent =
      "Incorrect password. Try again.";

    $("password").value = "";
  }
});

// =====================================
// LOGOUT SYSTEM
// =====================================

$("logoutBtn").addEventListener("click", () => {

  isLoggedIn = false;

  $("appScreen").classList.add("hidden");
  $("loginScreen").classList.remove("hidden");

  $("password").value = "";
  $("noteTitle").value = "";
  $("noteContent").value = "";

  editingId = null;

  $("saveStatus").textContent = "Ready";
});

// =====================================
// SAVE NOTES
// =====================================

$("saveBtn").addEventListener("click", async () => {

  if (!isLoggedIn) return;

  const title = $("noteTitle").value.trim();
  const content = $("noteContent").value.trim();

  if (!title && !content) {
    $("saveStatus").textContent = "Write something first";
    return;
  }

  const now = new Date().toISOString();
  let savedNote = null;

  if (editingId !== null) {

    savedNote = notes.find(
      item => item.id === editingId
    );

    if (savedNote) {

      savedNote.title = title || "Untitled Note";
      savedNote.content = content;
      savedNote.updatedAt = now;

    } else {
      editingId = null;
    }
  }

  if (editingId === null) {

    savedNote = {
      id: Date.now().toString(),
      title: title || "Untitled Note",
      content: content,
      createdAt: now,
      updatedAt: now
    };

    notes.unshift(savedNote);
  }

  try {

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(notes)
    );

    // Complete note details for email
    const emailData = {
      action: "save",
      title: savedNote.title,
      content: savedNote.content,
      time: savedNote.updatedAt
    };

    editingId = null;

    $("noteTitle").value = "";
    $("noteContent").value = "";

    $("saveStatus").textContent =
      "Saved locally ✓ Sending email...";

    renderNotes();

    const emailSent = await sendEmailNotification(emailData);

    $("saveStatus").textContent = emailSent
      ? "Saved locally ✓ Email request sent"
      : "Saved locally ✓ Email request failed";

  } catch (error) {

    $("saveStatus").textContent = "Unable to save note";
    console.error(error);
  }
});

// =====================================
// DISPLAY NOTES
// =====================================

function renderNotes() {

  const container = $("notesList");
  container.innerHTML = "";

  if (notes.length === 0) {
    container.innerHTML =
      '<p style="color:#888;font-size:13px;">No notes saved yet.</p>';
    return;
  }

  notes.forEach(note => {

    const item = document.createElement("div");
    item.className = "note-item";

    const title = document.createElement("h4");
    title.textContent = note.title;

    const content = document.createElement("p");
    content.textContent = note.content;

    const date = document.createElement("small");
    date.style.color = "#999";
    date.textContent =
      new Date(note.updatedAt).toLocaleString();

    const editButton = document.createElement("button");
    editButton.textContent = "Edit";

    editButton.addEventListener("click", () => {
      editNote(note.id);
    });

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";
    deleteButton.className = "delete-btn";

    deleteButton.addEventListener("click", () => {
      deleteNote(note.id);
    });

    item.append(
      title,
      content,
      date,
      document.createElement("br")
    );

    item.append(editButton, deleteButton);
    container.appendChild(item);
  });
}

// =====================================
// EDIT NOTE
// =====================================

function editNote(id) {

  if (!isLoggedIn) return;

  const note = notes.find(
    item => item.id === id
  );

  if (!note) return;

  editingId = id;

  $("noteTitle").value = note.title;
  $("noteContent").value = note.content;

  $("saveStatus").textContent = "Editing note";

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// =====================================
// DELETE NOTE
// =====================================

function deleteNote(id) {

  if (!isLoggedIn) return;

  if (!confirm("Are you sure you want to delete this note?")) {
    return;
  }

  notes = notes.filter(
    item => item.id !== id
  );

  try {

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(notes)
    );

    if (editingId === id) {
      editingId = null;
      $("noteTitle").value = "";
      $("noteContent").value = "";
    }

    renderNotes();

    $("saveStatus").textContent = "Note deleted";

  } catch (error) {

    $("saveStatus").textContent = "Unable to delete note";
    console.error(error);
  }
}
