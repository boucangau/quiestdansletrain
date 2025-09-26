// État global de l'application
const state = {
    // Configuration du train
    train: {
        position: 0, // 0-100%
        isMoving: false,
        speed: 1, // 0.5, 1, 2
        currentStation: null,
        nextStation: 0,
        stations: [
            { id: 0, name: "Gare Verte", position: 20, stopDuration: 5 },
            { id: 1, name: "Gare Bleue", position: 40, stopDuration: 5 },
            { id: 2, name: "Gare Rouge", position: 60, stopDuration: 5 },
            { id: 3, name: "Gare Jaune", position: 80, stopDuration: 5 }
        ]
    },
    
    // Avatars
    avatars: [
        { id: 1, name: "Marie", gender: "female", state: "platform", location: "station", emoji: "👩" },
        { id: 2, name: "Pierre", gender: "male", state: "platform", location: "station", emoji: "👨" },
        { id: 3, name: "Sophie", gender: "female", state: "platform", location: "station", emoji: "👧" },
        { id: 4, name: "Luc", gender: "male", state: "platform", location: "station", emoji: "👦" },
        { id: 5, name: "Élise", gender: "female", state: "platform", location: "station", emoji: "👩‍💼" },
        { id: 6, name: "Thomas", gender: "male", state: "platform", location: "station", emoji: "👨‍💼" },
        { id: 7, name: "Alice", gender: "female", state: "platform", location: "station", emoji: "👩‍🎓" }
    ],
    
    // Capacités
    trainCapacity: 7,
    hotelCapacity: 10,
    
    // Éléments DOM
    dom: {
        train: null,
        timelineProgress: null,
        playPauseBtn: null,
        nextStationBtn: null,
        speedSelect: null,
        avatarList: null,
        trainSeats: null,
        contextMenu: null
    },
    
    // Animation
    animationId: null,
    lastUpdate: null,
    
    // Drag & Drop
    draggedAvatar: null,
    dragOffset: { x: 0, y: 0 }
};

// Initialisation
function init() {
    // Références DOM
    state.dom.train = document.getElementById('train');
    state.dom.timelineProgress = document.getElementById('timelineProgress');
    state.dom.playPauseBtn = document.getElementById('playPauseBtn');
    state.dom.nextStationBtn = document.getElementById('nextStationBtn');
    state.dom.speedSelect = document.getElementById('speedSelect');
    state.dom.avatarList = document.getElementById('avatarList');
    state.dom.trainSeats = document.getElementById('trainSeats');
    state.dom.contextMenu = document.getElementById('contextMenu');

    // Événements
    state.dom.playPauseBtn.addEventListener('click', toggleTrainMovement);
    state.dom.nextStationBtn.addEventListener('click', moveToNextStation);
    state.dom.speedSelect.addEventListener('change', changeSpeed);
    document.getElementById('resetBtn').addEventListener('click', resetSystem);
    document.addEventListener('click', closeContextMenu);
    document.addEventListener('keydown', handleKeyboard);
    
    // Événements tactiles
    document.addEventListener('touchstart', handleTouchStart, { passive: false });
    document.addEventListener('touchend', handleTouchEnd, { passive: false });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    
    // Créer les places dans le train
    createTrainSeats();
    
    // Initialiser les avatars
    renderAvatars();
    updateAvatarList();
    
    // Mettre à jour l'interface
    updateUI();
    
    // Démarrer l'animation
    state.lastUpdate = performance.now();
    animate();
    
    // Démarrer le train
    state.train.isMoving = true;
    updateButtonText();
    
    console.log('🚂 Train de Vie initialisé avec succès!');
}

// Boucle d'animation principale
function animate(currentTime) {
    const deltaTime = (currentTime - state.lastUpdate) / 1000;
    state.lastUpdate = currentTime;
    
    if (state.train.isMoving) {
        updateTrainPosition(deltaTime);
    }
    
    updateUI();
    state.animationId = requestAnimationFrame(animate);
}

