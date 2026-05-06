const express = require("express");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "../frontend")));

app.listen(PORT, () => {
  console.log(`서버 실행 중: http://localhost:${PORT}`);
});

app.get("/api/route", async (req, res) => {
  const { startLat, startLng, endLat, endLng } = req.query;

  if (!startLat || !startLng || !endLat || !endLng) {
    return res.status(400).json({ error: "매개변수가 부족해요" });
  }
  try {
    // 카카오 Directions API 호출
    const url = `https://apis-navi.kakaomobility.com/v1/directions?origin=${startLng},${startLat}&destination=${endLng},${endLat}`;

    const response = await fetch(url, {
      headers: {
        Authorization: `KakaoAK ${process.env.KAKAO_REST_API_KEY}`, // REST API 키
      },
    });

    const json = await response.json();

    const route = json.routes?.[0];
    const path = [];

    route.sections.forEach((section) => {
      section.roads.forEach((road) => {
        const verts = road.vertexes;
        for (let i = 0; i < verts.length; i += 2) {
          path.push({ lat: verts[i + 1], lng: verts[i] });
        }
      });
    });

    const duration = route.summary.duration / 60; // 초 → 분
    const distance = route.summary.distance / 1000; // m → km

    res.json({
      summary: {
        duration: Math.round(duration),
        distance: distance.toFixed(1),
      },
      path,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "서버 에러" });
    // 데이터 파싱해서 res.json() 으로 반환
  }
});
