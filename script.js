let currentSong = new Audio();
const play = document.querySelector(".play");

// Keep track of the fetched song list and the current index
let songList = [];
let currentIndex = -1;

const playmusic = (on, idx = null) => {
    // Resolve index if provided or find the index from the song name
    if (Number.isInteger(idx)) {
        currentIndex = idx;
    } else if (on && songList.length) {
        const found = songList.indexOf(on);
        if (found !== -1) currentIndex = found;
    }

    // If we still don't have an index but have a name, continue with the name
    const trackName = on || (songList[currentIndex] ?? null);
    if (!trackName) return;

    // Pause any existing audio elements (in case others exist) and reset them
    document.querySelectorAll('audio').forEach(a => {
        if (a !== currentSong) {
            try { a.pause(); a.currentTime = 0; } catch (e) {}
        }
    });

    // Reset currentSong before switching source
    try { currentSong.pause(); currentSong.currentTime = 0; } catch (e) {}

    // Use encodeURIComponent so special characters (and spaces) are encoded safely
    let encodedName = encodeURIComponent(trackName);
    currentSong.src = `http://127.0.0.1:3000/songs/${encodedName}.mp3`;
    currentSong.load();
    currentSong.play()
        .then(() => {
            console.log(`🎵 Playing: ${trackName}`);
            play.textContent = "■";
        })
        .catch(err => console.error("❌ Playback failed:", err));

    // Update song info in playbar
    document.querySelector(".playbar-title").innerText = trackName;
    document.querySelector(".song-title").innerHTML = trackName;

    // Update active card (clear all, then mark the one with the data-index)
    document.querySelectorAll(".song-card, .card").forEach(c => c.classList.remove("active"));
    const selector = `[data-index='${currentIndex}']`;
    const activeEl = document.querySelector(selector);
    if (activeEl) activeEl.classList.add("active");
};

async function getSongs() {
    let a = await fetch("http://127.0.0.1:3000/songs/");
    let response = await a.text();
    let div = document.createElement("div");
    div.innerHTML = response;

    let as = div.getElementsByTagName("a");
    let songs = [];

    for (let i = 0; i < as.length; i++) {
        const element = as[i];
        try {
            // Only consider links that point to mp3 files
            if (element.href && element.href.toLowerCase().endsWith('.mp3')) {
                // Use the URL API to reliably extract the filename, then decode it
                const url = new URL(element.href, window.location.href);
                // Decode pathname and split on both forward and backslashes to get the actual filename
                const decodedPath = decodeURIComponent(url.pathname);
                let filename = decodedPath.split(/[/\\]+/).pop();
                let songname = filename.replace('.mp3', '').trim();
                songs.push(songname);
            }
        } catch (err) {
            console.warn('Skipping invalid link:', element.href, err);
        }
    }

    if (songs.length === 0) {
        console.warn('No songs found in /songs/ — server directory listing may have a different format.');
    }

    return songs;
}

