@echo off
echo =======================================
echo LM Studio WebUI 시작 중...
echo =======================================
echo.

REM 가상환경 확인 및 활성화
if not exist "venv" (
    echo 가상환경이 없습니다. 가상환경을 생성합니다...
    python -m venv venv
    if errorlevel 1 (
        echo 가상환경 생성 실패. Python이 설치되어 있는지 확인하세요.
        pause
        exit /b 1
    )
)

echo 가상환경 활성화 중...
call venv\Scripts\activate

REM 의존성 설치 확인
echo 의존성 설치 확인 중...
pip install -r requirements.txt

REM uploads 디렉토리 생성
if not exist "static\uploads" (
    echo uploads 디렉토리 생성 중...
    mkdir static\uploads
)

echo.
echo =======================================
echo Flask 서버 시작 중...
echo 브라우저에서 http://localhost:5000 을 열어주세요
echo 종료하려면 Ctrl+C를 눌러주세요
echo =======================================
echo.

python app.py

pause