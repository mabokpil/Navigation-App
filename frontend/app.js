// =====================
// 전역 변수
// =====================
const destinations = [];
let map = null;
let markerGroup = [];
let routeLine = null;
let pathLine = null;

// =====================
// 지도 초기화
// =====================
function initMap() {
  const container = document.getElementById("map");
  const options = {
    center: new kakao.maps.LatLng(37.5665, 126.978),
    level: 5,
  };
  map = new kakao.maps.Map(container, options);
  loadSampleDestinations();
  attachUiEvents();
}

function loadSampleDestinations() {
  addDestination({ name: "경복궁", lat: 37.579617, lng: 126.977041 });
  addDestination({ name: "명동", lat: 37.56038, lng: 126.98684 });
  addDestination({ name: "N서울타워", lat: 37.551169, lng: 126.988227 });
}

// =====================
// 데이터 관리
// =====================
function addDestination(place) {
  destinations.push(place);
  updateMap();
}

function removeDestination(index) {
  destinations.splice(index, 1);
  updateMap();
}

// =====================
// 지도 업데이트
// =====================
function updateMap() {
  // 기존 마커 제거
  markerGroup.forEach((marker) => {
    marker.setMap(null);
  });
  markerGroup = [];

  // 기존 선 제거
  if (routeLine) {
    routeLine.setMap(null);
    routeLine = null;
  }
  if (pathLine) {
    pathLine.setMap(null);
    pathLine = null;
  }

  // 새 마커 그리기
  destinations.forEach((place, index) => {
    const marker = new kakao.maps.Marker({
      map: map,
      position: new kakao.maps.LatLng(place.lat, place.lng),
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
    return new kakao.maps.LatLng(place.lat, place.lng);
  });
  routeLine = new kakao.maps.Polyline({
    map: map,
    path: path,
    strokeWeight: 6,
    strokeColor: "#ff5a5f",
    strokeOpacity: 0.8,
    strokeStyle: "shortdot",
  });
}

function updateDestinationList() {
  const list = document.getElementById("destinationList");
  list.innerHTML = "";
  destinations.forEach((place, index) => {
    const li = document.createElement("li");
    li.className = "destination-item";
    li.innerHTML = `${index + 1}. ${place.name}`;
    const btn = document.createElement("button");
    btn.textContent = "삭제";
    btn.addEventListener("click", () => {
      removeDestination(index);
    });
    li.appendChild(btn);
    list.appendChild(li);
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

function fitMapBounds() {
  if (destinations.length === 0) return;
  const bounds = new kakao.maps.LatLngBounds();
  destinations.forEach((place) => {
    bounds.extend(new kakao.maps.LatLng(place.lat, place.lng));
  });
  map.setBounds(bounds);
}

// =====================
// 이벤트
// =====================
function attachUiEvents() {
  document.getElementById("addPlaceBtn").addEventListener("click", () => {
    const ps = new kakao.maps.services.Places();
    const name = document.getElementById("placeName").value;
    const lat = parseFloat(document.getElementById("latitude").value);
    const lng = parseFloat(document.getElementById("longitude").value);
    if (!name || isNaN(lat) || isNaN(lng)) {
      showMessage("장소 이름과 좌표를 입력해주세요.");
      return;
    }
    document.getElementById("placeName").addEventListener("input", (e) => {
      const keyword = e.target.value;
      if (!keyword) return;

      ps.keywordSearch(keyword, (result, status) => {
        if (status === kakao.maps.services.Status.OK) {
          // 결과 목록 표시
          showSearchResults(result);
        }
      });
    });
    addDestination({ name, lat, lng });
    document.getElementById("placeName").value = "";
    document.getElementById("latitude").value = "";
    document.getElementById("longitude").value = "";
  });

  document.getElementById("clearAllBtn").addEventListener("click", () => {
    destinations.length = 0;
    updateMap();
  });

  document.getElementById("searchRouteBtn").addEventListener("click", () => {
    searchTransitRoute();
  });
}

// =====================
// 메시지
// =====================
function showMessage(text) {
  document.getElementById("routeInfo").textContent = text;
}

// =====================
// API 호출
// =====================
async function searchTransitRoute() {
  if (destinations.length < 2) {
    showMessage("도착지를 입력해주세요.");
    return;
  }
  const startIndex = parseInt(document.getElementById("startSelect").value, 10);
  const endIndex = parseInt(document.getElementById("endSelect").value, 10);
  if (startIndex === endIndex) {
    showMessage("출발지와 도착지가 같아요.");
    return;
  }
  const start = destinations[startIndex];
  const end = destinations[endIndex];
  showMessage("대중교통 길찾기를 호출 중입니다...");
  try {
    const response = await fetch(
      `/api/route?startLat=${start.lat}&startLng=${start.lng}&endLat=${end.lat}&endLng=${end.lng}`,
    );
    const data = await response.json();
    if (!data.path) {
      showMessage("경로가 존재하지 않습니다.");
      return;
    }
    drawRoutePath(data.path);
    showMessage(
      `예상 소요시간: ${data.summary.duration}분, 거리: ${data.summary.distance}km`,
    );
  } catch (error) {
    console.error(error);
    showMessage("에러가 발생했습니다.");
  }
}

function drawRoutePath(path) {
  if (pathLine) pathLine.setMap(null);
  const latLngs = path.map((point) => {
    return new kakao.maps.LatLng(point.lat, point.lng);
  });
  pathLine = new kakao.maps.Polyline({
    map: map,
    path: latLngs,
    strokeWeight: 8,
    strokeColor: "#3a9fff",
    strokeOpacity: 0.9,
  });
  fitMapBounds();
}
function showSearchResults(results) {
  const box = document.getElementById("searchResults");
  box.innerHTML = "";

  results.slice(0, 5).forEach((place) => {
    const item = document.createElement("div");
    item.textContent = place.place_name;
    item.addEventListener("click", () => {
      // 클릭하면 자동으로 장소 추가
      addDestination({
        name: place.place_name,
        lat: parseFloat(place.x),
        lng: parseFloat(place.y),
      });
      box.innerHTML = "";
      document.getElementById("placeName").value = "";
    });
    box.appendChild(item);
  });
}
window.addEventListener("load", () => {
  kakao.maps.load(initMap);
});
