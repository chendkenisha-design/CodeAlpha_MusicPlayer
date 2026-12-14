let musicData = [];
let localFilesPlaylist = []; // Store uploaded local files in memory

// Local Storage Keys
const LIKED_SONGS_KEY = 'musicPlayer_likedSongs';
const MY_PLAYLIST_KEY = 'musicPlayer_myPlaylist';

// Get lists from Local Storage
function getSavedList(key) {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : [];
}

// Save list to Local Storage
function saveList(key, list) {
    localStorage.setItem(key, JSON.stringify(list));
}

let likedSongs = getSavedList(LIKED_SONGS_KEY);
let myPlaylist = getSavedList(MY_PLAYLIST_KEY);

// DOM Elements
const audio = document.getElementById('audio');
const playBtn = document.getElementById('play');
const prevBtn = document.getElementById('prev');
const nextBtn = document.getElementById('next');
const title = document.getElementById('title');
const artist = document.getElementById('artist');
const cover = document.getElementById('cover');
const albumArtContainer = document.querySelector('.album-art-container');
const currentTimeEl = document.getElementById('current-time');
const durationEl = document.getElementById('duration');
const progressBar = document.getElementById('progress-bar');
const volumeSlider = document.getElementById('volume-slider');
const muteBtn = document.getElementById('mute-btn');
const playlistEl = document.getElementById('playlist');
const loaderEl = document.getElementById('loader');
const langBtns = document.querySelectorAll('.lang-btn');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');

// Action Buttons
const likeBtn = document.getElementById('like-btn');
const addPlaylistBtn = document.getElementById('add-playlist-btn');
const fullSongLink = document.getElementById('full-song-link');

// Local Files
const localFileInput = document.getElementById('local-file-input');

let songIndex = 0;
let isPlaying = false;
let currentLanguage = 'hindi';

// Search terms by language/genre
const languageSearchTerms = {
    hindi: ["Arijit Singh", "Bollywood", "Hindi", "Sonu Nigam", "Shreya Ghoshal", "Lata Mangeshkar", "Kishore Kumar", "Atif Aslam", "Udit Narayan", "Alka Yagnik"],
    english: ["Pop", "Taylor Swift", "The Weeknd", "Drake", "Ed Sheeran", "Justin Bieber", "Dua Lipa", "Billie Eilish", "Harry Styles", "Bruno Mars"],
    spanish: ["Latin Pop", "Bad Bunny", "Shakira", "J Balvin", "Maluma", "Rosalia", "Daddy Yankee", "Ozuna", "Karol G", "Enrique Iglesias"],
    kpop: ["BTS", "BLACKPINK", "K-Pop", "TWICE", "EXO", "Stray Kids", "Seventeen", "Red Velvet", "NCT", "TXT"],
    tamil: ["Tamil", "Anirudh Ravichander", "A.R. Rahman", "Yuvan Shankar Raja", "Harris Jayaraj", "Ilayaraja", "Sid Sriram", "Vijay Antony", "G.V. Prakash", "D. Imman"],
    telugu: ["Telugu", "S. Thaman", "Devi Sri Prasad", "M.M. Keeravani", "Anurag Kulkarni", "Sid Sriram Telugu", "Ram Miriyala", "Mangli", "Mickey J. Meyer", "Gopi Sundar"],
    punjabi: ["Punjabi", "Diljit Dosanjh", "Guru Randhawa", "AP Dhillon", "Hardy Sandhu", "Sidhu Moose Wala", "B Praak", "Ammy Virk", "Karan Aujla", "Jass Manak"],
    marathi: ["Marathi", "Ajay-Atul", "Avadhoot Gupte", "Bela Shende", "Shreya Ghoshal Marathi", "Swapnil Bandodkar", "Sonu Nigam Marathi"],
    gujarati: ["Gujarati", "Sachin-Jigar", "Kinjal Dave", "Osman Mir", "Darshan Raval Gujarati", "Kirtidan Gadhvi", "Falguni Pathak"],
    kannada: ["Kannada", "Puneeth Rajkumar", "Vijay Prakash", "Sanjith Hegde", "Hamsalekha", "Anuradha Bhat", "Rajesh Krishnan"],
    malayalam: ["Malayalam", "K.S. Chithra", "M.G. Sreekumar", "Vineeth Sreenivasan", "Gopi Sundar Malayalam", "Hesham Abdul Wahab", "Sujatha Mohan"],
    bhojpuri: ["Bhojpuri", "Pawan Singh", "Khesari Lal Yadav", "Manoj Tiwari", "Dinesh Lal Yadav", "Shilpi Raj", "Akshara Singh"],
    french: ["French Pop", "Stromae", "Angèle", "Aya Nakamura", "Gims", "Indila", "Louane", "Orelsan", "Kendji Girac", "Zaz"],
    arabic: ["Arabic Pop", "Amr Diab", "Nancy Ajram", "Saad Lamjarred", "Sherine", "Elissa", "Tamer Hosny", "Nassif Zeytoun", "Wael Kfoury", "Myriam Fares"],
    jpop: ["J-Pop", "Kenshi Yonezu", "YOASOBI", "Ado", "LiSA", "Aimyon", "Hikaru Utada", "Eve", "Vaundy", "King Gnu"],
    bengali: ["Bengali", "Arijit Singh Bengali", "Shreya Ghoshal Bengali", "Rupam Islam", "Anupam Roy", "Nachiketa", "Kishore Kumar Bengali", "Lata Mangeshkar Bengali", "Fossils", "Chandrabindoo"]
};

