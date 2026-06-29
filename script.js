// DOM Elements
const searchInput = document.getElementById("search-input");
const searchResultsBox = document.getElementById("search-results");
const btnNewFolder = document.getElementById("btn-new-folder");
const btnNewNote = document.getElementById("btn-new-note");

const pinnedList = document.getElementById("pinned-list");
const foldersList = document.getElementById("folders-list");
const notesList = document.getElementById("notes-list");

const noteTitleInput = document.getElementById("note-title");
const noteContentDiv = document.getElementById("note-content");
const folderSelect = document.getElementById("folder-select");

const boldBtn = document.getElementById("bold-btn");
const italicBtn = document.getElementById("italic-btn");
const underlineBtn = document.getElementById("underline-btn");
const ulBtn = document.getElementById("ul-btn");
const olBtn = document.getElementById("ol-btn");
const colorPicker = document.getElementById("color-picker");

// Elements for Markdown Preview
const parseMdBtn = document.getElementById("parse-md-btn");
const previewSection = document.getElementById("preview-section");
const markdownPreview = document.getElementById("markdown-preview");

const pinNoteBtn = document.getElementById("pin-note-btn");
const deleteNoteBtn = document.getElementById("delete-note-btn");

const sortSelect = document.getElementById("sort-select");
const toggleThemeBtn = document.getElementById("toggle-theme-btn");
const exportJsonBtn = document.getElementById("export-json-btn");
const importJsonBtn = document.getElementById("import-json-btn");
const jsonFileInput = document.getElementById("json-file-input");

const emptyStateDiv = document.getElementById("empty-state");
const editorContentDiv = document.getElementById("editor-content");

// App State
let notes = [];
let folders = [];
let selectedNoteId = null;
let searchQuery = "";
let sortMode = "updated-desc";
let theme = "light";
let openedFolders = {};
let lastActiveFolderId = null;

// Helper Functions
const generateId = () => Date.now() + Math.floor(Math.random() * 1000);

const getSelectedNote = () => notes.find((note) => note.id === selectedNoteId);

const saveToLocalStorage = () => {
  const data = { notes, folders, selectedNoteId, sortMode, theme, openedFolders };
  localStorage.setItem("notionCloneFinalData", JSON.stringify(data));
};

const loadFromLocalStorage = () => {
  const saved = localStorage.getItem("notionCloneFinalData");
  if (saved) {
    const parsed = JSON.parse(saved);
    notes = parsed.notes || [];
    folders = parsed.folders || [];
    selectedNoteId = parsed.selectedNoteId || null;
    sortMode = parsed.sortMode || "updated-desc";
    theme = parsed.theme || "light";
    openedFolders = parsed.openedFolders || {};
  }
  sortSelect.value = sortMode;
  applyTheme();
};

const stripHtml = (html) => {
  const temp = document.createElement("div");
  temp.innerHTML = html;
  return temp.textContent || temp.innerText || "";
};

const matchesSearch = (note) => {
  if (!searchQuery) return true;
  const plainContent = stripHtml(note.content || "");
  const query = searchQuery.toLowerCase();
  return (
    note.title.toLowerCase().includes(query) ||
    plainContent.toLowerCase().includes(query)
  );
};

const sortNotesArray = (arr) => {
  const copied = [...arr];
  if (sortMode === "title-asc") copied.sort((a, b) => a.title.localeCompare(b.title, "fa"));
  else if (sortMode === "title-desc") copied.sort((a, b) => b.title.localeCompare(a.title, "fa"));
  else if (sortMode === "created-desc") copied.sort((a, b) => b.createdAt - a.createdAt);
  else copied.sort((a, b) => b.updatedAt - a.updatedAt);
  return copied;
};

const getAllNotes = () => sortNotesArray(notes.filter(matchesSearch));
const getFolderNotes = (folderId) => sortNotesArray(notes.filter((n) => n.folderId === folderId && matchesSearch(n)));

const applyTheme = () => {
  document.body.classList.toggle("dark", theme === "dark");
  toggleThemeBtn.textContent = theme === "dark" ? "☀️ حالت روشن" : "🌙 حالت تاریک";
};

const updateTimestamps = (note) => { note.updatedAt = Date.now(); };

