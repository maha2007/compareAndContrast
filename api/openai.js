import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const openaiApiKey = process.env.OPENAI_API_KEY;

if (!openaiApiKey) {
  throw new Error('OPENAI_API_KEY is not set in the .env file');
}

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: openaiApiKey,
});

// Function to call OpenAI API
export async function callOpenAI(prompt, fileData = null) {
  let content;
  
  if (fileData) {
    if (fileData.type === 'image') {
      // For images, use vision model with content array
      content = [
        {
          type: 'text',
          text: prompt,
        },
        {
          type: 'image_url',
          image_url: {
            url: fileData.data, // base64 data URL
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

  // gpt-4o has native vision support and can analyze images and text files
  // Ensure we're using the correct model for file analysis
  const model = 'gpt-4o'; // gpt-4o supports vision and file analysis
  
  const completion = await openai.chat.completions.create({
    model: model,
    messages: [
      {
        role: 'user',
        content: content,
      },
    ],
    max_tokens: 1024,
  });
  return completion.choices[0].message.content;
}

