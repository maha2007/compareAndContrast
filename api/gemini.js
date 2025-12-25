import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const geminiApiKey = process.env.GEMINI_API_KEY;

if (!geminiApiKey) {
  throw new Error('GEMINI_API_KEY is not set in the .env file');
}

// Initialize Gemini client
// Using gemini-2.5-flash as primary model
const genAI = new GoogleGenerativeAI(geminiApiKey);
const modelNames = ['gemini-2.5-flash', 'gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-2.0-flash', 'gemini-pro', 'gemini-1.0-pro'];
let currentModelIndex = 0; // Start with gemini-2.5-flash
let geminiModel = genAI.getGenerativeModel({ model: modelNames[currentModelIndex] });

// Function to try the next Gemini model
function tryNextGeminiModel() {
  if (currentModelIndex < modelNames.length - 1) {
    currentModelIndex++;
    const nextModelName = modelNames[currentModelIndex];
    return genAI.getGenerativeModel({ model: nextModelName });
  }
  return null;
}

// Function to call Gemini API
export async function callGemini(prompt, fileData = null) {
  try {
    let content;
    
    if (fileData) {
      if (fileData.type === 'image') {
        // For images, create content array with text and image
        content = [
          { text: prompt },
          {
            inlineData: {
              mimeType: fileData.mimeType,
              data: fileData.data.split(',')[1], // Remove data:image/...;base64, prefix
            },
          },
        ];
      } else if (fileData.type === 'text') {
        // For text files, explicitly tell the model to analyze the file content
        content = `${prompt}\n\nPlease analyze the following file content:\n\n--- File: ${fileData.name} ---\n${fileData.data}\n--- End of File ---`;
      } else {
        content = prompt;
      }
    } else {
      content = prompt;
    }

    const result = await geminiModel.generateContent(content);
    const response = await result.response;
    return response.text();
  } catch (error) {
    // If it's a 404 model not found error, try the next model
    if (error.message.includes('404') || error.message.includes('not found')) {
      const nextModel = tryNextGeminiModel();
      if (nextModel) {
        geminiModel = nextModel;
        // Retry with the same content
        let retryContent;
        if (fileData && fileData.type === 'image') {
          retryContent = [
            { text: prompt },
            {
              inlineData: {
                mimeType: fileData.mimeType,
                data: fileData.data.split(',')[1],
              },
            },
          ];
        } else if (fileData && fileData.type === 'text') {
          retryContent = `${prompt}\n\nPlease analyze the following file content:\n\n--- File: ${fileData.name} ---\n${fileData.data}\n--- End of File ---`;
        } else {
          retryContent = prompt;
        }
        
        const result = await geminiModel.generateContent(retryContent);
        const response = await result.response;
        return response.text();
      }
    }
    throw error;
  }
}

