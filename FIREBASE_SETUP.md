# Firebase 설정 가이드

## 1. Firebase 프로젝트 생성

1. [Firebase Console](https://console.firebase.google.com/)에 접속
2. "프로젝트 추가" 클릭
3. 프로젝트 이름 입력 (예: startup-manito)
4. Google Analytics는 선택사항 (비활성화 가능)
5. 프로젝트 만들기 완료

## 2. Firestore Database 설정

1. 왼쪽 메뉴에서 **"Firestore Database"** 선택
2. **"데이터베이스 만들기"** 클릭
3. 위치 선택: **asia-northeast3 (서울)** 권장
4. 보안 규칙 선택: **"테스트 모드에서 시작"** 선택
   - 나중에 프로덕션용 규칙으로 변경 가능
5. "사용 설정" 클릭

## 3. 웹 앱 추가 및 설정 복사

1. 프로젝트 개요 페이지로 이동
2. **"웹 앱 추가"** (</>  아이콘) 클릭
3. 앱 닉네임 입력 (예: startup-manito-web)
4. Firebase Hosting 설정은 건너뛰기
5. **앱 등록** 클릭

## 4. Firebase 설정 정보 복사

`firebaseConfig` 객체가 표시됩니다:

```javascript
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "startup-manito-xxxxx.firebaseapp.com",
  projectId: "startup-manito-xxxxx",
  storageBucket: "startup-manito-xxxxx.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:xxxxx"
};
```

## 5. .env.local 파일 업데이트

위 설정 정보를 `.env.local` 파일에 다음과 같이 입력:

```env
VITE_GEMINI_API_KEY=AIzaSyD2jx0IzFJfbcQqfhtnCyZpnIz6NWUMqxc

VITE_FIREBASE_API_KEY=AIza...
VITE_FIREBASE_AUTH_DOMAIN=startup-manito-xxxxx.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=startup-manito-xxxxx
VITE_FIREBASE_STORAGE_BUCKET=startup-manito-xxxxx.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:xxxxx
```

## 6. 보안 규칙 설정 (프로덕션 배포 전 필수!)

Firestore Database > 규칙 탭에서 다음과 같이 설정:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 모든 사용자가 rooms 컬렉션에 읽기/쓰기 가능
    match /rooms/{roomName} {
      allow read, write: if true;
    }
  }
}
```

⚠️ **보안 참고**: 현재는 모든 사용자가 접근 가능합니다. 프로덕션에서는 더 엄격한 규칙이 필요합니다.

## 7. 개발 서버 재시작

설정을 적용하려면 개발 서버를 재시작하세요:

```bash
npm run dev
```

## 완료! 🎉

이제 여러 사용자가 같은 방에 실시간으로 접속하여 함께 마니또 게임을 즐길 수 있습니다!
