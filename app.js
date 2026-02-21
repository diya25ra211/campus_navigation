/* ======================================================
   CampusNav — Application Logic
   GPS tracking, Leaflet map, routing, search & navigation
   ====================================================== */

// ── Campus Data ──────────────────────────────────────
// Sample campus — replace coordinates with your real campus
const CAMPUS_CENTER = [10.0261, 76.3125]; // Kochi area sample
const CAMPUS_ZOOM = 17;

const BUILDINGS = [
    { id: 1, name: 'Main Academic Block', category: 'academic', emoji: '🏛️', lat: 10.0265, lng: 76.3130, description: 'Central academic building with lecture halls, faculty offices, and the main auditorium. Houses departments of Computer Science, Electronics, and Mathematics.', hours: '8:00 AM – 6:00 PM', floors: 4 },
    { id: 2, name: 'Science & Research Lab', category: 'academic', emoji: '🔬', lat: 10.0270, lng: 76.3120, description: 'State-of-the-art research laboratories for physics, chemistry, and biotechnology. Includes advanced instrumentation rooms.', hours: '9:00 AM – 8:00 PM', floors: 3 },
    { id: 3, name: 'Central Library', category: 'academic', emoji: '📚', lat: 10.0258, lng: 76.3118, description: 'Three-story library with over 50,000 volumes, digital resource center, reading rooms, and group study areas.', hours: '7:00 AM – 10:00 PM', floors: 3 },
    { id: 4, name: 'Innovation Hub', category: 'academic', emoji: '💡', lat: 10.0262, lng: 76.3140, description: 'Startup incubation center and maker space with 3D printers, electronics workbenches, and collaborative areas.', hours: '8:00 AM – 9:00 PM', floors: 2 },
    { id: 5, name: 'Administration Office', category: 'facility', emoji: '🏢', lat: 10.0255, lng: 76.3132, description: 'Campus administration, admissions office, exam cell, and student affairs. All official documents and clearances.', hours: '9:00 AM – 5:00 PM', floors: 2 },
    { id: 6, name: 'Student Cafeteria', category: 'facility', emoji: '🍽️', lat: 10.0268, lng: 76.3138, description: 'Main dining hall serving breakfast, lunch, and dinner. Features multiple food counters and a juice bar.', hours: '7:30 AM – 9:00 PM', floors: 1 },
    { id: 7, name: 'Health Center', category: 'facility', emoji: '🏥', lat: 10.0253, lng: 76.3122, description: 'Campus medical facility with a doctor on call, first aid, pharmacy, and counseling services.', hours: '24/7', floors: 1 },
    { id: 8, name: 'Parking Complex', category: 'facility', emoji: '🅿️', lat: 10.0250, lng: 76.3135, description: 'Multi-level parking with spaces for cars, bikes, and electric vehicle charging stations.', hours: '24/7', floors: 2 },
    { id: 9, name: 'Sports Complex', category: 'recreation', emoji: '🏟️', lat: 10.0275, lng: 76.3128, description: 'Indoor sports facility with basketball court, badminton courts, table tennis, and a fitness center.', hours: '6:00 AM – 9:00 PM', floors: 2 },
    { id: 10, name: 'Open Air Theatre', category: 'recreation', emoji: '🎭', lat: 10.0272, lng: 76.3142, description: 'Amphitheater for cultural events, movie screenings, and campus gatherings. Seats 500.', hours: 'Event-based', floors: 1 },
    { id: 11, name: 'Central Garden', category: 'recreation', emoji: '🌳', lat: 10.0260, lng: 76.3125, description: 'Landscaped garden with walking paths, benches, and a small pond. Perfect for relaxation between classes.', hours: 'Always open', floors: 0 },
    { id: 12, name: 'Boys Hostel', category: 'housing', emoji: '🏠', lat: 10.0248, lng: 76.3115, description: 'Residential hostel for male students with single and shared rooms, common room, and laundry facilities.', hours: '24/7', floors: 4 },
    { id: 13, name: 'Girls Hostel', category: 'housing', emoji: '🏡', lat: 10.0248, lng: 76.3142, description: 'Residential hostel for female students with furnished rooms, study hall, and recreation area.', hours: '24/7', floors: 4 },
    { id: 14, name: 'Workshop & Garage', category: 'facility', emoji: '🔧', lat: 10.0278, lng: 76.3115, description: 'Mechanical and electrical workshop for practical sessions. Includes CNC machines and welding units.', hours: '8:00 AM – 5:00 PM', floors: 1 },
    { id: 15, name: 'Seminar Hall', category: 'academic', emoji: '🎓', lat: 10.0265, lng: 76.3148, description: 'Air-conditioned seminar hall equipped with projector, PA system, and seating for 200.', hours: '8:00 AM – 7:00 PM', floors: 1 },
];

