import Anthropic from '@anthropic-ai/sdk';
import dotenv from 'dotenv';

dotenv.config();

const claudeApiKey = process.env.CLAUDE_API_KEY;

if (!claudeApiKey) {
  throw new Error('CLAUDE_API_KEY is not set in the .env file');
}

// Initialize Claude client
const anthropic = new Anthropic({
  apiKey: claudeApiKey,
});

// Function to call Claude API
export async function callClaude(prompt, fileData = null) {
  let content;
  
  if (fileData) {
    if (fileData.type === 'image') {
      // For images, use content array with text and image
      content = [
        {
          type: 'image',
          source: {
            type: 'base64',
            media_type: fileData.mimeType,
            data: fileData.data.split(',')[1], // Remove data:image/...;base64, prefix
          },
        },
        {
          type: 'text',
          text: prompt,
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

  // Use claude-sonnet-4-5 for file analysis
  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: content,
      },
    ],
  });
  return message.content[0].text;
}

// Function to analyze three model responses and identify overlapping text
export async function analyzeResponses(geminiText, claudeText, openaiText) {
  const analysisPrompt = `You are analyzing three AI model responses to identify overlapping text segments. For each text segment, phrase, or concept, determine how many models mentioned it.

Response 1 (Gemini):
${geminiText}

Response 2 (Claude):
${claudeText}

Response 3 (OpenAI):
${openaiText}

Your task:
1. Identify specific text segments, phrases, or concepts that appear in the responses
2. For each segment, determine which models contain it (or a semantically similar version)
3. Count the overlap: 3 = all models, 2 = two models, 1 = one model
4. Return the EXACT text as it appears in each model's response

CRITICAL: You must return the EXACT text strings as they appear in the original responses, not paraphrases or summaries. This is essential for text matching.

Return a JSON object with this exact structure:
{
  "segments": [
    {
      "text": "exact text string from the response",
      "overlap": 3,
      "models": ["gemini", "claude", "openai"]
    },
    {
      "text": "another exact text string",
      "overlap": 2,
      "models": ["gemini", "claude"]
    },
    {
      "text": "unique text string",
      "overlap": 1,
      "models": ["openai"]
    }
  ]
}

Requirements:
- Use EXACT text strings from the responses, not paraphrases
- Include at least 3-5 words per segment (avoid single words)
- Return at least 10-20 segments total
- The "text" field must contain the literal text as it appears in the response
- Return ONLY valid JSON, no markdown, no code blocks, no explanation`;

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 4096,
    messages: [
      {
        role: 'user',
        content: analysisPrompt,
      },
    ],
  });

  const responseText = message.content[0].text;
  
  // Try to extract JSON from the response (Claude might add markdown formatting)
  let jsonText = responseText.trim();
  
  // Remove markdown code blocks if present
  if (jsonText.startsWith('```json')) {
    jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
  } else if (jsonText.startsWith('```')) {
    jsonText = jsonText.replace(/```\n?/g, '');
  }
  
  // Parse JSON
  try {
    const analysis = JSON.parse(jsonText);
    return analysis;
  } catch (error) {
    // If parsing fails, try to extract JSON object from the text
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('Failed to parse analysis response: ' + error.message);
  }
}

