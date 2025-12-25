import { GoogleGenerativeAI } from '@google/generative-ai';
import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import readline from 'readline';
import dotenv from 'dotenv';

// Load environment variables from .env file if it exists
dotenv.config();

// Get API keys from environment variables
const geminiApiKey = process.env.GEMINI_API_KEY;
const claudeApiKey = process.env.CLAUDE_API_KEY;
const openaiApiKey = process.env.OPENAI_API_KEY;

if (!geminiApiKey) {
  console.error('Error: GEMINI_API_KEY is not set in the .env file.');
  console.error('Please edit the .env file and add your Gemini API key:');
  console.error('  GEMINI_API_KEY=your_api_key_here');
  process.exit(1);
}

if (!claudeApiKey) {
  console.error('Error: CLAUDE_API_KEY is not set in the .env file.');
  console.error('Please edit the .env file and add your Claude API key:');
  console.error('  CLAUDE_API_KEY=your_api_key_here');
  process.exit(1);
}

if (!openaiApiKey) {
  console.error('Error: OPENAI_API_KEY is not set in the .env file.');
  console.error('Please edit the .env file and add your OpenAI API key:');
  console.error('  OPENAI_API_KEY=your_api_key_here');
  process.exit(1);
}

// Verify API key format (should start with AIza)
if (!geminiApiKey.startsWith('AIza')) {
  console.warn('Warning: Gemini API key format looks unusual. Gemini API keys typically start with "AIza"');
  console.warn('Please verify your API key is correct.');
}

// Initialize Gemini client
const genAI = new GoogleGenerativeAI(geminiApiKey);
const modelNames = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-pro', 'gemini-1.0-pro'];
let currentModelIndex = 0; // Start with 'gemini-2.0-flash' (most recent and working)
let geminiModel = genAI.getGenerativeModel({ model: modelNames[currentModelIndex] });

// Initialize Claude client
const anthropic = new Anthropic({
  apiKey: claudeApiKey,
});

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: openaiApiKey,
});

// Function to try the next Gemini model
function tryNextGeminiModel() {
  if (currentModelIndex < modelNames.length - 1) {
    currentModelIndex++;
    const nextModelName = modelNames[currentModelIndex];
    console.log(`Trying ${nextModelName}...`);
    return genAI.getGenerativeModel({ model: nextModelName });
  }
  return null;
}

// Function to call Gemini API
async function callGemini(prompt) {
  try {
    const result = await geminiModel.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    // If it's a 404 model not found error, try the next model
    if (error.message.includes('404') || error.message.includes('not found')) {
      const nextModel = tryNextGeminiModel();
      if (nextModel) {
        geminiModel = nextModel;
        const result = await geminiModel.generateContent(prompt);
        const response = await result.response;
        return response.text();
      }
    }
    throw error;
  }
}

// Function to call Claude API
async function callClaude(prompt) {
  const message = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: prompt,
      },
    ],
  });
  return message.content[0].text;
}

// Function to call OpenAI API
async function callOpenAI(prompt) {
  const completion = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      {
        role: 'user',
        content: prompt,
      },
    ],
    max_tokens: 1024,
  });
  return completion.choices[0].message.content;
}

// Create readline interface for interactive input
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('AI Model Comparison CLI - Interactive Mode');
console.log('Type your prompts below. Type "exit" or press Ctrl+C to quit.\n');

// Function to get user input
function promptUser() {
  rl.question('Enter your prompt: ', async (input) => {
    // Check for exit command
    if (input.toLowerCase() === 'exit' || input.toLowerCase() === 'quit') {
      console.log('\nGoodbye!');
      rl.close();
      return;
    }

    // Skip empty inputs
    if (!input.trim()) {
      console.log('Please enter a valid prompt.\n');
      promptUser();
      return;
    }

    console.log('\nSending to Gemini, Claude, and OpenAI APIs...\n');
    
    // Call all three APIs in parallel
    const [geminiResult, claudeResult, openaiResult] = await Promise.allSettled([
      callGemini(input),
      callClaude(input),
      callOpenAI(input),
    ]);

    // Display Gemini response
    console.log('═'.repeat(60));
    console.log('GEMINI RESPONSE:');
    console.log('═'.repeat(60));
    if (geminiResult.status === 'fulfilled') {
      console.log(geminiResult.value);
    } else {
      console.error('Error:', geminiResult.reason.message);
    }
    console.log('═'.repeat(60));
    console.log('');

    // Display Claude response
    console.log('═'.repeat(60));
    console.log('CLAUDE RESPONSE:');
    console.log('═'.repeat(60));
    if (claudeResult.status === 'fulfilled') {
      console.log(claudeResult.value);
    } else {
      console.error('Error:', claudeResult.reason.message);
    }
    console.log('═'.repeat(60));
    console.log('');

    // Display OpenAI response
    console.log('═'.repeat(60));
    console.log('OPENAI RESPONSE:');
    console.log('═'.repeat(60));
    if (openaiResult.status === 'fulfilled') {
      console.log(openaiResult.value);
    } else {
      console.error('Error:', openaiResult.reason.message);
    }
    console.log('═'.repeat(60));
    console.log('');

    // Prompt for next input
    promptUser();
  });
}

// Handle Ctrl+C gracefully
rl.on('SIGINT', () => {
  console.log('\n\nGoodbye!');
  rl.close();
  process.exit(0);
});

// Start the interactive loop
promptUser();

