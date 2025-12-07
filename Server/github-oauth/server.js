// server.js
import express from "express";
import axios from "axios";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// 환경 변수 로드
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// CORS 설정
const allowedOrigins = [
  "http://localhost:5173",
  process.env.FRONTEND_URL // 배포된 프론트엔드 URL
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

app.use(express.json());

// GitHub OAuth 설정 (환경 변수 사용)
const CLIENT_ID = process.env.GITHUB_CLIENT_ID || "Ov23liJACPIsy3S0wjp4";
const CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET || "4dfd0166a32e12f3b957167ee2c8cfda4cf70f83";

// 퀴즈 랭킹 파일 경로
const RANKINGS_FILE = path.join(__dirname, "quiz_rankings.json");
// 퀴즈 문제 파일 경로
const QUESTIONS_FILE = path.join(__dirname, "quiz_questions.json");

// 기본 퀴즈 문제
const DEFAULT_QUESTIONS = [
  { id: 1, question: "물의 화학식은 무엇인가요?", options: ["CO₂", "H₂O", "NaCl", "O₂"], correct: 1, explanation: "물은 수소 2개와 산소 1개로 이루어진 H₂O입니다." },
  { id: 2, question: "지구에서 가장 풍부한 기체는?", options: ["산소", "이산화탄소", "질소", "수소"], correct: 2, explanation: "대기의 약 78%는 질소(N₂)로 이루어져 있습니다." },
  { id: 3, question: "빛의 속도는 초당 약 몇 km인가요?", options: ["30만 km", "15만 km", "100만 km", "3만 km"], correct: 0, explanation: "빛의 속도는 초당 약 30만 km (299,792 km/s)입니다." },
  { id: 4, question: "인체에서 가장 큰 장기는?", options: ["심장", "간", "폐", "피부"], correct: 3, explanation: "피부는 면적이 약 2㎡로 인체에서 가장 큰 장기입니다." },
  { id: 5, question: "원자의 중심에 있는 것은?", options: ["전자", "핵", "중성자만", "양성자만"], correct: 1, explanation: "원자의 중심에는 양성자와 중성자로 이루어진 핵이 있습니다." },
];

// 랭킹 데이터 읽기
const readRankings = () => {
  try {
    if (fs.existsSync(RANKINGS_FILE)) {
      const data = fs.readFileSync(RANKINGS_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading rankings:", err);
  }
  return [];
};

// 랭킹 데이터 저장
const saveRankings = (rankings) => {
  try {
    fs.writeFileSync(RANKINGS_FILE, JSON.stringify(rankings, null, 2));
  } catch (err) {
    console.error("Error saving rankings:", err);
  }
};

// 퀴즈 문제 읽기
const readQuestions = () => {
  try {
    if (fs.existsSync(QUESTIONS_FILE)) {
      const data = fs.readFileSync(QUESTIONS_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading questions:", err);
  }
  // 파일이 없으면 기본 문제 저장 후 반환
  saveQuestions(DEFAULT_QUESTIONS);
  return DEFAULT_QUESTIONS;
};

// 퀴즈 문제 저장
const saveQuestions = (questions) => {
  try {
    fs.writeFileSync(QUESTIONS_FILE, JSON.stringify(questions, null, 2));
  } catch (err) {
    console.error("Error saving questions:", err);
  }
};

// 노션 링크 파일 경로
const NOTION_FILE = path.join(__dirname, "notion_links.json");

// 노션 링크 읽기
const readNotionLinks = () => {
  try {
    if (fs.existsSync(NOTION_FILE)) {
      const data = fs.readFileSync(NOTION_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading notion links:", err);
  }
  return [];
};

// 노션 링크 저장
const saveNotionLinks = (links) => {
  try {
    fs.writeFileSync(NOTION_FILE, JSON.stringify(links, null, 2));
  } catch (err) {
    console.error("Error saving notion links:", err);
  }
};

// 1. GitHub 로그인 시작
app.get("/auth/github", (req, res) => {
  const redirectUri = "http://localhost:3000/auth/github/callback";
  res.redirect(
    `https://github.com/login/oauth/authorize?client_id=${CLIENT_ID}&redirect_uri=${redirectUri}&scope=user`
  );
});

// 2. GitHub OAuth callback
app.get("/auth/github/callback", async (req, res) => {
  const code = req.query.code;
  if (!code) return res.send("No code provided");

  try {
    // access_token 발급
    const tokenRes = await axios.post(
      "https://github.com/login/oauth/access_token",
      {
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code,
      },
      { headers: { Accept: "application/json" } }
    );

    const accessToken = tokenRes.data.access_token;

    // GitHub API로 사용자 정보 가져오기
    const userRes = await axios.get("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const user = {
      name: userRes.data.login,
      avatar: userRes.data.avatar_url,
    };

    // 프론트로 redirect
    res.redirect(
      `http://localhost:5173/login-success?name=${encodeURIComponent(user.name)}&avatar=${encodeURIComponent(user.avatar)}&token=${encodeURIComponent(accessToken)}`
    );
  } catch (err) {
    console.error(err);
    res.send("GitHub OAuth 실패");
  }
});

// 3. GitHub OAuth 토큰 해지 (로그아웃)
app.post("/auth/github/revoke", async (req, res) => {
  const { token } = req.body;
  if (!token) {
    return res.status(400).json({ message: "Access token not provided." });
  }

  try {
    await axios.delete(
      `https://api.github.com/applications/${CLIENT_ID}/grant`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Basic ${Buffer.from(
            `${CLIENT_ID}:${CLIENT_SECRET}`
          ).toString("base64")}`,
          "X-GitHub-Api-Version": "2022-11-28",
        },
        data: {
          access_token: token,
        },
      }
    );

    res.status(200).json({ message: "Token revoked successfully." });
  } catch (err) {
    console.error(
      "Token revocation error:",
      err.response?.data || err.message
    );
    res.status(500).json({ message: "Error revoking token." });
  }
});

// ========== 퀴즈 랭킹 API ==========

// 랭킹 조회
app.get("/api/quiz/rankings", (req, res) => {
  const rankings = readRankings();
  res.json(rankings);
});

// 랭킹 저장
app.post("/api/quiz/rankings", (req, res) => {
  const { name, avatar, score, total, percentage, date } = req.body;

  if (!name || score === undefined || total === undefined) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  const newEntry = {
    id: Date.now(),
    name,
    avatar: avatar || null,
    score,
    total,
    percentage: percentage || Math.round((score / total) * 100),
    date: date || new Date().toLocaleDateString("ko-KR"),
  };

  let rankings = readRankings();
  rankings.push(newEntry);

  // 점수 높은 순 정렬 후 상위 20개만 유지
  rankings.sort((a, b) => b.percentage - a.percentage);
  rankings = rankings.slice(0, 20);

  saveRankings(rankings);

  res.status(201).json({ message: "Ranking saved", entry: newEntry, rankings });
});

// 랭킹 초기화 (관리자용)
app.delete("/api/quiz/rankings", (req, res) => {
  saveRankings([]);
  res.json({ message: "Rankings cleared" });
});

// ========== 퀴즈 문제 API ==========

// 퀴즈 문제 전체 조회
app.get("/api/quiz/questions", (req, res) => {
  const questions = readQuestions();
  res.json(questions);
});

// 퀴즈 문제 추가
app.post("/api/quiz/questions", (req, res) => {
  const { question, options, correct, explanation } = req.body;

  if (!question || !options || correct === undefined) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  const questions = readQuestions();
  const newQuestion = {
    id: Date.now(),
    question,
    options,
    correct,
    explanation: explanation || "",
  };

  questions.push(newQuestion);
  saveQuestions(questions);

  res.status(201).json({ message: "Question added", question: newQuestion });
});

// 퀴즈 문제 수정
app.put("/api/quiz/questions/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const { question, options, correct, explanation } = req.body;

  let questions = readQuestions();
  const index = questions.findIndex(q => q.id === id);

  if (index === -1) {
    return res.status(404).json({ message: "Question not found" });
  }

  questions[index] = {
    ...questions[index],
    question: question || questions[index].question,
    options: options || questions[index].options,
    correct: correct !== undefined ? correct : questions[index].correct,
    explanation: explanation !== undefined ? explanation : questions[index].explanation,
  };

  saveQuestions(questions);
  res.json({ message: "Question updated", question: questions[index] });
});

// 퀴즈 문제 삭제
app.delete("/api/quiz/questions/:id", (req, res) => {
  const id = parseInt(req.params.id);
  let questions = readQuestions();

  const index = questions.findIndex(q => q.id === id);
  if (index === -1) {
    return res.status(404).json({ message: "Question not found" });
  }

  questions.splice(index, 1);
  saveQuestions(questions);

  res.json({ message: "Question deleted" });
});

// ========== 노션 링크 API ==========

// 노션 링크 조회
app.get("/api/notion/links", (req, res) => {
  const links = readNotionLinks();
  res.json(links);
});

// 노션 링크 추가
app.post("/api/notion/links", (req, res) => {
  const { url, title, description, author, avatar } = req.body;

  if (!url) {
    return res.status(400).json({ message: "URL is required" });
  }

  const links = readNotionLinks();
  const newLink = {
    id: Date.now(),
    url,
    title: title || "Untitled",
    description: description || "",
    author: author || "Anonymous",
    avatar: avatar || null,
    createdAt: new Date().toISOString(),
  };

  links.unshift(newLink); // 최신 링크가 맨 위에
  saveNotionLinks(links);

  res.status(201).json({ message: "Link added", link: newLink });
});

// 노션 링크 삭제
app.delete("/api/notion/links/:id", (req, res) => {
  const id = parseInt(req.params.id);
  let links = readNotionLinks();

  const index = links.findIndex(l => l.id === id);
  if (index === -1) {
    return res.status(404).json({ message: "Link not found" });
  }

  links.splice(index, 1);
  saveNotionLinks(links);

  res.json({ message: "Link deleted" });
});

app.listen(3000, () => console.log("Server running on http://localhost:3000"));