// Rendering Functions
const renderFolderSelect = () => {
  folderSelect.innerHTML = `<option value="">بدون پوشه</option>`;
  folders.forEach((folder) => {
    const option = document.createElement("option");
    option.value = folder.id;
    option.textContent = folder.name;
    folderSelect.appendChild(option);
  });
  const note = getSelectedNote();
  if (note) folderSelect.value = note.folderId ?? "";
};

const renderPinnedNotes = () => {
  pinnedList.innerHTML = "";
  const pinned = sortNotesArray(notes.filter((note) => note.isPinned && matchesSearch(note)));
  if (!pinned.length) {
    pinnedList.innerHTML = "<li>موردی وجود ندارد</li>";
    return;
  }
  pinned.forEach((note) => {
    const li = document.createElement("li");
    li.className = "pinned-note-item" + (note.id === selectedNoteId ? " active-note" : "");
    li.textContent = `📌 ${note.title || "بدون عنوان"}`;
    li.onclick = () => {
      selectedNoteId = note.id;
      lastActiveFolderId = note.folderId;
      saveAndRender();
    };
    pinnedList.appendChild(li);
  });
};

const renderFolders = () => {
  foldersList.innerHTML = "";
  if (!folders.length) {
    foldersList.innerHTML = "<li>پوشه‌ای وجود ندارد</li>";
    return;
  }
  folders.forEach((folder) => {
    const folderBox = document.createElement("li");
    folderBox.className = "folder-box";

    const header = document.createElement("div");
    header.className = "folder-header";
    
    const title = document.createElement("div");
    title.className = "folder-title";
    title.textContent = `${openedFolders[folder.id] ? "▾" : "▸"} ${folder.name}`;
    title.onclick = () => {
      openedFolders[folder.id] = !openedFolders[folder.id];
      lastActiveFolderId = folder.id;
      saveAndRender();
    };

    const actions = document.createElement("div");
    actions.className = "folder-actions";
    
    const renameBtn = document.createElement("button");
    renameBtn.textContent = "تغییر نام";
    renameBtn.onclick = (e) => {
      e.stopPropagation();
      const newName = prompt("نام جدید پوشه:", folder.name);
      if (newName && newName.trim()) {
        folder.name = newName.trim();
        saveAndRender();
      }
    };

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "حذف";
    deleteBtn.className = "danger-btn";
    deleteBtn.onclick = (e) => {
      e.stopPropagation();
      if (!confirm("این پوشه حذف شود؟")) return;
      notes.forEach((note) => { if (note.folderId === folder.id) note.folderId = null; });
      folders = folders.filter((f) => f.id !== folder.id);
      delete openedFolders[folder.id];
      if (lastActiveFolderId === folder.id) lastActiveFolderId = null;
      saveAndRender();
    };

    actions.append(renameBtn, deleteBtn);
    header.append(title, actions);

    const notesWrapper = document.createElement("div");
    notesWrapper.className = "folder-notes";
    if (!openedFolders[folder.id]) notesWrapper.classList.add("hidden");

    const folderNotes = getFolderNotes(folder.id);
    if (!folderNotes.length) {
      const emptyDiv = document.createElement("div");
      emptyDiv.className = "folder-note-item";
      emptyDiv.textContent = "یادداشتی نیست";
      emptyDiv.style.cursor = "default";
      notesWrapper.appendChild(emptyDiv);
    } else {
      folderNotes.forEach((note) => {
        const noteItem = document.createElement("div");
        noteItem.className = "folder-note-item" + (note.id === selectedNoteId ? " active-note" : "");
        noteItem.textContent = `${note.isPinned ? "📌 " : ""}${note.title || "بدون عنوان"}`;
        noteItem.onclick = () => {
          selectedNoteId = note.id;
          lastActiveFolderId = folder.id;
          saveAndRender();
        };
        notesWrapper.appendChild(noteItem);
      });
    }

    folderBox.append(header, notesWrapper);
    foldersList.appendChild(folderBox);
  });
};

