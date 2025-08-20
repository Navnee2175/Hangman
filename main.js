// Game Configuration
const DIFFICULTY_CONFIG = {
    easy: { maxMistakes: 8, minLength: 3, maxLength: 6 },
    medium: { maxMistakes: 6, minLength: 5, maxLength: 8 },
    hard: { maxMistakes: 5, minLength: 7, maxLength: 12 }
};

// Hangman parts in order of appearance (1-based index for mistakes)
const HANGMAN_PARTS = ['head', 'torso', 'left-arm', 'right-arm', 'left-leg', 'right-leg'];

// Word lists by category
const WORDS = {
    animals: [
        'cat', 'dog', 'elephant', 'giraffe', 'penguin', 'dolphin', 'kangaroo', 'octopus',
        'butterfly', 'rhinoceros', 'flamingo', 'hedgehog', 'platypus', 'anteater'
    ],
    food: [
        'pizza', 'hamburger', 'sushi', 'pasta', 'taco', 'salad', 'sandwich', 'curry',
        'lasagna', 'burrito', 'ramen', 'paella', 'risotto', 'gnocchi'
    ],
    countries: [
        'japan', 'brazil', 'australia', 'canada', 'egypt', 'france', 'germany', 'india',
        'italy', 'mexico', 'norway', 'russia', 'spain', 'thailand'
    ],
    tech: [
        'computer', 'smartphone', 'internet', 'algorithm', 'database', 'firewall',
        'bluetooth', 'javascript', 'python', 'blockchain', 'artificial', 'virtual'
    ]
};

// Category hints
const HINTS = {
    animals: 'It\'s a living creature',
    food: 'It\'s something you can eat',
    countries: 'It\'s a place on Earth',
    tech: 'It\'s related to technology'
};

// Game state
let gameState = {
    currentWord: '',
    guessedLetters: new Set(),
    wrongGuesses: 0,
    maxMistakes: 8,
    gameOver: false,
    hintUsed: false,
    currentStreak: 0,
    bestStreak: 0,
    soundEnabled: true
};

// DOM elements
const elements = {
    wordDisplay: null,
    livesCount: null,
    livesHearts: null,
    wrongLettersDisplay: null,
    currentStreak: null,
    bestStreak: null,
    keyboard: null,
    hintBtn: null,
    newGameBtn: null,
    soundToggle: null,
    categorySelect: null,
    difficultySelect: null,
    resultModal: null,
    modalTitle: null,
    modalMessage: null,
    modalAnimation: null,
    playAgainBtn: null,
    hangmanSvg: null
};

// Audio elements
const audio = {
    correct: null,
    wrong: null,
    win: null
};

// Initialize the game
function init() {
    loadStreaks();
    setupElements();
    setupEventListeners();
    createKeyboard();
    newGame();
}

// Load streaks from localStorage
function loadStreaks() {
    gameState.currentStreak = parseInt(localStorage.getItem('hangmanCurrentStreak')) || 0;
    gameState.bestStreak = parseInt(localStorage.getItem('hangmanBestStreak')) || 0;
}

// Setup DOM element references
function setupElements() {
    elements.wordDisplay = document.getElementById('word-display');
    elements.livesCount = document.getElementById('lives-count');
    elements.livesHearts = document.getElementById('lives-hearts');
    elements.wrongLettersDisplay = document.getElementById('wrong-letters-display');
    elements.currentStreak = document.getElementById('current-streak');
    elements.bestStreak = document.getElementById('best-streak');
    elements.keyboard = document.getElementById('keyboard');
    elements.hintBtn = document.getElementById('hint-btn');
    elements.newGameBtn = document.getElementById('new-game-btn');
    elements.soundToggle = document.getElementById('sound-toggle');
    elements.categorySelect = document.getElementById('category-select');
    elements.difficultySelect = document.getElementById('difficulty-select');
    elements.resultModal = document.getElementById('result-modal');
    elements.modalTitle = document.getElementById('modal-title');
    elements.modalMessage = document.getElementById('modal-message');
    elements.modalAnimation = document.getElementById('modal-animation');
    elements.playAgainBtn = document.getElementById('play-again-btn');
    elements.hangmanSvg = document.getElementById('hangman-svg');
    
    // Audio elements
    audio.correct = document.getElementById('correct-sound');
    audio.wrong = document.getElementById('wrong-sound');
    audio.win = document.getElementById('win-sound');
}

// Setup event listeners
function setupEventListeners() {
    elements.newGameBtn.addEventListener('click', newGame);
    elements.hintBtn.addEventListener('click', useHint);
    elements.soundToggle.addEventListener('click', toggleSound);
    elements.playAgainBtn.addEventListener('click', () => {
        hideModal();
        newGame();
    });
    
    // Physical keyboard support
    document.addEventListener('keydown', handleKeyPress);
    
    // Prevent zoom on mobile
    document.addEventListener('touchstart', (e) => {
        if (e.touches.length > 1) {
            e.preventDefault();
        }
    }, { passive: false });
}

