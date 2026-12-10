// Opens a jsPDF document in a new tab using the browser's built-in PDF viewer,
// which already has Print and Download controls - this gives users a single
// "print modal" experience without building a custom print UI.
export const openPdfForPrint = (doc, filename) => {
  const blobUrl = doc.output("bloburl");
  const win = window.open(blobUrl, "_blank");
  if (!win) {
    // Popup blocked - fall back to a plain download so the user still gets the file.
    doc.save(filename);
  }
};