// ── State ────────────────────────────────────────────
let map, userMarker, userAccuracyCircle, routingControl;
let userLatLng = null;
let gpsWatchId = null;
let selectedBuilding = null;
let activeCategory = 'all';
let markers = {};

// ── DOM Elements ────────────────────────────────────
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const searchInput = $('#searchInput');
const clearSearch = $('#clearSearch');
const buildingList = $('#buildingList');
const detailPanel = $('#detailPanel');
const directionsPanel = $('#directionsPanel');
const gpsStatus = $('#gpsStatus');
const gpsStatusText = $('#gpsStatusText');
const locateBtn = $('#locateBtn');
const sidebarToggle = $('#sidebarToggle');
const sidebar = $('#sidebar');
const sidebarOverlay = $('#sidebarOverlay');

// ── Initialize Map ──────────────────────────────────
function initMap() {
    map = L.map('map', {
        center: CAMPUS_CENTER,
        zoom: CAMPUS_ZOOM,
        zoomControl: false,
        attributionControl: true,
    });

    // OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 20,
    }).addTo(map);

    // Add building markers
    BUILDINGS.forEach(b => {
        const icon = L.divIcon({
            className: '',
            html: `<div class="custom-marker ${b.category}"><span class="marker-emoji">${b.emoji}</span></div>`,
            iconSize: [32, 32],
            iconAnchor: [16, 32],
            popupAnchor: [0, -34],
        });

        const marker = L.marker([b.lat, b.lng], { icon }).addTo(map);

        marker.bindPopup(`
            <div class="popup-title">${b.name}</div>
            <div class="popup-category">${b.category}</div>
            <button class="popup-nav-btn" onclick="navigateToBuilding(${b.id})">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
                Navigate Here
            </button>
        `, { closeButton: true, minWidth: 160 });

        marker.on('click', () => showBuildingDetail(b));
        markers[b.id] = marker;
    });

    // Map click to deselect
    map.on('click', () => {
        if (!directionsPanel.classList.contains('hidden')) return;
        deselectBuilding();
    });
}