// Mettre à jour la position du train
function updateTrainPosition(deltaTime) {
    // Vitesse de base: 1% par seconde, modifiée par le multiplicateur
    const speed = 1 * state.train.speed;
    state.train.position += speed * deltaTime;
    
    // Vérifier si on arrive à une station
    const nextStation = state.train.stations[state.train.nextStation];
    if (nextStation && state.train.position >= nextStation.position) {
        arriveAtStation(nextStation);
    }
    
    // Boucler à 100%
    if (state.train.position >= 100) {
        state.train.position = 0;
        state.train.nextStation = 0;
    }
    
    // Mettre à jour la position visuelle du train
    const trainElement = state.dom.train;
    const landscapeWidth = document.getElementById('landscape').offsetWidth;
    const trainWidth = trainElement.offsetWidth;
    const maxLeft = landscapeWidth - trainWidth;
    const leftPosition = (state.train.position / 100) * maxLeft;
    
    trainElement.style.left = `${leftPosition}px`;
    state.dom.timelineProgress.style.width = `${state.train.position}%`;
}

// Arrivée à une station
function arriveAtStation(station) {
    state.train.isMoving = false;
    state.train.currentStation = station;
    state.train.nextStation = (station.id + 1) % state.train.stations.length;
    
    // Mettre à jour les marqueurs de station
    updateStationMarkers();
    
    // Mettre à jour l'interface
    updateButtonText();
    document.getElementById('currentStation').textContent = station.name;
    
    // Animation d'arrivée
    state.dom.train.style.transition = 'left 0.5s ease-out';
    setTimeout(() => {
        state.dom.train.style.transition = 'left 0.1s linear';
    }, 500);
    
    // Repartir après la durée d'arrêt
    setTimeout(() => {
        if (state.train.currentStation === station) {
            state.train.isMoving = true;
            state.train.currentStation = null;
            updateButtonText();
            updateStationMarkers();
        }
    }, station.stopDuration * 1000);
}

// Mettre à jour les marqueurs de station
function updateStationMarkers() {
    document.querySelectorAll('.station-marker').forEach(marker => {
        marker.classList.remove('active');
        const stationId = parseInt(marker.getAttribute('data-station'));
        if (state.train.currentStation && state.train.currentStation.id === stationId) {
            marker.classList.add('active');
        }
    });
}

// Déplacer vers la prochaine station
function moveToNextStation() {
    if (state.train.currentStation) return;
    
    const nextStation = state.train.stations[state.train.nextStation];
    state.train.position = nextStation.position - 1;
    arriveAtStation(nextStation);
}

// Contrôles du train
function toggleTrainMovement() {
    state.train.isMoving = !state.train.isMoving;
    updateButtonText();
}

function changeSpeed() {
    state.train.speed = parseFloat(state.dom.speedSelect.value);
}

function updateButtonText() {
    state.dom.playPauseBtn.textContent = state.train.isMoving ? '⏸️ Pause' : '▶️ Play';
    state.dom.nextStationBtn.disabled = state.train.isMoving;
    state.dom.playPauseBtn.setAttribute('aria-label', state.train.isMoving ? 'Pause' : 'Play');
}

// Gestion des avatars
function renderAvatars() {
    const landscape = document.getElementById('landscape');
    
    // Supprimer les avatars existants
    document.querySelectorAll('.avatar').forEach(avatar => avatar.remove());
    
    // Ajouter les avatars à leurs positions
    state.avatars.forEach(avatar => {
        const avatarElement = createAvatarElement(avatar);
        positionAvatar(avatarElement, avatar);
        landscape.appendChild(avatarElement);
    });
}

function createAvatarElement(avatar) {
    const avatarElement = document.createElement('div');
    avatarElement.className = `avatar ${avatar.gender}`;
    avatarElement.innerHTML = avatar.emoji;
    avatarElement.setAttribute('data-avatar-id', avatar.id);
    avatarElement.setAttribute('data-state', avatar.state);
    avatarElement.setAttribute('title', `${avatar.name} (${getStateText(avatar.state)})`);
    avatarElement.setAttribute('role', 'button');
    avatarElement.setAttribute('aria-label', `${avatar.name}, ${getStateText(avatar.state)}`);
    avatarElement.setAttribute('tabindex', '0');
    
    // Événements
    avatarElement.addEventListener('mousedown', startDrag);
    avatarElement.addEventListener('touchstart', startDragTouch);
    avatarElement.addEventListener('contextmenu', showContextMenu);
    avatarElement.addEventListener('keydown', handleAvatarKeydown);
    
    // Indicateur d'état
    const stateIndicator = document.createElement('div');
    stateIndicator.className = 'avatar-state';
    stateIndicator.textContent = getStateIcon(avatar.state);
    stateIndicator.setAttribute('aria-hidden', 'true');
    avatarElement.appendChild(stateIndicator);
    
    return avatarElement;
}