async function main() {
    let songs = await getSongs();
    let songUL = document.querySelector(".songlist ul");

    // Save songs array so prev/next can use it
    songList = songs;

    // Generate left library list with data-index
    songUL.innerHTML = songs.map((song, i) => `
        <li>
            <div class="song-card" data-index="${i}">
                <div class="card-left">
                    <img src="https://i.scdn.co/image/ab67616d00001e023dc5639cb321a69b721bed92"
                        alt="Album Cover" class="album-art">
                </div>
                <div class="card-center">
                    <div class="song-title">${song}</div>
                    <div class="song-artist">Karan Aujla, Ikky</div>
                </div>
                <div class="card-right">
                    <button class="play-now" data-index="${i}">▶</button>
                </div>
            </div>
        </li>
    `).join('');

    // Make the entire card clickable and handle the small play button without double-triggering
    Array.from(document.querySelectorAll(".song-card")).forEach(card => {
        const songName = card.querySelector(".song-title").innerText.trim();
        const idx = Number(card.dataset.index);

        card.addEventListener("click", () => {
            playmusic(songName, idx);
        });

        const btn = card.querySelector(".play-now");
        if (btn) {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                playmusic(songName, idx);
            });
        }
    });

    // Populate the main playlist area (".box") with cards for each song and add data-index
    const box = document.querySelector('.box');
    if (box) {
        // Replace static cards with generated ones
        box.innerHTML = songs.map((song, i) => `
            <div class="card" data-index="${i}">
                <div class="card-img">
                    <img src="https://i.scdn.co/image/ab67616d00001e023dc5639cb321a69b721bed92" alt="album">
                    <div class="play-btn">▶</div>
                </div>
                <h2 class="title">${song}</h2>
                <p class="artist">Unknown Artist</p>
            </div>
        `).join('');

        // Wire up click handlers for the generated cards (use index)
        Array.from(box.querySelectorAll('.card')).forEach(card => {
            const idx = Number(card.dataset.index);
            const title = card.dataset.title || card.querySelector('.title').innerText.trim();

            card.addEventListener('click', () => {
                playmusic(title, idx);
            });

            const btn = card.querySelector('.play-btn');
            if (btn) {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    playmusic(title, idx);
                });
            }
        });
    }

    // 🔥 Play / Pause button in bottom playbar


    function formatTime(seconds) {
        // Ensure seconds is an integer
        seconds = Math.floor(seconds);

        // Calculate minutes and remaining seconds
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;

        // Pad with leading zero if needed
        const formattedMinutes = String(minutes).padStart(2, '0');
        const formattedSeconds = String(secs).padStart(2, '0');

        // Return in MM:SS format
        return `${formattedMinutes}:${formattedSeconds}`;
    }

    play.addEventListener("click", () => {
        if (currentSong.paused) {
            currentSong.play();
            play.textContent = "⏹";
        } else {
            currentSong.pause();
            play.textContent = "▶";
        }
    });

    currentSong.addEventListener("timeupdate", () => {
        document.querySelector(".songtime").innerHTML = `${formatTime(currentSong.currentTime)} `
        document.querySelector(".songtime1").innerHTML = `${formatTime(currentSong.duration)}`
        if (currentSong.duration && currentSong.duration > 0) {
            document.querySelector(".circle").style.left = (currentSong.currentTime / currentSong.duration) * 100 + "%"
        } else {
            document.querySelector(".circle").style.left = "0%";
        }
    });

    currentSong.addEventListener("ended", () => {
        play.textContent = "▶";
        document.querySelectorAll(".song-card").forEach(c => c.classList.remove("active"));
    });

    const seekbar = document.querySelector(".seekbar");
    
    seekbar.addEventListener("click", (e) => {
        // get width and clicked position
        const rect = seekbar.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const width = rect.width;

        // calculate new time position
        const percent = offsetX / width;
        currentSong.currentTime = percent * currentSong.duration;
    })

    document.querySelector(".hamburger").addEventListener("click", ()=>{
        document.querySelector(".left").style.left = "0"
    })


    document.querySelector(".x").addEventListener("click",()=>{
        document.querySelector(".left").style.left = "-100%"
    })

    const previousBtn = document.getElementById('previous');
    const nextBtn = document.getElementById('next');

    previousBtn && previousBtn.addEventListener("click", ()=>{
        if (!songList.length) return;
        if (currentIndex <= 0) currentIndex = songList.length - 1;
        else currentIndex -= 1;
        playmusic(songList[currentIndex], currentIndex);
    });

    nextBtn && nextBtn.addEventListener("click", ()=>{
        if (!songList.length) return;
        currentIndex = (currentIndex + 1) % songList.length;
        playmusic(songList[currentIndex], currentIndex);
    });

    // --- Volume control
    const volumeSlider = document.querySelector(".volume input[type='range']");
    const volumeIcon = document.querySelector(".volume span");
    let prevVolume = volumeSlider ? volumeSlider.value : 70;

    function updateVolumeIcon(v) {
        if (!volumeIcon) return;
        const vv = Number(v);
        if (vv === 0) volumeIcon.textContent = "🔇";
        else if (vv < 50) volumeIcon.textContent = "🔉";
        else volumeIcon.textContent = "🔊";
    }

    if (volumeSlider) {
        // initialize volume
        currentSong.volume = volumeSlider.value / 100;
        updateVolumeIcon(volumeSlider.value);

        volumeSlider.addEventListener("input", (e) => {
            const v = e.target.value;
            currentSong.volume = v / 100;
            // if previously muted via element.muted, unmute when user moves the slider
            if (currentSong.muted && v > 0) currentSong.muted = false;
            updateVolumeIcon(v);
        });
    }

    if (volumeIcon) {
        volumeIcon.style.cursor = 'pointer';
        volumeIcon.addEventListener("click", () => {
            // toggle mute/unmute
            if (currentSong.muted || (volumeSlider && Number(volumeSlider.value) === 0)) {
                // unmute
                currentSong.muted = false;
                const restored = prevVolume || 70;
                if (volumeSlider) { volumeSlider.value = restored; }
                currentSong.volume = (restored) / 100;
                updateVolumeIcon(restored);
            } else {
                // mute
                prevVolume = volumeSlider ? volumeSlider.value : Math.round(currentSong.volume * 100);
                if (volumeSlider) volumeSlider.value = 0;
                currentSong.muted = true;
                currentSong.volume = 0;
                updateVolumeIcon(0);
            }
        });
    }

}

main();