// ── GPS Tracking ───────────────────────────────────
function startGPS() {
    if (!navigator.geolocation) {
        showGPSStatus('GPS not supported', true);
        return;
    }
    showGPSStatus('Acquiring GPS...', false);
    locateBtn.classList.add('active');

    gpsWatchId = navigator.geolocation.watchPosition(
        (pos) => {
            const { latitude, longitude, accuracy } = pos.coords;
            userLatLng = L.latLng(latitude, longitude);

            if (!userMarker) {
                // Create user marker
                const userIcon = L.divIcon({
                    className: '',
                    html: '<div class="user-marker"></div>',
                    iconSize: [18, 18],
                    iconAnchor: [9, 9],
                });
                userMarker = L.marker(userLatLng, { icon: userIcon, zIndexOffset: 1000 }).addTo(map);
                userAccuracyCircle = L.circle(userLatLng, {
                    radius: accuracy,
                    className: 'accuracy-circle',
                    fillOpacity: 0.08,
                    weight: 1,
                }).addTo(map);
                map.flyTo(userLatLng, 18, { duration: 1.5 });
            } else {
                userMarker.setLatLng(userLatLng);
                userAccuracyCircle.setLatLng(userLatLng);
                userAccuracyCircle.setRadius(accuracy);
            }

            const accDisplay = accuracy < 1000 ? `${Math.round(accuracy)}m` : `${(accuracy / 1000).toFixed(1)}km`;
            showGPSStatus(`GPS active · ±${accDisplay}`, false);
        },
        (err) => {
            console.warn('GPS error:', err.message);
            showGPSStatus('GPS unavailable', true);
            locateBtn.classList.remove('active');
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
}

function showGPSStatus(text, isError) {
    gpsStatus.classList.remove('hidden');
    gpsStatus.classList.toggle('error', isError);
    gpsStatusText.textContent = text;
}

// ── Search ─────────────────────────────────────────
function filterBuildings(query = '', category = 'all') {
    const q = query.toLowerCase().trim();
    let filtered = BUILDINGS;

    if (category !== 'all') {
        filtered = filtered.filter(b => b.category === category);
    }
    if (q) {
        filtered = filtered.filter(b =>
            b.name.toLowerCase().includes(q) ||
            b.category.toLowerCase().includes(q) ||
            b.description.toLowerCase().includes(q)
        );
    }
    renderBuildingList(filtered);
}

function renderBuildingList(buildings) {
    if (buildings.length === 0) {
        buildingList.innerHTML = `
            <div class="no-results">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
                <p>No buildings found</p>
            </div>`;
        return;
    }

    buildingList.innerHTML = buildings.map((b, i) => `
        <div class="building-card ${selectedBuilding && selectedBuilding.id === b.id ? 'active' : ''}"
             data-id="${b.id}" onclick="showBuildingDetail(BUILDINGS.find(x=>x.id===${b.id}))"
             style="animation-delay: ${i * 0.04}s; animation: fadeSlideIn 0.3s ease ${i * 0.04}s forwards; opacity: 0;">
            <div class="building-icon ${b.category}">${b.emoji}</div>
            <div class="building-info">
                <div class="building-name">${b.name}</div>
                <div class="building-category">${b.category}</div>
            </div>
            <svg class="building-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
        </div>
    `).join('');
}

// ── Building Detail ────────────────────────────────
function showBuildingDetail(building) {
    selectedBuilding = building;

    // Update detail panel
    $('#detailCategory').textContent = building.category;
    $('#detailCategory').className = `detail-category-badge ${building.category}`;
    $('#detailName').textContent = building.name;
    $('#detailDescription').textContent = building.description;
    $('#detailMeta').innerHTML = `
        <div class="meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
            <span>${building.hours}</span>
        </div>
        <div class="meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/></svg>
            <span>${building.floors > 0 ? building.floors + ' floor(s)' : 'Open area'}</span>
        </div>
        <div class="meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span>${building.lat.toFixed(5)}, ${building.lng.toFixed(5)}</span>
        </div>
    `;

    // Show panel
    detailPanel.classList.remove('hidden');
    directionsPanel.classList.add('hidden');

    // Highlight marker
    Object.values(markers).forEach(m => {
        const el = m.getElement();
        if (el) el.querySelector('.custom-marker')?.classList.remove('selected');
    });
    const markerEl = markers[building.id]?.getElement();
    if (markerEl) markerEl.querySelector('.custom-marker')?.classList.add('selected');

    // Fly to building
    map.flyTo([building.lat, building.lng], 18, { duration: 1 });

    // Update list highlight
    $$('.building-card').forEach(c => c.classList.toggle('active', parseInt(c.dataset.id) === building.id));

    // Close mobile sidebar
    closeMobileSidebar();
}

function deselectBuilding() {
    selectedBuilding = null;
    detailPanel.classList.add('hidden');
    Object.values(markers).forEach(m => {
        const el = m.getElement();
        if (el) el.querySelector('.custom-marker')?.classList.remove('selected');
    });
    $$('.building-card').forEach(c => c.classList.remove('active'));
}

// ── Routing / Directions ──────────────────────────
function navigateToBuilding(buildingId) {
    const building = BUILDINGS.find(b => b.id === buildingId);
    if (!building) return;

    // Close any popup
    map.closePopup();

    selectedBuilding = building;
    const destLatLng = L.latLng(building.lat, building.lng);

    // Determine start point
    let startLatLng, startName;
    if (userLatLng) {
        startLatLng = userLatLng;
        startName = 'Your Location';
    } else {
        // Use campus center as fallback
        startLatLng = L.latLng(CAMPUS_CENTER[0], CAMPUS_CENTER[1]);
        startName = 'Campus Center';
    }

    // Remove existing route
    if (routingControl) {
        map.removeControl(routingControl);
        routingControl = null;
    }

    // Create route
    routingControl = L.Routing.control({
        waypoints: [startLatLng, destLatLng],
        router: L.Routing.osrmv1({
            serviceUrl: 'https://router.project-osrm.org/route/v1',
            profile: 'foot',
        }),
        lineOptions: {
            styles: [
                { color: '#a855f7', weight: 6, opacity: 0.8 },
                { color: '#06b6d4', weight: 3, opacity: 0.6, dashArray: '10, 8' },
            ],
            addWaypoints: false,
        },
        createMarker: () => null, // We handle our own markers
        show: false,
        fitSelectedRoutes: true,
        routeWhileDragging: false,
    }).addTo(map);

    routingControl.on('routesfound', (e) => {
        const route = e.routes[0];
        const distKm = (route.summary.totalDistance / 1000).toFixed(1);
        const distDisplay = route.summary.totalDistance < 1000
            ? `${Math.round(route.summary.totalDistance)}m`
            : `${distKm} km`;
        const timeMin = Math.ceil(route.summary.totalTime / 60);
        const timeDisplay = timeMin < 60 ? `${timeMin} min` : `${Math.floor(timeMin / 60)}h ${timeMin % 60}m`;

        // Update directions panel
        $('#routeDistance').textContent = distDisplay;
        $('#routeTime').textContent = timeDisplay;
        $('#routeFrom').textContent = startName;
        $('#routeTo').textContent = building.name;

        // Render steps
        const stepsContainer = $('#routeSteps');
        if (route.instructions && route.instructions.length > 0) {
            stepsContainer.innerHTML = route.instructions.map((inst, i) => `
                <div class="step-item" style="animation-delay: ${i * 0.06}s">
                    <div class="step-number">${i + 1}</div>
                    <div>
                        <div class="step-text">${inst.text}</div>
                        <div class="step-distance">${inst.distance > 0 ? Math.round(inst.distance) + 'm' : ''}</div>
                    </div>
                </div>
            `).join('');
        } else {
            stepsContainer.innerHTML = `
                <div class="step-item" style="animation-delay: 0s">
                    <div class="step-number">1</div>
                    <div>
                        <div class="step-text">Head towards ${building.name}</div>
                        <div class="step-distance">${distDisplay}</div>
                    </div>
                </div>
                <div class="step-item" style="animation-delay: 0.06s">
                    <div class="step-number">2</div>
                    <div>
                        <div class="step-text">Arrive at your destination</div>
                    </div>
                </div>
            `;
        }
    });

    routingControl.on('routingerror', () => {
        $('#routeDistance').textContent = '--';
        $('#routeTime').textContent = '--';
        $('#routeSteps').innerHTML = `
            <div class="step-item" style="animation-delay: 0s">
                <div class="step-number">!</div>
                <div><div class="step-text" style="color:var(--accent-pink)">Could not calculate route. The routing server may be unavailable. Try again later.</div></div>
            </div>`;
    });

    // Show directions panel
    detailPanel.classList.add('hidden');
    directionsPanel.classList.remove('hidden');
}

function cancelRoute() {
    if (routingControl) {
        map.removeControl(routingControl);
        routingControl = null;
    }
    directionsPanel.classList.add('hidden');
    if (selectedBuilding) {
        showBuildingDetail(selectedBuilding);
    }
}

// ── Mobile Sidebar ─────────────────────────────────
function openMobileSidebar() {
    sidebar.classList.add('open');
    sidebarOverlay.classList.add('visible');
}

function closeMobileSidebar() {
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('visible');
}

// ── Event Listeners ────────────────────────────────
function bindEvents() {
    // Search
    searchInput.addEventListener('input', () => {
        const q = searchInput.value;
        clearSearch.style.display = q ? 'flex' : 'none';
        detailPanel.classList.add('hidden');
        directionsPanel.classList.add('hidden');
        filterBuildings(q, activeCategory);
    });

    clearSearch.addEventListener('click', () => {
        searchInput.value = '';
        clearSearch.style.display = 'none';
        filterBuildings('', activeCategory);
        searchInput.focus();
    });

    // Category filters
    $$('.cat-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            $$('.cat-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeCategory = btn.dataset.category;
            filterBuildings(searchInput.value, activeCategory);
        });
    });

    // Back button
    $('#backBtn').addEventListener('click', () => {
        deselectBuilding();
    });

    // Navigate button
    $('#navigateBtn').addEventListener('click', () => {
        if (selectedBuilding) navigateToBuilding(selectedBuilding.id);
    });

    // Cancel directions
    $('#cancelDirections').addEventListener('click', cancelRoute);

    // Locate me
    locateBtn.addEventListener('click', () => {
        if (gpsWatchId !== null) {
            // Already tracking — fly to position
            if (userLatLng) map.flyTo(userLatLng, 18, { duration: 1 });
        } else {
            startGPS();
        }
    });

    // Zoom controls
    $('#zoomInBtn').addEventListener('click', () => map.zoomIn());
    $('#zoomOutBtn').addEventListener('click', () => map.zoomOut());

    // Mobile sidebar
    sidebarToggle.addEventListener('click', () => {
        if (sidebar.classList.contains('open')) closeMobileSidebar();
        else openMobileSidebar();
    });
    sidebarOverlay.addEventListener('click', closeMobileSidebar);

    // Keyboard shortcut: Escape to close panels
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!directionsPanel.classList.contains('hidden')) cancelRoute();
            else if (!detailPanel.classList.contains('hidden')) deselectBuilding();
            closeMobileSidebar();
        }
    });
}

// ── Boot ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    initMap();
    bindEvents();
    filterBuildings();
    // Auto-start GPS
    startGPS();
});
