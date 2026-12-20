// DISPLAY SONGS
function displaySongs() {

    container.innerHTML = "";

    songs.forEach((song, index) => {

        const card = document.createElement("div");
        card.className = "song-card";

        const img = document.createElement("img");

        const artwork = song.artwork || {};

        img.src =
            artwork["480x480"] ||
            artwork["1000x1000"] ||
            artwork["150x150"] ||
            "https://placehold.co/300x300?text=VYBE";

        img.alt = song.title || "Song cover";
        img.className = "song-cover";

        // Fallback if image fails
        img.onerror = function () {
            this.onerror = null;
            this.src = "https://placehold.co/300x300?text=VYBE";
        };

        const h3 = document.createElement("h3");
        h3.textContent = song.title;

        const p = document.createElement("p");
        p.textContent = song.user?.name || "Artist";

        card.append(img, h3, p);

        card.onclick = () => playSong(index);

        container.appendChild(card);
    });
}