// === Global Variables and UI Elements ===
const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const sendBtn = document.getElementById('send-btn');
const voiceBtn = document.getElementById('voice-btn');
const newsList = document.getElementById('news-list');
const weatherTemp = document.getElementById('weather-temp');
const weatherCity = document.getElementById('weather-city');
const weatherDescription = document.getElementById('weather-description');
const weatherIcon = document.getElementById('weather-icon');
const currentDateSpan = document.getElementById('current-date');

let isListening = false;
let recognition = null;
let messages = [
    { role: 'assistant', text: 'Hello! I am your personal AI assistant. How can I help you today?' },
];

// === Helper Functions ===

/**
 * Adds a new message to the chat display.
 * @param {string} text The message text.
 * @param {string} role The role of the message sender ('user' or 'assistant').
 */
function addMessageToChat(text, role) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', role, 'fade-in');

    const iconContainer = document.createElement('div');
    iconContainer.classList.add('icon-container');
    const icon = document.createElement('i');
    icon.classList.add('fas', role === 'user' ? 'fa-user' : 'fa-robot');
    iconContainer.appendChild(icon);

    const messageContent = document.createElement('div');
    messageContent.classList.add('message-content');
    messageContent.textContent = text;

    if (role === 'user') {
        messageDiv.appendChild(messageContent);
        messageDiv.appendChild(iconContainer);
    } else {
        messageDiv.appendChild(iconContainer);
        messageDiv.appendChild(messageContent);
    }

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight; // Auto-scroll to the bottom
}

/**
 * Fetches weather data using a mock API.
 */
function fetchWeather() {
    // Placeholder function to simulate fetching weather data.
    // In a real app, this would use a real API like OpenWeatherMap.
    const mockWeather = {
        city: 'London',
        temp: '15°C',
        description: 'Partly Cloudy',
        icon: 'https://placehold.co/48x48/60a5fa/ffffff?text=☁️',
    };
    weatherTemp.textContent = mockWeather.temp;
    weatherCity.textContent = mockWeather.city;
    weatherDescription.textContent = mockWeather.description;
    weatherIcon.src = mockWeather.icon;
}

/**
 * Fetches news headlines using a mock API.
 */
function fetchNews() {
    // Placeholder for fetching news headlines.
    const mockNews = [
        'Europe faces record heatwave as wildfires spread.',
        'Tech giants announce new AI innovations at annual conference.',
        'Global markets react to central bank interest rate hike.',
        'New study links sleep to improved cognitive function.',
        'Local team wins championship in a thrilling final match.',
    ];
    newsList.innerHTML = ''; // Clear the loading message
    mockNews.forEach(headline => {
        const li = document.createElement('li');
        li.textContent = headline;
        newsList.appendChild(li);
    });
}
        
/**
 * Updates the current date in the header.
 */
function updateDate() {
    currentDateSpan.textContent = new Date().toLocaleDateString();
}

// === Gemini API Call and Chat Logic ===

/**
 * Handles sending a message to the Gemini API.
 * @param {string} textToSend The message text to send.
 */
async function handleSend(textToSend) {
    if (!textToSend.trim()) return;

    // Add user message to state and UI
    messages.push({ role: 'user', text: textToSend });
    addMessageToChat(textToSend, 'user');
    chatInput.value = '';
    sendBtn.disabled = true;

    // Show a "typing..." indicator for the assistant
    const assistantTypingMessage = document.createElement('div');
    assistantTypingMessage.classList.add('message', 'assistant');
    assistantTypingMessage.innerHTML = `
        <div class="icon-container"><i class="fas fa-robot"></i></div>
        <div class="message-content"><span class="loading-animation"></span> Typing...</div>
    `;
    chatMessages.appendChild(assistantTypingMessage);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    try {
        // Prepare chat history for API call
        const chatHistory = messages.map(msg => ({ role: msg.role, parts: [{ text: msg.text }] }));
        const payload = { contents: chatHistory };
        const apiKey = "AIzaSyBeMYFkrhm7UndL0BqPMhoOWlfZQT_NIok";
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            throw new Error(`API call failed with status: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        if (result.candidates && result.candidates.length > 0 &&
            result.candidates[0].content && result.candidates[0].content.parts &&
            result.candidates[0].content.parts.length > 0) {
            const assistantText = result.candidates[0].content.parts[0].text;
            messages.push({ role: 'assistant', text: assistantText });
            assistantTypingMessage.remove(); // Remove the typing indicator
            addMessageToChat(assistantText, 'assistant');
        } else {
            throw new Error('API response format is unexpected.');
        }
    } catch (error) {
        console.error('Error fetching from Gemini API:', error);
        messages.push({ role: 'assistant', text: `Sorry, I am having trouble connecting. Error: ${error.message}` });
        assistantTypingMessage.remove(); // Remove the typing indicator
        addMessageToChat(`Sorry, I am having trouble connecting. Error: ${error.message}`, 'assistant');
    } finally {
        sendBtn.disabled = false;
        chatInput.focus();
    }
}

// === Voice Recognition Setup and Logic ===

/**
 * Initializes and handles the voice recognition feature.
 */
function initializeVoiceRecognition() {
    if ('webkitSpeechRecognition' in window) {
        recognition = new webkitSpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = () => {
            isListening = true;
            voiceBtn.innerHTML = '<i class="fas fa-pause"></i>';
            voiceBtn.style.backgroundColor = '#ef4444';
        };

        recognition.onresult = (event) => {
            const voiceText = event.results[0][0].transcript;
            chatInput.value = voiceText;
            handleSend(voiceText);
        };

        recognition.onend = () => {
            isListening = false;
            voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
            voiceBtn.style.backgroundColor = ''; // Reset to default style
        };

        recognition.onerror = (event) => {
            console.error("Speech recognition error:", event.error);
            isListening = false;
            voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
            voiceBtn.style.backgroundColor = '';
        };
    } else {
        console.warn("Web Speech API is not supported in this browser. Voice button disabled.");
        voiceBtn.disabled = true;
        voiceBtn.title = "Voice recognition not supported";
    }
}
        
/**
 * Toggles the voice recognition on and off.
 */
function toggleVoice() {
    if (!recognition) {
        return;
    }
    if (isListening) {
        recognition.stop();
    } else {
        recognition.start();
    }
}

// === Event Listeners and Initial Load ===

document.addEventListener('DOMContentLoaded', () => {
    updateDate();
    fetchWeather();
    fetchNews();
    initializeVoiceRecognition();

    chatInput.addEventListener('input', () => {
        sendBtn.disabled = chatInput.value.trim() === '';
    });

    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && chatInput.value.trim() !== '') {
            handleSend(chatInput.value);
        }
    });

    sendBtn.addEventListener('click', () => {
        handleSend(chatInput.value);
    });

    voiceBtn.addEventListener('click', toggleVoice);
    
    // Re-enable the send button on page load if there is text in the input
    sendBtn.disabled = chatInput.value.trim() === '';
});