// Create on-screen keyboard
function createKeyboard() {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    elements.keyboard.innerHTML = '';
    
    letters.forEach(letter => {
        const key = document.createElement('button');
        key.className = 'key';
        key.textContent = letter;
        key.setAttribute('data-letter', letter);
        key.addEventListener('click', () => handleGuess(letter));
        elements.keyboard.appendChild(key);
    });
}

// Handle physical keyboard input
function handleKeyPress(event) {
    if (gameState.gameOver) return;
    
    const key = event.key.toUpperCase();
    if (/^[A-Z]$/.test(key)) {
        handleGuess(key);
    }
}

// Start a new game
function newGame() {
    const category = elements.categorySelect.value;
    const difficulty = elements.difficultySelect.value;
    
    // Reset game state
    gameState.guessedLetters.clear();
    gameState.wrongGuesses = 0;
    gameState.gameOver = false;
    gameState.hintUsed = false;
    gameState.maxMistakes = DIFFICULTY_CONFIG[difficulty].maxMistakes;
    
    // Select word based on category and difficulty
    gameState.currentWord = selectWord(category, difficulty);
    
    // Reset UI
    updateWordDisplay();
    updateLivesDisplay();
    updateWrongLetters();
    resetKeyboard();
    resetHangman();
    enableHint();
    
    // Update streaks display
    updateStreaksDisplay();
}

// Select a word based on category and difficulty
function selectWord(category, difficulty) {
    const config = DIFFICULTY_CONFIG[difficulty];
    const categoryWords = WORDS[category];
    
    // Filter words by length
    const eligibleWords = categoryWords.filter(word => 
        word.length >= config.minLength && word.length <= config.maxLength
    );
    
    // Return random word from eligible list
    return eligibleWords[Math.floor(Math.random() * eligibleWords.length)];
}

// Update word display with underscores and revealed letters
function updateWordDisplay() {
    const display = gameState.currentWord
        .split('')
        .map(letter => gameState.guessedLetters.has(letter.toUpperCase()) ? letter.toUpperCase() : '_')
        .join(' ');
    
    elements.wordDisplay.textContent = display;
}

// Update lives display
function updateLivesDisplay() {
    const remaining = gameState.maxMistakes - gameState.wrongGuesses;
    elements.livesCount.textContent = remaining;
    elements.livesHearts.textContent = '❤️'.repeat(remaining);
}

// Update wrong letters display
function updateWrongLetters() {
    const wrongLetters = Array.from(gameState.guessedLetters)
        .filter(letter => !gameState.currentWord.toUpperCase().includes(letter))
        .join(' ');
    
    elements.wrongLettersDisplay.textContent = wrongLetters;
}

// Reset keyboard to initial state
function resetKeyboard() {
    const keys = elements.keyboard.querySelectorAll('.key');
    keys.forEach(key => {
        key.className = 'key';
        key.disabled = false;
    });
}

// Reset hangman to initial state
function resetHangman() {
    // Hide all body parts
    HANGMAN_PARTS.forEach(partId => {
        const part = document.getElementById(partId);
        if (part) {
            part.classList.add('hidden');
        }
    });
    
    // Hide eyes
    const eyes = document.querySelectorAll('.eye');
    eyes.forEach(eye => eye.classList.add('hidden'));
    
    // Remove lose animation
    elements.hangmanSvg.classList.remove('lose-animation');
}

// Enable hint button
function enableHint() {
    elements.hintBtn.disabled = false;
    elements.hintBtn.textContent = '💡 Hint (1 left)';
}

// Handle letter guess
function handleGuess(letter) {
    if (gameState.gameOver || gameState.guessedLetters.has(letter)) {
        return;
    }
    
    gameState.guessedLetters.add(letter);
    
    // Update keyboard
    const keyElement = elements.keyboard.querySelector(`[data-letter="${letter}"]`);
    if (keyElement) {
        keyElement.disabled = true;
    }
    
    if (gameState.currentWord.toUpperCase().includes(letter)) {
        // Correct guess
        keyElement.classList.add('correct');
        playSound('correct');
        
        // Bounce animation for word display
        elements.wordDisplay.classList.add('correct-bounce');
        setTimeout(() => {
            elements.wordDisplay.classList.remove('correct-bounce');
        }, 300);
        
        updateWordDisplay();
        
        // Check for win
        if (checkWin()) {
            endGame('win');
        }
    } else {
        // Wrong guess
        keyElement.classList.add('wrong');
        playSound('wrong');
        
        gameState.wrongGuesses++;
        updateLivesAndAnimation();
        updateWrongLetters();
        
        // Check for lose
        if (gameState.wrongGuesses >= gameState.maxMistakes) {
            endGame('lose');
        }
    }
}