const renderAllNotesSection = () => {
  notesList.innerHTML = "";
  const allNotes = getAllNotes();
  if (!allNotes.length) {
    notesList.innerHTML = "<li>یادداشتی وجود ندارد</li>";
    return;
  }
  allNotes.forEach((note) => {
    const li = document.createElement("li");
    li.className = "simple-note-item" + (note.id === selectedNoteId ? " active-note" : "");
    li.textContent = `${note.isPinned ? "📌 " : ""}${note.title || "بدون عنوان"}`;
    li.onclick = () => {
      selectedNoteId = note.id;
      lastActiveFolderId = note.folderId;
      saveAndRender();
    };
    notesList.appendChild(li);
  });
};

const renderSearchResults = () => {
  if (!searchQuery) {
    searchResultsBox.classList.add("hidden");
    return;
  }
  const results = getAllNotes();
  searchResultsBox.innerHTML = "";
  
  if (!results.length) {
    searchResultsBox.innerHTML = "<div class='search-item' style='color: var(--muted); cursor: default;'>نتیجه‌ای یافت نشد</div>";
  } else {
    results.forEach((note) => {
      const div = document.createElement("div");
      div.className = "search-item";
      div.textContent = `📝 ${note.title || "بدون عنوان"}`;
      div.onclick = () => {
        selectedNoteId = note.id;
        lastActiveFolderId = note.folderId;
        searchInput.value = "";
        searchQuery = "";
        searchResultsBox.classList.add("hidden");
        saveAndRender();
      };
      searchResultsBox.appendChild(div);
    });
  }
  searchResultsBox.classList.remove("hidden");
};

const renderEditor = () => {
  const selectedNote = getSelectedNote();
  if (!selectedNote) {
    editorContentDiv.classList.add("hidden");
    emptyStateDiv.classList.remove("hidden");
    return;
  }
  editorContentDiv.classList.remove("hidden");
  emptyStateDiv.classList.add("hidden");
  previewSection.classList.add("hidden"); 

  noteTitleInput.value = selectedNote.title || "";
  noteContentDiv.innerHTML = selectedNote.content || "";
  folderSelect.value = selectedNote.folderId ?? "";
  pinNoteBtn.textContent = selectedNote.isPinned ? "📌 برداشتن پین" : "📌 پین کردن";
};

const renderAll = () => {
  renderFolderSelect();
  renderPinnedNotes();
  renderFolders();
  renderAllNotesSection();
  renderSearchResults();
  renderEditor();
};

const saveAndRender = () => {
  saveToLocalStorage();
  renderAll();
};

// Event Listeners 
btnNewFolder.onclick = () => {
  const name = prompt("نام پوشه جدید:");
  if (name && name.trim()) {
    const newFolder = { id: generateId(), name: name.trim(), createdAt: Date.now() };
    folders.push(newFolder);
    openedFolders[newFolder.id] = true;
    lastActiveFolderId = newFolder.id;
    saveAndRender();
  }
};

btnNewNote.onclick = () => {
  const newNote = {
    id: generateId(),
    title: "یادداشت جدید",
    content: "",
    folderId: lastActiveFolderId,
    isPinned: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  notes.unshift(newNote);
  selectedNoteId = newNote.id;
  saveAndRender();
  setTimeout(() => noteTitleInput.focus(), 50);
};

deleteNoteBtn.onclick = () => {
  if (!getSelectedNote() || !confirm("مطمئن هستید؟")) return;
  notes = notes.filter((note) => note.id !== selectedNoteId);
  selectedNoteId = notes.length ? notes[0].id : null;
  saveAndRender();
};

pinNoteBtn.onclick = () => {
  const note = getSelectedNote();
  if (!note) return;
  note.isPinned = !note.isPinned;
  updateTimestamps(note);
  saveAndRender();
};

noteTitleInput.addEventListener("input", () => {
  const note = getSelectedNote();
  if (note) {
    note.title = noteTitleInput.value;
    updateTimestamps(note);
    saveToLocalStorage();
    renderPinnedNotes();
    renderFolders();
    renderAllNotesSection();
    renderSearchResults();
  }
});

// Auto-save content
noteContentDiv.addEventListener("input", () => {
  const note = getSelectedNote();
  if (note) {
    note.content = noteContentDiv.innerHTML;
    updateTimestamps(note);
    saveToLocalStorage();
  }
});

folderSelect.onchange = () => {
  const note = getSelectedNote();
  if (note) {
    note.folderId = folderSelect.value ? Number(folderSelect.value) : null;
    updateTimestamps(note);
    saveAndRender();
  }
};

searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value.trim();
  renderAll(); 
});

