# LM Studio WebUI - 다중 LLM 채팅 인터페이스

![Python](https://img.shields.io/badge/Python-3.8+-blue.svg)
![Flask](https://img.shields.io/badge/Flask-2.3.3-green.svg)
![License](https://img.shields.io/badge/License-MIT-yellow.svg)

LM Studio를 활용한 웹 기반 다중 LLM 채팅 인터페이스입니다. 여러 LLM 모델을 선택하여 대화하고, 이미지를 분석하며, 실시간 스트리밍과 추론 과정을 확인할 수 있습니다.

## 🌟 주요 기능

- **다중 LLM 지원**: LM Studio에서 로드된 여러 모델 중 선택하여 대화
- **멀티모달 지원**: 이미지 업로드 및 분석 기능
- **실시간 스트리밍**: 실시간으로 AI 응답 확인
- **추론 과정 표시**: AI의 사고 과정을 시각적으로 표시
- **직관적인 UI**: 모던하고 사용하기 쉬운 웹 인터페이스
- **반응형 디자인**: 데스크톱과 모바일에서 모두 사용 가능

## 📋 요구사항

### 시스템 요구사항
- Python 3.8 이상
- LM Studio (실행 중이어야 함)
- 최소 8GB RAM (추천: 16GB 이상)

### 지원되는 이미지 형식
- PNG, JPG, JPEG, GIF, BMP, WEBP

## 🚀 설치 및 실행

### 1단계: LM Studio 설정

1. [LM Studio](https://lmstudio.ai/) 다운로드 및 설치
2. LM Studio 실행 후 원하는 모델 다운로드
3. "Local Server" 탭에서 서버 시작:
   - Port: `1234` (기본값)
   - Host: `localhost`
   - CORS 활성화

### 2단계: 프로젝트 설치

```bash
# 프로젝트 클론 또는 다운로드
cd lm-studio-webui

# 가상 환경 생성 (권장)
python -m venv venv

# 가상 환경 활성화
# Windows:
venv\\Scripts\\activate
# macOS/Linux:
source venv/bin/activate

# 의존성 설치
pip install -r requirements.txt
```

### 3단계: 환경 설정

`.env` 파일을 확인하고 필요시 수정:

```env
LM_STUDIO_HOST=localhost
LM_STUDIO_PORT=1234
FLASK_HOST=localhost
FLASK_PORT=5000
FLASK_DEBUG=True
UPLOAD_FOLDER=static/uploads
MAX_CONTENT_LENGTH=16777216
```

### 4단계: 애플리케이션 실행

```bash
python app.py
```

웹 브라우저에서 `http://localhost:5000` 접속

## 📖 사용법

### 기본 채팅
1. 좌측 상단에서 사용할 LLM 모델 선택
2. 하단 입력창에 메시지 입력
3. Enter 키 또는 전송 버튼 클릭

### 이미지 분석
1. 📎 버튼 클릭하여 이미지 업로드
2. 이미지에 대한 질문이나 분석 요청 입력
3. 전송하여 AI의 이미지 분석 결과 확인

### 설정 조정
- **온도(Temperature)**: 0-2 범위에서 응답의 창의성 조절
- **최대 토큰 수**: 응답의 최대 길이 설정
- **스트리밍 모드**: 실시간 응답 확인 여부
- **추론 과정 표시**: AI의 사고 과정 표시 여부

## 🔧 고급 설정

### 포트 변경
LM Studio 포트가 1234가 아닌 경우 `.env` 파일 수정:
```env
LM_STUDIO_PORT=your_port_number
```

### 업로드 제한 변경
이미지 업로드 크기 제한 변경:
```env
MAX_CONTENT_LENGTH=33554432  # 32MB
```

### 디버그 모드 해제
프로덕션 환경에서는 디버그 모드 해제:
```env
FLASK_DEBUG=False
```

## 🛠️ 프로젝트 구조

```
lm-studio-webui/
│
├── app.py                 # Flask 메인 애플리케이션
├── requirements.txt       # Python 의존성
├── .env                  # 환경 변수 설정
├── README.md             # 프로젝트 문서
│
├── templates/
│   └── index.html        # 메인 HTML 템플릿
│
└── static/
    ├── css/
    │   └── style.css     # 스타일시트
    ├── js/
    │   └── app.js        # 클라이언트 JavaScript
    ├── images/           # 정적 이미지 파일
    └── uploads/          # 업로드된 이미지 저장소
```

## 🔌 API 엔드포인트

### GET /api/models
사용 가능한 LLM 모델 목록 반환

### POST /api/chat
채팅 메시지 전송 (스트리밍/일반 모드)

### POST /api/upload
이미지 파일 업로드

### POST /api/analyze_image
업로드된 이미지 분석

## 🐛 문제해결

### LM Studio 연결 실패
- LM Studio가 실행 중인지 확인
- 포트 번호 확인 (기본: 1234)
- 방화벽 설정 확인

### 이미지 업로드 실패
- 지원되는 이미지 형식인지 확인
- 파일 크기 제한 확인 (기본: 16MB)
- 업로드 폴더 권한 확인

### 스트리밍 응답이 느린 경우
- 모델 크기와 시스템 사양 확인
- GPU 사용 설정 확인 (LM Studio에서)
- 네트워크 연결 상태 확인

## 🤝 기여하기

1. 이 저장소를 포크
2. 기능 브랜치 생성 (`git checkout -b feature/amazing-feature`)
3. 변경사항 커밋 (`git commit -m 'Add amazing feature'`)
4. 브랜치에 푸시 (`git push origin feature/amazing-feature`)
5. Pull Request 생성

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 있습니다. 자세한 내용은 `LICENSE` 파일을 참조하세요.

## 🙏 감사의 말

- [LM Studio](https://lmstudio.ai/) - 로컬 LLM 실행 플랫폼
- [Flask](https://flask.palletsprojects.com/) - Python 웹 프레임워크
- [Font Awesome](https://fontawesome.com/) - 아이콘 라이브러리

## 📞 지원

문제가 발생하거나 기능 요청이 있으시면 이슈를 생성해 주세요.

---

**즐거운 AI 채팅 되세요! 🚀**