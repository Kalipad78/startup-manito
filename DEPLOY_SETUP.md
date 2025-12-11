# GitHub Actions 자동 배포 설정 가이드

GitHub에 코드를 push하면 자동으로 Firebase에 배포되도록 설정하는 방법입니다.

## 1단계: GitHub 저장소 생성

1. https://github.com/new 접속
2. Repository name: `startup-manito` (또는 원하는 이름)
3. Public/Private 선택
4. **"Create repository"** 클릭

## 2단계: Firebase Service Account 키 생성

1. Firebase Console 접속: https://console.firebase.google.com/project/startup-manito/settings/serviceaccounts/adminsdk
2. **"새 비공개 키 생성"** 클릭
3. JSON 파일이 다운로드됩니다 (절대 공개하지 마세요!)
4. 다운로드한 JSON 파일의 내용 전체를 복사

## 3단계: GitHub Secrets 설정

GitHub 저장소 페이지에서:

1. **Settings** 탭 클릭
2. 왼쪽 메뉴에서 **Secrets and variables** > **Actions** 클릭
3. **New repository secret** 클릭

다음 Secret들을 하나씩 추가:

### FIREBASE_SERVICE_ACCOUNT
- Name: `FIREBASE_SERVICE_ACCOUNT`
- Value: 2단계에서 복사한 JSON 파일 내용 전체 붙여넣기

### VITE_GEMINI_API_KEY
- Name: `VITE_GEMINI_API_KEY`
- Value: `AIzaSyD2jx0IzFJfbcQqfhtnCyZpnIz6NWUMqxc`

### VITE_FIREBASE_API_KEY
- Name: `VITE_FIREBASE_API_KEY`
- Value: `AIzaSyBLZdr3Ymxef-QBZ7nPYdP3n5mwjv_gtRY`

### VITE_FIREBASE_AUTH_DOMAIN
- Name: `VITE_FIREBASE_AUTH_DOMAIN`
- Value: `startup-manito.firebaseapp.com`

### VITE_FIREBASE_PROJECT_ID
- Name: `VITE_FIREBASE_PROJECT_ID`
- Value: `startup-manito`

### VITE_FIREBASE_STORAGE_BUCKET
- Name: `VITE_FIREBASE_STORAGE_BUCKET`
- Value: `startup-manito.firebasestorage.app`

### VITE_FIREBASE_MESSAGING_SENDER_ID
- Name: `VITE_FIREBASE_MESSAGING_SENDER_ID`
- Value: `764896079168`

### VITE_FIREBASE_APP_ID
- Name: `VITE_FIREBASE_APP_ID`
- Value: `1:764896079168:web:6a7d90dab5dc859d1a1ea5`

## 4단계: 로컬에서 GitHub에 Push

터미널에서 실행:

```bash
# Git 설정 (처음 한 번만)
git config user.name "Your Name"
git config user.email "your-email@example.com"

# 변경사항 커밋
git add .
git commit -m "Initial commit"

# GitHub 저장소 연결 (본인의 저장소 URL로 변경)
git remote add origin https://github.com/YOUR_USERNAME/startup-manito.git

# Push
git push -u origin main
```

## 완료! 🎉

이제부터 `main` 브랜치에 코드를 push할 때마다:
1. GitHub Actions가 자동으로 실행됩니다
2. 프로젝트를 빌드합니다
3. Firebase Hosting에 자동 배포됩니다

**배포 상황 확인:**
- GitHub 저장소의 **Actions** 탭에서 실시간 확인 가능

**배포 URL:**
- https://startup-manito.web.app

---

## 로컬에서 수동 배포 방법

자동 배포 대신 수동으로 배포하려면:

```bash
npm run build
firebase deploy --only hosting
```

## 코드 업데이트 후 배포 방법

```bash
git add .
git commit -m "Update: 변경 내용 설명"
git push
```

→ 자동으로 배포됩니다! (약 2-3분 소요)
