
const MAX_FILES = 5;
const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_TOTAL_SIZE = 100 * 1024 * 1024;

const ALLOWED_EXTENSIONS = new Set([
  "pdf", "txt", "md", "csv",
  "png", "jpg", "jpeg", "webp", "gif",
  "docx", "xlsx", "pptx"
]);

const fileInput = document.getElementById("file-input");
const dropzone = document.getElementById("dropzone");
const browseButton = document.getElementById("browse-button");
const fileSection = document.getElementById("file-section");
const fileList = document.getElementById("file-list");
const fileCount = document.getElementById("file-count");
const fileTotal = document.getElementById("file-total");
const clearFilesButton = document.getElementById("clear-files");
const retentionSelect = document.getElementById("retention");
const uploadButton = document.getElementById("upload-button");
const errorMessage = document.getElementById("error-message");
const progressSection = document.getElementById("progress-section");
const progressFill = document.getElementById("progress-fill");
const progressLabel = document.getElementById("progress-label");
const progressPercent = document.getElementById("progress-percent");
const resultSection = document.getElementById("result-section");
const expiryNote = document.getElementById("expiry-note");
const uploadAnotherButton = document.getElementById("upload-another");

let selectedFiles = [];
let isProcessing = false;

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getExtension(filename) {
  return filename.split(".").pop().toLowerCase();
}

function getExpiryLabel(hours) {
  const value = Number(hours);

  if (value === 1) return "1 hour";
  if (value === 24) return "24 hours";
  if (value === 168) return "7 days";
  if (value === 336) return "14 days";
  if (value === 720) return "30 days";

  return `${value} hours`;
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function clearError() {
  errorMessage.textContent = "";
  errorMessage.hidden = true;
}

function validateFile(file) {
  const extension = getExtension(file.name);

  if (!ALLOWED_EXTENSIONS.has(extension)) {
    return `"${file.name}" has an unsupported file type.`;
  }

  if (file.size > MAX_FILE_SIZE) {
    return `"${file.name}" exceeds the 25 MB per-file limit.`;
  }

  if (file.size === 0) {
    return `"${file.name}" is empty.`;
  }

  return null;
}

function addFiles(incomingFiles) {
  if (isProcessing) return;

  clearError();

  const newFiles = Array.from(incomingFiles);

  if (!newFiles.length) return;

  const combined = [...selectedFiles];
  let error = null;

  for (const file of newFiles) {
    const validationError = validateFile(file);

    if (validationError) {
      error = validationError;
      break;
    }

    const duplicate = combined.some(
      existing => existing.name === file.name &&
        existing.size === file.size &&
        existing.lastModified === file.lastModified
    );

    if (duplicate) continue;

    if (combined.length >= MAX_FILES) {
      error = `You can select up to ${MAX_FILES} files at a time.`;
      break;
    }

    const totalSize = combined.reduce((sum, item) => sum + item.size, 0);

    if (totalSize + file.size > MAX_TOTAL_SIZE) {
      error = "The combined file size cannot exceed 100 MB.";
      break;
    }

    combined.push(file);
  }

  if (error) {
    showError(error);
  }

  selectedFiles = combined;
  renderFiles();
  fileInput.value = "";
}

function renderFiles() {
  fileList.innerHTML = "";

  const hasFiles = selectedFiles.length > 0;
  fileSection.hidden = !hasFiles;
  uploadButton.disabled = !hasFiles || isProcessing;

  if (!hasFiles) return;

  selectedFiles.forEach((file, index) => {
    const extension = getExtension(file.name);

    const item = document.createElement("div");
    item.className = "file-item";

    const icon = document.createElement("div");
    icon.className = "file-icon";
    icon.textContent = extension;

    const info = document.createElement("div");
    info.className = "file-info";

    const name = document.createElement("div");
    name.className = "file-name";
    name.textContent = file.name;
    name.title = file.name;

    const size = document.createElement("div");
    size.className = "file-size";
    size.textContent = formatSize(file.size);

    info.append(name, size);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-file";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `Remove ${file.name}`);
    removeButton.disabled = isProcessing;

    removeButton.addEventListener("click", () => {
      if (isProcessing) return;

      selectedFiles.splice(index, 1);
      clearError();
      renderFiles();
    });

    item.append(icon, info, removeButton);
    fileList.appendChild(item);
  });

  fileCount.textContent = selectedFiles.length;

  const total = selectedFiles.reduce((sum, file) => sum + file.size, 0);
  fileTotal.textContent = `${selectedFiles.length} file(s) · ${formatSize(total)} total`;
}

function resetInterface() {
  selectedFiles = [];
  isProcessing = false;

  fileInput.value = "";
  retentionSelect.disabled = false;

  progressSection.hidden = true;
  resultSection.hidden = true;
  uploadButton.hidden = false;
  uploadButton.disabled = true;

  progressFill.style.width = "0%";
  progressPercent.textContent = "0%";
  progressLabel.textContent = "Preparing preview...";

  clearError();
  renderFiles();
}

function simulateUpload(files, retentionHours) {
  /*
    FRONTEND DEMO ONLY.

    Later, replace this function with the real Cloudflare Worker + R2
    upload flow. The actual implementation will:
    1. Request an upload authorization from the Worker.
    2. Upload the files to Cloudflare R2.
    3. Confirm the uploads with the Worker.
    4. Save metadata and expiry in Supabase.

    This function deliberately makes no network requests and creates
    no public URLs.
  */

  return new Promise(resolve => {
    let progress = 0;

    progressSection.hidden = false;
    uploadButton.hidden = true;
    retentionSelect.disabled = true;

    progressLabel.textContent = "Simulating upload...";

    const interval = setInterval(() => {
      progress += Math.floor(Math.random() * 12) + 5;

      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);

        progressFill.style.width = "100%";
        progressPercent.textContent = "100%";
        progressLabel.textContent = "Preview complete";

        setTimeout(() => {
          resolve({
            success: true,
            fileCount: files.length,
            retentionHours
          });
        }, 400);

        return;
      }

      progressFill.style.width = `${progress}%`;
      progressPercent.textContent = `${progress}%`;
    }, 180);
  });
}

