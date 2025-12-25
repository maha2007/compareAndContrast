const form = document.getElementById('prompt-form');
const promptInput = document.getElementById('prompt-input');
const submitBtn = document.getElementById('submit-btn');
const resultsContainer = document.getElementById('results-container');
const btnText = submitBtn.querySelector('.btn-text');
const btnLoader = submitBtn.querySelector('.btn-loader');
const fileInput = document.getElementById('file-input');
const fileInfo = document.getElementById('file-info');
const fileName = document.getElementById('file-name');
const removeFileBtn = document.getElementById('remove-file');
const filePreview = document.getElementById('file-preview');
const previewImage = document.getElementById('preview-image');
const legend = document.getElementById('legend');

let selectedFile = null;

// Model configurations
const models = {
    gemini: {
        column: document.getElementById('gemini-column'),
        content: document.getElementById('gemini-content'),
        status: document.getElementById('gemini-status'),
    },
    claude: {
        column: document.getElementById('claude-column'),
        content: document.getElementById('claude-content'),
        status: document.getElementById('claude-status'),
    },
    openai: {
        column: document.getElementById('openai-column'),
        content: document.getElementById('openai-content'),
        status: document.getElementById('openai-status'),
    },
};

function updateStatus(model, state, message) {
    const statusEl = models[model].status;
    const statusText = statusEl.querySelector('.status-text');
    
    // Remove existing status dot if any
    const existingDot = statusEl.querySelector('.status-dot');
    if (existingDot) {
        existingDot.remove();
    }
    
    // Create status dot
    const dot = document.createElement('span');
    dot.className = `status-dot ${state}`;
    statusEl.insertBefore(dot, statusText);
    
    statusText.textContent = message;
}

function setLoading(model) {
    updateStatus(model, 'loading', 'Loading...');
    models[model].content.innerHTML = '<div class="loading-spinner"></div>';
}

function setSuccess(model, text) {
    updateStatus(model, 'success', 'Complete');
    models[model].content.innerHTML = `<div class="response-text">${escapeHtml(text)}</div>`;
}

function setError(model, error) {
    updateStatus(model, 'error', 'Error');
    models[model].content.innerHTML = `<div class="error-message">${escapeHtml(error)}</div>`;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function resetUI() {
    // Reset all models to waiting state
    Object.keys(models).forEach(model => {
        updateStatus(model, 'loading', 'Waiting...');
        models[model].content.innerHTML = '<div class="loading-spinner"></div>';
    });
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const prompt = promptInput.value.trim();
    if (!prompt) return;
    
    // Disable form
    submitBtn.disabled = true;
    btnText.style.display = 'none';
    btnLoader.style.display = 'inline-block';
    
    // Show results container
    resultsContainer.style.display = 'block';
    resetUI();
    
    // Scroll to results
    resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    
    try {
        // Set all to loading
        Object.keys(models).forEach(model => {
            setLoading(model);
        });
        
        // Create FormData for file upload
        const formData = new FormData();
        formData.append('prompt', prompt);
        if (selectedFile) {
            formData.append('file', selectedFile);
        }
        
        // Make API call
        const response = await fetch('/api/compare', {
            method: 'POST',
            body: formData, // Don't set Content-Type header, browser will set it with boundary
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Store responses for analysis
        const responses = {};
        data.responses.forEach((result) => {
            if (!result.error && result.text) {
                responses[result.model] = result.text;
            }
        });
        
        // Update each model's display as responses arrive
        // Since we're using Promise.allSettled, responses come together
        // But we can simulate streaming by updating them sequentially with a small delay
        data.responses.forEach((result, index) => {
            setTimeout(() => {
                if (result.error) {
                    setError(result.model, result.error);
                } else {
                    setSuccess(result.model, result.text);
                }
            }, index * 100); // Small delay for visual effect
        });
        
        // After all responses are displayed, trigger analysis if we have all three
        setTimeout(async () => {
            if (responses.gemini && responses.claude && responses.openai) {
                legend.style.display = 'block';
                await analyzeAndHighlight(responses.gemini, responses.claude, responses.openai);
            }
        }, 500); // Wait a bit after responses are displayed
        
    } catch (error) {
        console.error('Error:', error);
        // Set all to error state
        Object.keys(models).forEach(model => {
            setError(model, error.message || 'Failed to fetch response');
        });
    } finally {
        // Re-enable form
        submitBtn.disabled = false;
        btnText.style.display = 'inline-block';
        btnLoader.style.display = 'none';
    }
});

// File input handling
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        // Validate file size
        const maxSize = file.type.startsWith('image/') ? 20 * 1024 * 1024 : 10 * 1024 * 1024;
        if (file.size > maxSize) {
            alert(`File too large. Maximum size is ${maxSize / 1024 / 1024}MB`);
            fileInput.value = '';
            return;
        }
        
        selectedFile = file;
        fileName.textContent = file.name;
        fileInfo.style.display = 'flex';
        
        // Show preview for images
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                previewImage.src = e.target.result;
                filePreview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        } else {
            filePreview.style.display = 'none';
        }
    }
});

// Remove file
removeFileBtn.addEventListener('click', () => {
    selectedFile = null;
    fileInput.value = '';
    fileInfo.style.display = 'none';
    filePreview.style.display = 'none';
});