// Update lives and hangman animation
function updateLivesAndAnimation() {
    updateLivesDisplay();
    
    // Show next hangman part
    if (gameState.wrongGuesses <= HANGMAN_PARTS.length) {
        const partId = HANGMAN_PARTS[gameState.wrongGuesses - 1];
        const part = document.getElementById(partId);
        if (part) {
            part.classList.remove('hidden');
        }
    }
}

// Check if player has won
function checkWin() {
    return gameState.currentWord
        .split('')
        .every(letter => gameState.guessedLetters.has(letter.toUpperCase()));
}

// End the game
function endGame(result) {
    gameState.gameOver = true;
    
    if (result === 'win') {
        gameState.currentStreak++;
        updateBestStreak();
        playSound('win');
        showResultModal('win');
    } else {
        gameState.currentStreak = 0;
        showEyes();
        elements.hangmanSvg.classList.add('lose-animation');
        showResultModal('lose');
    }
    
    saveStreaks();
    updateStreaksDisplay();
}

// Show eyes on lose
function showEyes() {
    const eyes = document.querySelectorAll('.eye');
    eyes.forEach(eye => eye.classList.remove('hidden'));
}

// Use hint
function useHint() {
    if (gameState.hintUsed || gameState.gameOver) return;
    
    gameState.hintUsed = true;
    elements.hintBtn.disabled = true;
    elements.hintBtn.textContent = '💡 Hint used';
    
    // Reveal one random hidden letter
    const hiddenLetters = gameState.currentWord
        .split('')
        .filter(letter => !gameState.guessedLetters.has(letter.toUpperCase()));
    
    if (hiddenLetters.length > 0) {
        const randomLetter = hiddenLetters[Math.floor(Math.random() * hiddenLetters.length)];
        gameState.guessedLetters.add(randomLetter.toUpperCase());
        
        // Update keyboard
        const keyElement = elements.keyboard.querySelector(`[data-letter="${randomLetter.toUpperCase()}"]`);
        if (keyElement) {
            keyElement.classList.add('correct');
            keyElement.disabled = true;
        }
        
        updateWordDisplay();
        
        // Check for win
        if (checkWin()) {
            endGame('win');
        }
    }
}

// Show result modal
function showResultModal(result) {
    if (result === 'win') {
        elements.modalTitle.textContent = '🎉 You Won!';
        elements.modalMessage.textContent = `Great job! You guessed "${gameState.currentWord}" correctly!`;
        elements.modalAnimation.innerHTML = '🎊';
        createConfetti();
    } else {
        elements.modalTitle.textContent = '💀 Game Over';
        elements.modalMessage.textContent = `The word was "${gameState.currentWord}". Better luck next time!`;
        elements.modalAnimation.innerHTML = '😵';
    }
    
    elements.resultModal.classList.remove('hidden');
}

// Hide modal
function hideModal() {
    elements.resultModal.classList.add('hidden');
    clearConfetti();
}

// Create confetti animation
function createConfetti() {
    const confettiContainer = document.createElement('div');
    confettiContainer.style.position = 'fixed';
    confettiContainer.style.top = '0';
    confettiContainer.style.left = '0';
    confettiContainer.style.width = '100%';
    confettiContainer.style.height = '100%';
    confettiContainer.style.pointerEvents = 'none';
    confettiContainer.style.zIndex = '999';
    
    // Create confetti pieces
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.animationDelay = Math.random() * 2 + 's';
        confettiContainer.appendChild(confetti);
    }
    
    document.body.appendChild(confettiContainer);
    
    // Remove confetti after animation
    setTimeout(() => {
        if (confettiContainer.parentNode) {
            confettiContainer.parentNode.removeChild(confettiContainer);
        }
    }, 3000);
}

// Clear confetti
function clearConfetti() {
    const confetti = document.querySelectorAll('.confetti');
    confetti.forEach(c => {
        if (c.parentNode) {
            c.parentNode.removeChild(c);
        }
    });
}

// Toggle sound
function toggleSound() {
    gameState.soundEnabled = !gameState.soundEnabled;
    elements.soundToggle.setAttribute('aria-pressed', gameState.soundEnabled);
    elements.soundToggle.textContent = gameState.soundEnabled ? '🔊' : '🔇';
}

// Play sound effect
function playSound(type) {
    if (!gameState.soundEnabled) return;
    
    const soundElement = audio[type];
    if (soundElement) {
        soundElement.currentTime = 0;
        soundElement.play().catch(() => {
            // Ignore audio play errors (common on mobile)
        });
    }
}

// Update best streak
function updateBestStreak() {
    if (gameState.currentStreak > gameState.bestStreak) {
        gameState.bestStreak = gameState.currentStreak;
    }
}

// Save streaks to localStorage
function saveStreaks() {
    localStorage.setItem('hangmanCurrentStreak', gameState.currentStreak.toString());
    localStorage.setItem('hangmanBestStreak', gameState.bestStreak.toString());
}

// Update streaks display
function updateStreaksDisplay() {
    elements.currentStreak.textContent = gameState.currentStreak;
    elements.bestStreak.textContent = gameState.bestStreak;
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', init);
