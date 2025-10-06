// Initialize the map
const map = L.map('map', {
    zoomControl: false
}).setView([-7.2575, 112.7521], 13); // Surabaya coordinates

// Add the OpenStreetMap tiles
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

// Store markers and locations
const markers = new Map();
const locations = [];
let isSidebarOpen = false;
let currentLocationMarker = null;

// Notification function
function showNotification(message, duration = 3000) {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.classList.add('show');

    setTimeout(() => {
        notification.classList.remove('show');
    }, duration);
}

// Function to add a marker
function addMarker(latlng, name = null, showPopup = true) {
    const locationName = name || `Location ${locations.length + 1}`;
    const location = {
        id: Date.now(),
        name: locationName,
        coords: { lat: latlng.lat, lng: latlng.lng }
    };

    const marker = L.marker(latlng).addTo(map);
    marker.bindPopup(`
                <div style="min-width: 150px;">
                    <b>${location.name}</b><br>
                    <small>Lat: ${latlng.lat.toFixed(5)}<br>
                    Lng: ${latlng.lng.toFixed(5)}</small>
                </div>
            `);

    if (showPopup) {
        marker.openPopup();
    }

    markers.set(location.id, marker);
    locations.push(location);

    updateLocationsList();
    showNotification('Location saved!');

    return location.id;
}

// Function to update locations list in sidebar
function updateLocationsList() {
    const locationList = document.getElementById('locationList');

    if (locations.length === 0) {
        locationList.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-map-marker-alt"></i>
                        <p>No saved locations yet.<br>Click on the map to add markers!</p>
                    </div>
                `;
        return;
    }

    locationList.innerHTML = '';

    locations.forEach(location => {
        const locationItem = document.createElement('div');
        locationItem.className = 'location-item';
        locationItem.innerHTML = `
                    <strong>${location.name}</strong>
                    <div class="location-coords">
                        Lat: ${location.coords.lat.toFixed(5)}<br>
                        Lng: ${location.coords.lng.toFixed(5)}
                    </div>
                    <i class="fas fa-trash delete-location" data-id="${location.id}"></i>
                `;

        // Click to view location
        locationItem.addEventListener('click', (e) => {
            if (!e.target.classList.contains('delete-location')) {
                map.setView([location.coords.lat, location.coords.lng], 16);
                const marker = markers.get(location.id);
                if (marker) {
                    marker.openPopup();
                }
                if (window.innerWidth <= 768) {
                    toggleSidebar();
                }
            }
        });

        locationList.appendChild(locationItem);
    });

    // Add delete event listeners
    document.querySelectorAll('.delete-location').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            deleteLocation(id);
        });
    });
}

// Function to delete a location
function deleteLocation(id) {
    const index = locations.findIndex(loc => loc.id === id);
    if (index !== -1) {
        const marker = markers.get(id);
        if (marker) {
            map.removeLayer(marker);
            markers.delete(id);
        }
        locations.splice(index, 1);
        updateLocationsList();
        showNotification('Location deleted');
    }
}

// Function to search location using Nominatim
async function searchLocation() {
    const searchInput = document.getElementById('searchInput');
    const searchIcon = document.getElementById('searchIcon');
    const query = searchInput.value.trim();

    if (!query) {
        showNotification('Please enter a location to search');
        return;
    }

    // Show loading state
    searchIcon.innerHTML = '<div class="loading"></div>';

    try {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`,
            {
                headers: {
                    'User-Agent': 'InteractiveMapsApp/1.0'
                }
            }
        );

        if (!response.ok) {
            throw new Error('Search failed');
        }

        const data = await response.json();

        if (data.length > 0) {
            const { lat, lon, display_name } = data[0];
            const latlng = { lat: parseFloat(lat), lng: parseFloat(lon) };

            map.setView([latlng.lat, latlng.lng], 15);
            addMarker(latlng, query, true);

            searchInput.value = '';
            showNotification('Location found!');
        } else {
            showNotification('Location not found. Try a different search.');
        }
    } catch (error) {
        console.error('Error searching location:', error);
        showNotification('Search error. Please try again.');
    } finally {
        // Restore search icon
        searchIcon.innerHTML = '<i class="fas fa-search"></i>';
    }
}

// Toggle sidebar function
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('active');
    isSidebarOpen = !isSidebarOpen;
}

// Custom zoom controls
function zoomIn() {
    map.zoomIn();
}

function zoomOut() {
    map.zoomOut();
}

// Get current location
function getCurrentLocation() {
    const btn = document.getElementById('getCurrentLocationBtn');

    if (!navigator.geolocation) {
        showNotification('Geolocation is not supported by your browser');
        return;
    }

    // Show loading state
    btn.innerHTML = '<div class="loading"></div>';

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            const latlng = { lat: latitude, lng: longitude };

            // Remove previous current location marker if exists
            if (currentLocationMarker) {
                map.removeLayer(currentLocationMarker);
            }

            // Add blue marker for current location
            const blueIcon = L.icon({
                iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNSIgaGVpZ2h0PSI0MSIgdmlld0JveD0iMCAwIDI1IDQxIj48cGF0aCBmaWxsPSIjNDI4NWY0IiBkPSJNMTIuNSAwQzUuNiAwIDAgNS42IDAgMTIuNWMwIDguMiAxMi41IDI4LjUgMTIuNSAyOC41UzI1IDIwLjcgMjUgMTIuNUMyNSA1LjYgMTkuNCAwIDEyLjUgMHptMCAxNy41Yy0yLjggMC01LTIuMi01LTVzMi4yLTUgNS01IDUgMi4yIDUgNS0yLjIgNS01IDV6Ii8+PC9zdmc+',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34]
            });

            currentLocationMarker = L.marker(latlng, { icon: blueIcon }).addTo(map);
            currentLocationMarker.bindPopup('<b>You are here!</b>').openPopup();

            map.setView([latitude, longitude], 16);
            showNotification('Current location found!');

            // Restore icon
            btn.innerHTML = '<i class="fas fa-location-crosshairs"></i>';
        },
        (error) => {
            console.error('Error getting location:', error);
            let message = 'Unable to get your location.';

            if (error.code === error.PERMISSION_DENIED) {
                message = 'Location permission denied. Please enable location access.';
            } else if (error.code === error.POSITION_UNAVAILABLE) {
                message = 'Location information unavailable.';
            } else if (error.code === error.TIMEOUT) {
                message = 'Location request timed out.';
            }

            showNotification(message, 4000);
            btn.innerHTML = '<i class="fas fa-location-crosshairs"></i>';
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
}

// Event Listeners
document.getElementById('menuIcon').addEventListener('click', toggleSidebar);
document.getElementById('closeSidebar').addEventListener('click', toggleSidebar);
document.getElementById('searchIcon').addEventListener('click', searchLocation);
document.getElementById('searchInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchLocation();
    }
});
document.getElementById('zoomInBtn').addEventListener('click', zoomIn);
document.getElementById('zoomOutBtn').addEventListener('click', zoomOut);
document.getElementById('getCurrentLocationBtn').addEventListener('click', getCurrentLocation);

// Add click event to map for adding markers
map.on('click', (e) => {
    addMarker(e.latlng);
});

// Add scale control
L.control.scale({ position: 'bottomleft' }).addTo(map);

// Close sidebar when clicking outside on mobile
document.getElementById('map').addEventListener('click', () => {
    if (isSidebarOpen && window.innerWidth <= 768) {
        toggleSidebar();
    }
});