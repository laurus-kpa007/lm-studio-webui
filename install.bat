@echo off
echo =======================================
echo LM Studio WebUI 설치 스크립트
echo =======================================
echo.

REM Python 설치 확인
python --version >nul 2>&1
if errorlevel 1 (
    echo Python이 설치되어 있지 않습니다.
    echo https://python.org 에서 Python 3.8 이상을 설치해주세요.
    pause
    exit /b 1
)

echo Python이 확인되었습니다.
python --version

REM 가상환경 생성
echo.
echo 가상환경을 생성합니다...
python -m venv venv
if errorlevel 1 (
    echo 가상환경 생성에 실패했습니다.
    pause
    exit /b 1
)

REM 가상환경 활성화
echo 가상환경을 활성화합니다...
call venv\Scripts\activate

REM pip 업그레이드
echo pip를 최신 버전으로 업그레이드합니다...
python -m pip install --upgrade pip

REM 의존성 설치
echo.
echo 필요한 패키지들을 설치합니다...
pip install -r requirements.txt
if errorlevel 1 (
    echo 패키지 설치에 실패했습니다.
    pause
    exit /b 1
)

REM 디렉토리 생성
echo.
echo 필요한 디렉토리를 생성합니다...
if not exist "static\uploads" mkdir static\uploads
if not exist "static\images" mkdir static\images

echo.
echo =======================================
echo 설치가 완료되었습니다!
echo =======================================
echo.
echo 사용 방법:
echo 1. LM Studio를 실행하고 서버를 시작하세요 (포트: 1234)
echo 2. start.bat 파일을 실행하거나 'python app.py' 명령을 실행하세요
echo 3. 브라우저에서 http://localhost:5000 을 열어주세요
echo.
echo 문제가 발생하면 README.md 파일을 참조하세요.
echo.
pause