import pdfParse from 'pdf-parse';

// Supported image MIME types
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const TEXT_TYPES = ['text/plain', 'text/csv', 'application/pdf'];

// Convert file buffer to base64
function bufferToBase64(buffer, mimeType) {
  return `data:${mimeType};base64,${buffer.toString('base64')}`;
}

// Extract text from file buffer
async function extractTextFromFile(buffer, mimeType, originalName) {
  if (mimeType === 'text/plain' || mimeType === 'text/csv') {
    return buffer.toString('utf-8');
  }
  
  if (mimeType === 'application/pdf') {
    try {
      // Extract text from PDF using pdf-parse
      const data = await pdfParse(buffer);
      const extractedText = data.text;
      
      if (!extractedText || extractedText.trim().length === 0) {
        throw new Error('PDF appears to be empty or contains only images/scanned content');
      }
      
      return extractedText;
    } catch (error) {
      // If PDF parsing fails, throw a helpful error
      throw new Error(`Failed to extract text from PDF: ${error.message}. The PDF may be scanned (image-based) or corrupted.`);
    }
  }
  
  return null;
}

// Process uploaded file
export async function processFile(file) {
  if (!file) {
    return null;
  }

  const { buffer, mimetype, originalname, size } = file;

  // Validate file size (20MB for images, 10MB for text)
  const maxImageSize = 20 * 1024 * 1024; // 20MB
  const maxTextSize = 10 * 1024 * 1024; // 10MB
  
  if (IMAGE_TYPES.includes(mimetype) && size > maxImageSize) {
    throw new Error(`Image file too large. Maximum size is ${maxImageSize / 1024 / 1024}MB`);
  }
  
  if (TEXT_TYPES.includes(mimetype) && size > maxTextSize) {
    throw new Error(`Text file too large. Maximum size is ${maxTextSize / 1024 / 1024}MB`);
  }

  // Process based on file type
  if (IMAGE_TYPES.includes(mimetype)) {
    return {
      type: 'image',
      mimeType: mimetype,
      data: bufferToBase64(buffer, mimetype),
      name: originalname,
    };
  } else if (TEXT_TYPES.includes(mimetype)) {
    const text = await extractTextFromFile(buffer, mimetype, originalname);
    return {
      type: 'text',
      mimeType: mimetype,
      data: text,
      name: originalname,
    };
  } else {
    throw new Error(`Unsupported file type: ${mimetype}. Supported types: images (JPEG, PNG, GIF, WebP) and text files (TXT, CSV, PDF)`);
  }
}

