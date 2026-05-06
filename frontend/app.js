const { createContext } = require("react");

const destinations = [];
let map = null;
let markerGroup = [];
let routeLine = null;
let pathLine = null;

function initMap() {
  map = new naver.maps.Map(document.getElementById("map"), {
    center: new naver.maps.LatLng(37.5665, 126.978),
    zoom: 12,
    zoomControl,
    mapTypeControl,
  });
  loadSampleDestinations();
  attachUiEvents();
}

// 네이버 API가 이 함수를 찾을 수 있게 전역으로 등록
window.initMap = initMap;

function addDestination(place) {
  destinations.push(place);
  updateMap();
}

function removeDestination(index) {
  markerGroup.setMap(null);
  markerGroup.length = 0;
}

function updateMap() {
  markerGroup.forEach((marker) => {
    marker.setMap(null);
  });
  markerGroup = [];
  if (routeLine) routeLine.setMap(null);
  routeLine = null;
  if (pathLine) pathLine.setMap(null);
  pathLine = null;
  destinations.forEach((place, index) => {
    const marker = new naver.maps.Marker({
      map: map,
      position: new naver.maps.LatLng(place.lat, place.lng),
      title: place.name,
    });
    markerGroup.push(marker);
  });
  drawStarLine();
  updateDestinationList();
  updateRouteSelectors();
  fitMapBounds();
}

function drawStarLine() {
  if (destinations.length < 2) return;
  const path = destinations.map((place) => {
    return new naver.maps.LatLng(place.lat, place.lng);
  });
  routeLine = new naver.maps.Polyline({
    map: map,
    path: path,
    strokeColor: "#ff5a5f",
    strokeOpacity: 0.8,
    strokeWeight: 6,
    strokeStyle: "shortdash",
  });
}

function updateDestinationList() {
  const list = document.getElementById("destinationList");
  list.innerHTML = "";
  destinations.forEach((place, index) => {
    const li = document.createElement("li");
    li.innerHTML = `${index + 1}, ${place.name}`;
    list.appendChild(li);
    const btn = document.createElement("button");
    btn.textContent = "삭제";
    btn.addEventListener("click", () => {
      removeDestination(index);
    });
    li.appendChild(btn);
  });
}

function updateRouteSelectors() {
  const startSelect = document.getElementById("startSelect");
  const endSelect = document.getElementById("endSelect");
  startSelect.innerHTML = "";
  endSelect.innerHTML = "";

  destinations.forEach((place, index) => {
    const startOption = document.createElement("option");
    startOption.value = index;
    startOption.textContent = place.name;

    const endOption = document.createElement("option");
    endOption.value = index;
    endOption.textContent = place.name;

    startSelect.appendChild(startOption);
    endSelect.appendChild(endOption);
  });
}