// Fetch Songs from iTunes API
async function fetchSongs(termsArray) {
    try {
        loaderEl.classList.remove('hidden');
        playlistEl.innerHTML = '';
        musicData = [];
        songIndex = 0;
        
        const fetchPromises = termsArray.map(term => 
            fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&limit=200&entity=song`)
                .then(res => res.json())
        );

        const results = await Promise.all(fetchPromises);
        
        let allTracks = [];
        results.forEach(data => {
            if (data.results) {
                allTracks = allTracks.concat(data.results);
            }
        });

        const uniqueTracks = new Map();
        
        allTracks.forEach(track => {
            if (track.previewUrl && !uniqueTracks.has(track.trackId)) {
                const highResImage = track.artworkUrl100 ? track.artworkUrl100.replace('100x100bb', '600x600bb') : 'https://images.unsplash.com/photo-1493225457124-a1a2a5f5f92e?w=800&q=80';
                
                uniqueTracks.set(track.trackId, {
                    id: track.trackId.toString(),
                    title: track.trackName,
                    artist: track.artistName,
                    cover: highResImage,
                    audio: track.previewUrl,
                    fullUrl: track.trackViewUrl // Link to Apple Music for full track
                });
            }
        });

        musicData = Array.from(uniqueTracks.values());
        finishLoadingPlaylist();

    } catch (error) {
        console.error("Error fetching songs:", error);
        loaderEl.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Failed to load songs.';
    }
}

// Helper to fetch based on language or special playlist
function fetchLanguage(language) {
    currentLanguage = language;
    
    if (language === 'liked') {
        loadSpecialPlaylist(likedSongs, "You haven't liked any songs yet.");
        return;
    }
    
    if (language === 'myplaylist') {
        loadSpecialPlaylist(myPlaylist, "Your playlist is empty.");
        return;
    }

    if (language === 'local') {
        localFileInput.click();
        return;
    }
    
    const terms = languageSearchTerms[language] || languageSearchTerms.hindi;
    fetchSongs(terms);
}

// Load Special Playlists directly from memory
function loadSpecialPlaylist(list, emptyMessage) {
    loaderEl.classList.remove('hidden');
    playlistEl.innerHTML = '';
    musicData = [...list]; // Create a copy
    songIndex = 0;
    
    if (musicData.length > 0) {
        finishLoadingPlaylist();
    } else {
        loaderEl.classList.add('hidden');
        playlistEl.innerHTML = `<li style="padding: 1rem; text-align: center;">${emptyMessage}</li>`;
    }
}

// Finalize Loading
function finishLoadingPlaylist() {
    loaderEl.classList.add('hidden');
    
    if (musicData.length > 0) {
        init();
    } else {
        playlistEl.innerHTML = '<li style="padding: 1rem; text-align: center;">No songs found.</li>';
    }
}

// Helper to handle custom search
function handleSearch() {
    const query = searchInput.value.trim();
    if (query) {
        langBtns.forEach(b => b.classList.remove('active'));
        fetchSongs([query]);
    }
}

// Initialize
function init() {
    loadSong(musicData[songIndex]);
    renderPlaylist();
    updateVolume();
    if (isPlaying) {
        playSong();
    }
}

// Check if song is in a list
function isSongInList(songId, list) {
    return list.some(song => song.id === songId);
}

// Update Action Buttons State
function updateActionButtonsState(song) {
    if (!song) return;
    
    // Like button state
    if (isSongInList(song.id, likedSongs)) {
        likeBtn.classList.add('active');
        likeBtn.innerHTML = '<i class="fas fa-heart"></i>';
    } else {
        likeBtn.classList.remove('active');
        likeBtn.innerHTML = '<i class="far fa-heart"></i>';
    }
    
    // Playlist button state
    if (isSongInList(song.id, myPlaylist)) {
        addPlaylistBtn.classList.add('active');
        addPlaylistBtn.innerHTML = '<i class="fas fa-check"></i>';
    } else {
        addPlaylistBtn.classList.remove('active');
        addPlaylistBtn.innerHTML = '<i class="fas fa-plus"></i>';
    }

    // Full song link (hide if it's a local file)
    if (song.fullUrl) {
        fullSongLink.style.display = 'flex';
        fullSongLink.href = song.fullUrl;
    } else {
        fullSongLink.style.display = 'none';
        fullSongLink.href = '#';
    }
}

// Load Song
function loadSong(song) {
    if (!song) return;
    
    title.innerText = song.title;
    artist.innerText = song.artist;
    cover.src = song.cover;
    audio.src = song.audio;
    
    updatePlaylistActiveState();
    updateActionButtonsState(song);
}

// Toggle Like
function toggleLike() {
    const currentSong = musicData[songIndex];
    if (!currentSong) return;
    
    if (isSongInList(currentSong.id, likedSongs)) {
        likedSongs = likedSongs.filter(s => s.id !== currentSong.id);
    } else {
        likedSongs.push(currentSong);
    }
    
    saveList(LIKED_SONGS_KEY, likedSongs);
    updateActionButtonsState(currentSong);
}

// Toggle My Playlist
function toggleMyPlaylist() {
    const currentSong = musicData[songIndex];
    if (!currentSong) return;
    
    if (isSongInList(currentSong.id, myPlaylist)) {
        myPlaylist = myPlaylist.filter(s => s.id !== currentSong.id);
    } else {
        myPlaylist.push(currentSong);
    }
    
    saveList(MY_PLAYLIST_KEY, myPlaylist);
    updateActionButtonsState(currentSong);
}

// Play Song
function playSong() {
    isPlaying = true;
    playBtn.classList.add('playing');
    playBtn.innerHTML = '<i class="fas fa-pause"></i>';
    albumArtContainer.classList.add('playing');
    
    let playPromise = audio.play();
    if (playPromise !== undefined) {
        playPromise.catch(error => {
            console.log("Autoplay prevented:", error);
            pauseSong();
        });
    }
}

// Pause Song
function pauseSong() {
    isPlaying = false;
    playBtn.classList.remove('playing');
    playBtn.innerHTML = '<i class="fas fa-play"></i>';
    albumArtContainer.classList.remove('playing');
    audio.pause();
}

// Previous Song
function prevSong() {
    songIndex--;
    if (songIndex < 0) {
        songIndex = musicData.length - 1;
    }
    loadSong(musicData[songIndex]);
    if (isPlaying) playSong();
}

// Next Song
function nextSong() {
    songIndex++;
    if (songIndex > musicData.length - 1) {
        songIndex = 0;
    }
    loadSong(musicData[songIndex]);
    if (isPlaying) playSong();
}

// Update Progress Bar
function updateProgress(e) {
    const { duration, currentTime } = e.srcElement;
    if (duration) {
        const progressPercent = (currentTime / duration) * 100;
        progressBar.value = progressPercent;
        
        const currentMinutes = Math.floor(currentTime / 60);
        let currentSeconds = Math.floor(currentTime % 60);
        if (currentSeconds < 10) currentSeconds = `0${currentSeconds}`;
        currentTimeEl.innerText = `${currentMinutes}:${currentSeconds}`;
        
        const durationMinutes = Math.floor(duration / 60);
        let durationSeconds = Math.floor(duration % 60);
        if (durationSeconds < 10) durationSeconds = `0${durationSeconds}`;
        if (durationSeconds) {
            durationEl.innerText = `${durationMinutes}:${durationSeconds}`;
        }
    }
}

// Set Progress Bar
function setProgress(e) {
    const width = this.clientWidth;
    const clickX = e.offsetX;
    const duration = audio.duration;
    
    if (duration) {
        audio.currentTime = (clickX / width) * duration;
    }
}

// Update Volume
function updateVolume() {
    audio.volume = volumeSlider.value;
    if (audio.volume === 0) {
        muteBtn.innerHTML = '<i class="fas fa-volume-mute"></i>';
    } else if (audio.volume < 0.5) {
        muteBtn.innerHTML = '<i class="fas fa-volume-down"></i>';
    } else {
        muteBtn.innerHTML = '<i class="fas fa-volume-up"></i>';
    }
}

// Toggle Mute
let lastVolume = 1;
function toggleMute() {
    if (audio.volume > 0) {
        lastVolume = audio.volume;
        audio.volume = 0;
        volumeSlider.value = 0;
    } else {
        audio.volume = lastVolume;
        volumeSlider.value = lastVolume;
    }
    updateVolume();
}

// Render Playlist
function renderPlaylist() {
    playlistEl.innerHTML = '';
    const fragment = document.createDocumentFragment();
    
    musicData.forEach((song, index) => {
        const li = document.createElement('li');
        li.classList.add('playlist-item');
        if (index === songIndex) {
            li.classList.add('active');
        }
        
        li.innerHTML = `
            <img src="${song.cover}" alt="${song.title}" class="playlist-item-img" loading="lazy">
            <div class="playlist-item-info">
                <div class="playlist-item-title">${song.title}</div>
                <div class="playlist-item-artist">${song.artist}</div>
            </div>
            <i class="fas fa-chart-bar playing-icon"></i>
        `;
        
        li.addEventListener('click', () => {
            songIndex = index;
            loadSong(musicData[songIndex]);
            playSong();
        });
        
        fragment.appendChild(li);
    });
    
    playlistEl.appendChild(fragment);
}

// Update Active state in playlist
function updatePlaylistActiveState() {
    const items = document.querySelectorAll('.playlist-item');
    items.forEach((item, index) => {
        if (index === songIndex) {
            item.classList.add('active');
            item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
            item.classList.remove('active');
        }
    });
}

// Handle Local File Upload
localFileInput.addEventListener('change', function(e) {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    const newLocalFiles = files.map((file, index) => {
        return {
            id: 'local-' + Date.now() + '-' + index,
            title: file.name.replace(/\.[^/.]+$/, ""), // Remove extension
            artist: "Local File",
            cover: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=800&q=80", // Default music icon
            audio: URL.createObjectURL(file),
            fullUrl: null // No external link
        };
    });
    
    localFilesPlaylist = newLocalFiles;
    loadSpecialPlaylist(localFilesPlaylist, "No local files uploaded.");
    
    // Highlight the local files button
    langBtns.forEach(b => b.classList.remove('active'));
    document.querySelector('[data-lang="local"]').classList.add('active');
});

// Event Listeners
playBtn.addEventListener('click', () => {
    if (isPlaying) {
        pauseSong();
    } else {
        playSong();
    }
});

prevBtn.addEventListener('click', prevSong);
nextBtn.addEventListener('click', nextSong);

audio.addEventListener('timeupdate', updateProgress);
audio.addEventListener('ended', nextSong);

progressBar.addEventListener('click', setProgress);
progressBar.addEventListener('input', (e) => {
    const duration = audio.duration;
    if(duration) {
        audio.currentTime = (e.target.value / 100) * duration;
    }
});

volumeSlider.addEventListener('input', updateVolume);
muteBtn.addEventListener('click', toggleMute);

likeBtn.addEventListener('click', toggleLike);
addPlaylistBtn.addEventListener('click', toggleMyPlaylist);

searchBtn.addEventListener('click', handleSearch);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleSearch();
    }
});

langBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        const selectedLang = e.target.getAttribute('data-lang');
        
        // Don't clear active state immediately if clicking Local, wait for file dialog
        if (selectedLang !== 'local') {
            searchInput.value = '';
            langBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
        }
        
        fetchLanguage(selectedLang);
    });
});

// Start fetching default language songs when script loads
fetchLanguage(currentLanguage);
