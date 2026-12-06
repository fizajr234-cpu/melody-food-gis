
// ======================================
// MELODY BITES - FOOD DISCOVERY WEB GIS
// ======================================

// 1. INITIALIZE THE MAP

const map = L.map("map").setView([33.7173, 73.0852], 16);

const osm = L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19
    }
).addTo(map);

// Keep track of map markers
const markerLayer = L.layerGroup().addTo(map);

let allFacilities = [];
let activeCategory = "All";
let activeMarkerId = null;


// 2. CATEGORY STYLING

function getCategoryColor(category) {
    if (category === "Restaurant") return "#d9533f";
    if (category === "Cafe") return "#d99a38";
    if (category === "BBQ") return "#526b46";

    return "#777777";
}

function getCategoryEmoji(category) {
    if (category === "Restaurant") return "🍕";
    if (category === "Cafe") return "☕";
    if (category === "BBQ") return "🍢";

    return "🍴";
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// 3. CREATE CUSTOM MAP MARKERS

function createMarker(facility) {

    const properties = facility.properties;
    const coordinates = facility.geometry.coordinates;

    const longitude = coordinates[0];
    const latitude = coordinates[1];

    const color = getCategoryColor(properties.category);
    const emoji = getCategoryEmoji(properties.category);

    const icon = L.divIcon({
        className: "custom-marker",
        html: `
            <div class="marker-circle"
                style="background:${color}">
                <span>${emoji}</span>
            </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 34],
        popupAnchor: [0, -31]
    });

    const marker = L.marker(
        [latitude, longitude],
        { icon: icon }
    );

    const safeName = escapeHTML(properties.name);
    const safeCategory = escapeHTML(properties.category);

    marker.bindPopup(`
        <div class="food-popup">
            <div class="popup-category">${safeCategory}</div>
            <h3>${safeName}</h3>
            <p>📍 Melody Market, G-6, Islamabad</p>
            <p>Latitude: ${latitude.toFixed(6)}</p>
            <p>Longitude: ${longitude.toFixed(6)}</p>
        </div>
    `);

    marker.on("click", () => {
        activeMarkerId = properties.id;
        highlightActivePlace();
    });

    marker.addTo(markerLayer);

    return marker;
}


// 4. DISPLAY MAP MARKERS

function displayMarkers(facilities) {

    markerLayer.clearLayers();

    facilities.forEach(facility => {
        createMarker(facility);
    });
}


// 5. UPDATE DASHBOARD COUNTS

function animateCount(elementId, targetValue) {

    const element = document.getElementById(elementId);

    const duration = 650;
    const startTime = performance.now();

    function updateNumber(currentTime) {

        const progress = Math.min(
            (currentTime - startTime) / duration,
            1
        );

        const eased = 1 - Math.pow(1 - progress, 3);

        element.textContent = Math.round(
            targetValue * eased
        );

        if (progress < 1) {
            requestAnimationFrame(updateNumber);
        }
    }

    requestAnimationFrame(updateNumber);
}

function updateDashboard(facilities) {

    const restaurants = facilities.filter(
        item => item.properties.category === "Restaurant"
    ).length;

    const cafes = facilities.filter(
        item => item.properties.category === "Cafe"
    ).length;

    const bbq = facilities.filter(
        item => item.properties.category === "BBQ"
    ).length;

    animateCount("totalCount", facilities.length);
    animateCount("restaurantCount", restaurants);
    animateCount("cafeCount", cafes);
    animateCount("bbqCount", bbq);
}


// 6. DISPLAY FOOD PLACE CARDS

function displayPlaces(facilities) {

    const placesList = document.getElementById("placesList");

    placesList.innerHTML = "";

    document.getElementById("resultCount").textContent =
        `${facilities.length} food places found`;

    if (facilities.length === 0) {

        placesList.innerHTML = `
            <div class="empty-message">
                <span style="font-size:28px">🥲</span>
                <p>No food places found.</p>
                <p>Try another search or category.</p>
            </div>
        `;

        return;
    }

    facilities.forEach((facility, index) => {

        const properties = facility.properties;
        const emoji = getCategoryEmoji(properties.category);

        const card = document.createElement("div");

        card.className = "place-card";
        card.dataset.id = properties.id;

        const iconBox = document.createElement("div");
        iconBox.className = "place-emoji";
        iconBox.textContent = emoji;
        iconBox.style.background = "#fff0e7";

        const info = document.createElement("div");
        info.className = "place-info";

        const name = document.createElement("h4");
        name.textContent = properties.name;

        const category = document.createElement("p");
        category.textContent = properties.category;

        info.appendChild(name);
        info.appendChild(category);

        const arrow = document.createElement("span");
        arrow.className = "place-arrow";
        arrow.textContent = "→";

        card.appendChild(iconBox);
        card.appendChild(info);
        card.appendChild(arrow);

        card.style.animationDelay = `${index * 0.025}s`;

        card.addEventListener("click", () => {

            const coordinates = facility.geometry.coordinates;

            const longitude = coordinates[0];
            const latitude = coordinates[1];

            activeMarkerId = properties.id;

            map.flyTo(
                [latitude, longitude],
                18,
                { duration: 1.1 }
            );

            markerLayer.eachLayer(marker => {

                const markerPosition = marker.getLatLng();

                if (
                    Math.abs(markerPosition.lat - latitude) < 0.000001 &&
                    Math.abs(markerPosition.lng - longitude) < 0.000001
                ) {
                    marker.openPopup();
                }
            });

            highlightActivePlace();
        });

        placesList.appendChild(card);
    });

    highlightActivePlace();
}


// 7. HIGHLIGHT SELECTED PLACE

function highlightActivePlace() {

    document.querySelectorAll(".place-card").forEach(card => {

        const isActive =
            String(card.dataset.id) === String(activeMarkerId);

        card.classList.toggle("active-place", isActive);
    });
}


// 8. SEARCH AND CATEGORY FILTERS

function applyFilters() {

    const searchText = document
        .getElementById("searchInput")
        .value
        .toLowerCase()
        .trim();

    const filtered = allFacilities.filter(facility => {

        const name = String(
            facility.properties.name
        ).toLowerCase();

        const category = facility.properties.category;

        const matchesSearch = name.includes(searchText);

        const matchesCategory =
            activeCategory === "All" ||
            category === activeCategory;

        return matchesSearch && matchesCategory;
    });

    activeMarkerId = null;

    displayMarkers(filtered);
    displayPlaces(filtered);
}


// Search box
document
    .getElementById("searchInput")
    .addEventListener("input", applyFilters);


// Category buttons
document.querySelectorAll(".filter-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".filter-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        activeCategory = button.dataset.category;

        applyFilters();
    });
});


// 9. FETCH DATA FROM POSTGRESQL THROUGH NODE API

async function loadFoodFacilities() {

    const placesList = document.getElementById("placesList");

    try {

        const response = await fetch(
            "http://localhost:3000/api/food-facilities"
        );

        if (!response.ok) {
            throw new Error("API connection failed");
        }

        const data = await response.json();

        if (!data.features || !Array.isArray(data.features)) {
            throw new Error("Invalid GeoJSON response");
        }

        allFacilities = data.features.filter(facility => {
            return facility.geometry &&
                facility.geometry.coordinates &&
                facility.geometry.coordinates.length >= 2;
        });

        updateDashboard(allFacilities);

        displayMarkers(allFacilities);
        displayPlaces(allFacilities);

        console.log(
            "Melody Bites loaded:",
            allFacilities.length,
            "food facilities"
        );

    } catch (error) {

        console.error("Food facilities loading error:", error);

        placesList.innerHTML = `
            <div class="empty-message">
                <span style="font-size:28px">⚠️</span>
                <p>Unable to load food places.</p>
                <p>Make sure your backend server is running.</p>
            </div>
        `;

        document.getElementById("resultCount").textContent =
            "Connection error";
    }
}


// 10. MAP CONTROLS

L.control.layers(
    {
        "Street Map": osm
    },
    {},
    {
        collapsed: true
    }
).addTo(map);

L.control.scale({
    imperial: false
}).addTo(map);


// 11. START THE APPLICATION

loadFoodFacilities();