async function handleUpload() {
  if (isProcessing || !selectedFiles.length) return;

  clearError();

  const files = [...selectedFiles];
  const retentionHours = Number(retentionSelect.value);

  isProcessing = true;
  uploadButton.disabled = true;

  try {
    const result = await simulateUpload(files, retentionHours);

    if (!result.success) {
      throw new Error("The preview could not be completed.");
    }

    progressSection.hidden = true;
    resultSection.hidden = false;

    expiryNote.textContent =
      `Selected retention period: ${getExpiryLabel(result.retentionHours)}.`;

    renderFiles();
  } catch (error) {
    showError(error.message || "Something went wrong.");
    progressSection.hidden = true;
    uploadButton.hidden = false;
    uploadButton.disabled = false;
    isProcessing = false;
    retentionSelect.disabled = false;
  }
}

browseButton.addEventListener("click", event => {
  event.stopPropagation();
  if (!isProcessing) fileInput.click();
});

dropzone.addEventListener("click", event => {
  if (event.target.closest("button")) return;
  if (!isProcessing) fileInput.click();
});

dropzone.addEventListener("keydown", event => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    if (!isProcessing) fileInput.click();
  }
});

fileInput.addEventListener("change", event => {
  addFiles(event.target.files);
});

dropzone.addEventListener("dragover", event => {
  event.preventDefault();
  if (!isProcessing) dropzone.classList.add("dragging");
});

dropzone.addEventListener("dragleave", event => {
  event.preventDefault();
  dropzone.classList.remove("dragging");
});

dropzone.addEventListener("drop", event => {
  event.preventDefault();
  dropzone.classList.remove("dragging");

  if (!isProcessing) {
    addFiles(event.dataTransfer.files);
  }
});

clearFilesButton.addEventListener("click", () => {
  if (isProcessing) return;

  selectedFiles = [];
  clearError();
  renderFiles();
});

uploadButton.addEventListener("click", handleUpload);

uploadAnotherButton.addEventListener("click", resetInterface);

renderFiles();