// Close search box on outside click
document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-wrapper")) {
    searchResultsBox.classList.add("hidden");
  }
});

sortSelect.onchange = () => {
  sortMode = sortSelect.value;
  saveAndRender();
};

// Toolbar & Markdown Parser
const execAndSave = (command, value = null) => {
  noteContentDiv.focus();
  document.execCommand(command, false, value);
  const note = getSelectedNote();
  if (note) {
    note.content = noteContentDiv.innerHTML;
    updateTimestamps(note);
    saveToLocalStorage();
  }
};

boldBtn.onmousedown = (e) => { e.preventDefault(); execAndSave("bold"); };
italicBtn.onmousedown = (e) => { e.preventDefault(); execAndSave("italic"); };
underlineBtn.onmousedown = (e) => { e.preventDefault(); execAndSave("underline"); };
ulBtn.onmousedown = (e) => { e.preventDefault(); execAndSave("insertUnorderedList"); };
olBtn.onmousedown = (e) => { e.preventDefault(); execAndSave("insertOrderedList"); };
colorPicker.onchange = (e) => {
  if (e.target.value) execAndSave("foreColor", e.target.value);
  colorPicker.value = "";
};

parseMdBtn.onclick = () => {
  const note = getSelectedNote();
  if (!note) return;

  let rawText = noteContentDiv.innerText || noteContentDiv.textContent;

  let html = rawText
  .replace(/(?:’”|'”|'\")([\s\S]*?)(?:“‘|“'|\"')/g, '<pre><code>$1</code></pre>')
  .replace(/(?:’|')([^’'\n]+)(?:‘|')/g, '<code>$1</code>')
  
// Headers
.replace(/^#### (.*$)/gm, '<h4>$1</h4>')
.replace(/^### (.*$)/gm, '<h3>$1</h3>')
.replace(/^## (.*$)/gm, '<h2>$1</h2>')
.replace(/^# (.*$)/gm, '<h1>$1</h1>')
// Bold and Italic
.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
.replace(/__(.*?)__/g, '<b>$1</b>')
.replace(/\*(.*?)\*/g, '<i>$1</i>')
.replace(/_(.*?)_/g, '<i>$1</i>')
// Links
.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank">$1</a>')
// Lists (Unordered & Ordered)
.replace(/^\* (.*$)/gm, '<ul><li>$1</li></ul>')
.replace(/^\d+\. (.*$)/gm, '<ol><li>$1</li></ol>')
// Clean up consecutive lists
.replace(/<\/ul>\n<ul>/g, '\n')
.replace(/<\/ol>\n<ol>/g, '\n');

  markdownPreview.innerHTML = html;
  
  previewSection.classList.remove("hidden");
  previewSection.scrollIntoView({ behavior: 'smooth', block: 'end' });
};


// Theme & JSON Features
toggleThemeBtn.onclick = () => {
  theme = theme === "light" ? "dark" : "light";
  applyTheme();
  saveToLocalStorage();
};

exportJsonBtn.onclick = () => {
  const data = { notes, folders, selectedNoteId, sortMode, theme, openedFolders, exportedAt: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "notion-farsi-data.json";
  a.click();
  URL.revokeObjectURL(url);
};

importJsonBtn.onclick = () => jsonFileInput.click();

jsonFileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const parsed = JSON.parse(event.target.result);
      if (!parsed.notes || !parsed.folders) return alert("فایل JSON معتبر نیست.");
      notes = parsed.notes || [];
      folders = parsed.folders || [];
      selectedNoteId = parsed.selectedNoteId || null;
      sortMode = parsed.sortMode || "updated-desc";
      theme = parsed.theme || "light";
      openedFolders = parsed.openedFolders || {};
      sortSelect.value = sortMode;
      applyTheme();
      saveAndRender();
      alert("داده‌ها با موفقیت وارد شدند.");
    } catch (err) {
      alert("خطا در خواندن فایل JSON");
    }
  };
  reader.readAsText(file, "utf-8");
  jsonFileInput.value = "";
});

// Boot up
loadFromLocalStorage();
renderAll();