function positionAvatar(element, avatar) {
    const landscape = document.getElementById('landscape');
    const landscapeRect = landscape.getBoundingClientRect();
    
    let left, bottom;
    
    switch (avatar.location) {
        case 'train':
            // Positionner dans le train (réparti sur les sièges)
            const trainAvatars = state.avatars.filter(a => a.location === 'train');
            const seatIndex = trainAvatars.indexOf(avatar);
            const trainRect = state.dom.train.getBoundingClientRect();
            const relativeLeft = trainRect.left - landscapeRect.left;
            left = relativeLeft + 20 + (seatIndex * 50);
            bottom = 120;
            break;
            
        case 'hotel':
            const hotelRect = document.getElementById('hotel').getBoundingClientRect();
            left = hotelRect.left - landscapeRect.left + 30;
            bottom = 120;
            break;
            
        case 'station':
        default:
            const stationRect = document.getElementById('station').getBoundingClientRect();
            left = stationRect.left - landscapeRect.left + 30;
            bottom = 120;
            break;
    }
    
    // Limiter aux bords du paysage
    left = Math.max(10, Math.min(left, landscapeRect.width - 70));
    bottom = Math.max(10, Math.min(bottom, landscapeRect.height - 70));
    
    element.style.left = `${left}px`;
    element.style.bottom = `${bottom}px`;
}

function getStateText(state) {
    switch (state) {
        case 'train': return 'À bord';
        case 'platform': return 'À quai';
        case 'hotel': return 'À l\'hôtel';
        default: return state;
    }
}

function getStateIcon(state) {
    switch (state) {
        case 'train': return '💼';
        case 'platform': return '😊';
        case 'hotel': return '🏨';
        default: return '❓';
    }
}

function updateAvatarList() {
    state.dom.avatarList.innerHTML = '';
    
    state.avatars.forEach(avatar => {
        const item = document.createElement('div');
        item.className = 'avatar-item';
        item.setAttribute('tabindex', '0');
        item.setAttribute('role', 'button');
        item.setAttribute('aria-label', `Sélectionner ${avatar.name}`);
        item.innerHTML = `
            <div class="avatar-preview ${avatar.gender}">${avatar.emoji}</div>
            <div>
                <strong>${avatar.name}</strong><br>
                <small>${getStateText(avatar.state)}</small>
            </div>
        `;
        item.addEventListener('click', () => focusAvatar(avatar.id));
        item.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                focusAvatar(avatar.id);
            }
        });
        state.dom.avatarList.appendChild(item);
    });
}

function focusAvatar(avatarId) {
    // Mettre en évidence l'avatar dans la scène
    const avatarElement = document.querySelector(`[data-avatar-id="${avatarId}"]`);
    if (avatarElement) {
        avatarElement.style.transform = 'scale(1.2)';
        avatarElement.style.zIndex = '100';
        avatarElement.focus();
        
        setTimeout(() => {
            avatarElement.style.transform = '';
            avatarElement.style.zIndex = '';
        }, 2000);
    }
}

// Drag & Drop
function startDrag(e) {
    e.preventDefault();
    const avatarId = parseInt(e.currentTarget.getAttribute('data-avatar-id'));
    state.draggedAvatar = state.avatars.find(a => a.id === avatarId);
    
    if (state.draggedAvatar) {
        const rect = e.currentTarget.getBoundingClientRect();
        state.dragOffset.x = e.clientX - rect.left;
        state.dragOffset.y = e.clientY - rect.top;
        
        e.currentTarget.classList.add('dragging');
        document.addEventListener('mousemove', drag);
        document.addEventListener('mouseup', endDrag);
    }
}

function startDragTouch(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const avatarId = parseInt(e.currentTarget.getAttribute('data-avatar-id'));