// Function to analyze responses and apply highlighting
async function analyzeAndHighlight(geminiText, claudeText, openaiText) {
    // Show analyzing indicator
    Object.keys(models).forEach(model => {
        updateStatus(model, 'loading', 'Analyzing...');
    });
    
    try {
        const response = await fetch('/api/analyze', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                geminiText,
                claudeText,
                openaiText,
            }),
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        const { analysis } = data;
        
        // Apply highlighting to each model's response
        applyHighlighting('gemini', geminiText, analysis);
        applyHighlighting('claude', claudeText, analysis);
        applyHighlighting('openai', openaiText, analysis);
        
        // Update status to show analysis complete
        Object.keys(models).forEach(model => {
            updateStatus(model, 'success', 'Analyzed');
        });
        
    } catch (error) {
        console.error('Error analyzing responses:', error);
        // Don't show error, just keep the original text
        Object.keys(models).forEach(model => {
            updateStatus(model, 'success', 'Complete');
        });
    }
}

// Function to apply highlighting to text based on analysis
function applyHighlighting(modelName, originalText, analysis) {
    console.log(`Applying highlighting for ${modelName}`, { analysis, originalTextLength: originalText.length });
    
    if (!analysis || !analysis.segments || !Array.isArray(analysis.segments)) {
        console.warn(`No valid analysis segments for ${modelName}`, analysis);
        // If analysis failed, just show original text
        models[modelName].content.innerHTML = `<div class="response-text">${escapeHtml(originalText)}</div>`;
        return;
    }
    
    if (analysis.segments.length === 0) {
        console.warn(`Empty segments array for ${modelName}`);
        models[modelName].content.innerHTML = `<div class="response-text">${escapeHtml(originalText)}</div>`;
        return;
    }
    
    // Filter segments for this model
    const modelSegments = analysis.segments.filter(segment => 
        segment.models && Array.isArray(segment.models) && segment.models.includes(modelName)
    );
    
    console.log(`Found ${modelSegments.length} segments for ${modelName}`, modelSegments);
    
    if (modelSegments.length === 0) {
        console.warn(`No segments found for ${modelName}`);
        models[modelName].content.innerHTML = `<div class="response-text">${escapeHtml(originalText)}</div>`;
        return;
    }
    
    // Start with escaped original text
    let highlightedText = escapeHtml(originalText);
    const originalEscaped = highlightedText;
    
    // Sort segments by length (longest first) to avoid partial matches
    const sortedSegments = [...modelSegments].sort((a, b) => b.text.length - a.text.length);
    
    // Track what we've already highlighted to avoid double highlighting
    const highlightedRanges = [];
    
    sortedSegments.forEach(segment => {
        const text = segment.text.trim();
        if (!text || text.length < 3) return; // Skip very short segments
        
        const overlap = segment.overlap;
        
        // Determine highlight class based on overlap
        let highlightClass = 'highlight-red'; // default (overlap: 1)
        if (overlap === 3) {
            highlightClass = 'highlight-green';
        } else if (overlap === 2) {
            highlightClass = 'highlight-yellow';
        }
        
        // Try multiple matching strategies
        const escapedSegment = escapeHtml(text);
        let match = null;
        let regex;
        
        // Strategy 1: Exact match (case-insensitive)
        regex = new RegExp(`(${escapedSegment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        match = regex.exec(highlightedText);
        
        // Strategy 2: If exact match fails, try word-based matching
        if (!match) {
            const words = text.split(/\s+/).filter(w => w.length > 2);
            if (words.length > 0) {
                // Try to find a phrase with at least 3 words
                if (words.length >= 3) {
                    const phrase = words.slice(0, 3).join('\\s+');
                    regex = new RegExp(`(${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
                    match = regex.exec(highlightedText);
                }
                
                // Strategy 3: Try individual significant words
                if (!match) {
                    // Find the longest word and try to match it
                    const sortedWords = [...words].sort((a, b) => b.length - a.length);
                    const longestWord = sortedWords[0];
                    if (longestWord.length >= 4) {
                        regex = new RegExp(`\\b(${escapeHtml(longestWord).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b`, 'gi');
                        match = regex.exec(highlightedText);
                    }
                }
            }
        }
        
        if (match) {
            // Check if this range is already highlighted
            const start = match.index;
            const end = start + match[0].length;
            const alreadyHighlighted = highlightedRanges.some(range => 
                (start >= range.start && start < range.end) || 
                (end > range.start && end <= range.end) ||
                (start <= range.start && end >= range.end)
            );
            
            if (!alreadyHighlighted) {
                highlightedRanges.push({ start, end });
                highlightedText = highlightedText.substring(0, start) +
                    `<span class="${highlightClass}">${match[0]}</span>` +
                    highlightedText.substring(end);
            }
        } else {
            console.log(`Could not find segment in text: "${text.substring(0, 50)}..."`);
        }
    });
    
    // Update the content
    if (highlightedText !== originalEscaped) {
        models[modelName].content.innerHTML = `<div class="response-text">${highlightedText}</div>`;
        console.log(`Applied highlighting for ${modelName}`);
    } else {
        console.warn(`No highlighting applied for ${modelName} - no matches found`);
        models[modelName].content.innerHTML = `<div class="response-text">${originalEscaped}</div>`;
    }
}

// Allow Enter+Shift for new line, Enter alone submits
promptInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        form.dispatchEvent(new Event('submit'));
    }
});

