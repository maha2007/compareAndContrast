# Compare and Contrast AI Models

A tool to compare outputs from multiple AI models (Gemini, Claude, and OpenAI) and analyze their similarities and differences.

## Current Status

This project now has a fully functional web interface! You can compare responses from Gemini, Claude, and OpenAI side-by-side in your browser. A CLI version is also available.

## Setup

### Prerequisites

- Node.js (v18 or higher)
- A Gemini API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
- A Claude API key from [Anthropic Console](https://console.anthropic.com/)
- An OpenAI API key from [OpenAI Platform](https://platform.openai.com/api-keys)

### Installation

1. Clone or navigate to this repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up your API keys in the `.env` file:
   
   Edit the `.env` file and add all three API keys:
   ```
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   CLAUDE_API_KEY=your_actual_claude_api_key_here
   OPENAI_API_KEY=your_actual_openai_api_key_here
   ```
   
   Note: The `.env` file is already in `.gitignore` to protect your API keys.

## Usage

### Web Interface (Recommended)

1. Start the server:
   ```bash
   npm start
   ```

2. Open your browser and navigate to:
   ```
   http://localhost:3000
   ```

3. Enter your prompt in the text area and click "Compare Models"

4. View all three AI model responses side-by-side in real-time!

The web interface features:
- Modern, responsive design
- Side-by-side comparison of all three models
- Real-time status indicators for each model
- Error handling with clear error messages
- Beautiful gradient UI

### CLI Interface (Alternative)

If you prefer the command-line interface:

```bash
npm run cli
```

Or directly:
```bash
node gemini-cli.js
```

Once running:
- Type your prompt and press Enter
- View responses from Gemini, Claude, and OpenAI APIs (displayed sequentially)
- Continue entering prompts or type "exit" to quit

## Features

- ✅ Web interface for input and output display
- ✅ Automatic comparison and highlighting of overlapping text:
  - Green: Text present in all three models
  - Yellow: Text present in two models
  - Red: Text present in only one model
- ✅ File upload support (images and text files including PDFs)
- ✅ Real-time analysis using Claude API

## Deployment

### Deploy to Railway

1. **Create a Railway account**
   - Go to [railway.app](https://railway.app)
   - Sign up with GitHub

2. **Push your code to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```

3. **Connect to Railway**
   - Go to Railway dashboard
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your repository
   - Railway will auto-detect Node.js

4. **Configure Environment Variables**
   - In Railway project dashboard, go to "Variables"
   - Add the following environment variables:
     - `GEMINI_API_KEY` - Your Gemini API key
     - `CLAUDE_API_KEY` - Your Claude API key
     - `OPENAI_API_KEY` - Your OpenAI API key
   - Railway will automatically restart the service

5. **Deploy**
   - Railway will automatically deploy on every git push
   - Get your public URL from the Railway dashboard
   - Your app will be live at `https://your-app-name.railway.app`

### Alternative: Railway CLI

```bash
# Install Railway CLI
npm i -g @railway/cli

# Login
railway login

# Initialize project
railway init

# Link to existing project or create new one
railway link

# Set environment variables
railway variables set GEMINI_API_KEY=your_key_here
railway variables set CLAUDE_API_KEY=your_key_here
railway variables set OPENAI_API_KEY=your_key_here

# Deploy
railway up
```

### Environment Variables

The following environment variables are required:
- `GEMINI_API_KEY` - Gemini API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
- `CLAUDE_API_KEY` - Claude API key from [Anthropic Console](https://console.anthropic.com/)
- `OPENAI_API_KEY` - OpenAI API key from [OpenAI Platform](https://platform.openai.com/api-keys)

Railway automatically provides:
- `PORT` - Port number (don't set this manually)

## License

ISC

