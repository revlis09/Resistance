# Resistance 🔬

전기전자 학습을 위한 웹 애플리케이션

## 📁 프로젝트 구조

```
resistance/
├── Resistance_Frontend/     # React 프론트엔드
├── Server/github-oauth/     # Node.js 백엔드 (OAuth, API)
└── Led_tester_springboot/   # Spring Boot 백엔드 (아두이노 연동)
```

## ✨ 주요 기능

### 🏠 대시보드
- GitHub OAuth 로그인
- 사용자 정보 표시

### 🎯 미션
- 아두이노 연동 측정 미션
- 미션 추가/삭제/실행

### 📝 노션
- 노션 링크 공유
- 모든 사용자 링크 공유

### 📚 퀴즈
- 과학 퀴즈 문제 풀이
- 문제 추가/관리
- 랭킹 시스템

## 🚀 시작하기

### 프론트엔드

```bash
cd Resistance_Frontend
npm install
npm run dev
```

### 백엔드 (Node.js)

```bash
cd Server/github-oauth
npm install

# .env 파일 생성 후
node server.js
```

### 백엔드 (Spring Boot)

```bash
cd Led_tester_springboot
./mvnw spring-boot:run
```

## ⚙️ 환경 변수

`Server/github-oauth/.env` 파일 생성:

```env
GITHUB_CLIENT_ID=your_client_id
GITHUB_CLIENT_SECRET=your_client_secret
```

## 🛠️ 기술 스택

### Frontend
- React
- Vite
- React Router
- Axios
- SweetAlert2

### Backend
- Node.js + Express
- Spring Boot (아두이노 연동)

## 📄 라이선스

MIT License
