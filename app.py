import os
import json
import requests
import base64
from datetime import datetime
from flask import Flask, render_template, request, jsonify, Response, stream_with_context
from flask_cors import CORS
from PIL import Image
from dotenv import load_dotenv
import logging

load_dotenv()

app = Flask(__name__)
CORS(app)

app.config['UPLOAD_FOLDER'] = os.getenv('UPLOAD_FOLDER', 'static/uploads')
app.config['MAX_CONTENT_LENGTH'] = int(os.getenv('MAX_CONTENT_LENGTH', 16 * 1024 * 1024))

logging.basicConfig(level=logging.DEBUG)

class LMStudioClient:
    def __init__(self, host='localhost', port=2345):
        self.host = host
        self.port = port
        self.base_url = f"http://{host}:{port}"
        
    def get_models(self):
        try:
            response = requests.get(f"{self.base_url}/v1/models")
            if response.status_code == 200:
                return response.json()
            return {"data": [], "error": "LM Studio 서버에 연결할 수 없습니다."}
        except requests.exceptions.ConnectionError:
            return {"data": [], "error": "LM Studio가 실행되지 않거나 포트가 다릅니다."}
        except Exception as e:
            return {"data": [], "error": f"오류: {str(e)}"}
    
    def chat_completion(self, messages, model=None, stream=False, temperature=0.7, max_tokens=None):
        url = f"{self.base_url}/v1/chat/completions"
        
        data = {
            "messages": messages,
            "temperature": temperature,
            "stream": stream
        }
        
        if model:
            data["model"] = model
        if max_tokens:
            data["max_tokens"] = max_tokens
            
        try:
            response = requests.post(url, json=data, stream=stream)
            return response
        except Exception as e:
            return None

    def process_image(self, image_data, prompt, model=None):
        url = f"{self.base_url}/v1/chat/completions"
        
        messages = [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": prompt},
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:image/jpeg;base64,{image_data}"
                        }
                    }
                ]
            }
        ]
        
        data = {
            "model": model or "default",
            "messages": messages,
            "max_tokens": 1000
        }
        
        try:
            response = requests.post(url, json=data)
            return response
        except Exception as e:
            return None

lm_client = LMStudioClient(
    host=os.getenv('LM_STUDIO_HOST', 'localhost'),
    port=int(os.getenv('LM_STUDIO_PORT', 2345))
)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/models')
def get_models():
    models_data = lm_client.get_models()
    return jsonify(models_data)

@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.get_json()
    messages = data.get('messages', [])
    model = data.get('model')
    stream = data.get('stream', False)
    temperature = data.get('temperature', 0.7)
    max_tokens = data.get('max_tokens')
    
    if not stream:
        response = lm_client.chat_completion(messages, model, False, temperature, max_tokens)
        if response and response.status_code == 200:
            return jsonify(response.json())
        else:
            return jsonify({"error": "LM Studio API 호출 실패"}), 500
    else:
        def generate():
            response = lm_client.chat_completion(messages, model, True, temperature, max_tokens)
            if response and response.status_code == 200:
                for line in response.iter_lines():
                    if line:
                        decoded_line = line.decode('utf-8')
                        if decoded_line.startswith('data: '):
                            data_part = decoded_line[6:]
                            if data_part.strip() == '[DONE]':
                                break
                            try:
                                json_data = json.loads(data_part)
                                yield f"data: {json.dumps(json_data)}\n\n"
                            except json.JSONDecodeError:
                                continue
            else:
                yield f"data: {json.dumps({'error': 'API 호출 실패'})}\n\n"
        
        return Response(stream_with_context(generate()), 
                       content_type='text/event-stream',
                       headers={'Cache-Control': 'no-cache'})

@app.route('/api/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return jsonify({'error': '파일이 선택되지 않았습니다.'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': '파일이 선택되지 않았습니다.'}), 400
    
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S_')
        filename = timestamp + filename
        
        os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(file_path)
        
        try:
            with Image.open(file_path) as img:
                img.verify()
            
            return jsonify({
                'success': True,
                'filename': filename,
                'url': f'/static/uploads/{filename}'
            })
        except Exception as e:
            os.remove(file_path)
            return jsonify({'error': '유효하지 않은 이미지 파일입니다.'}), 400
    
    return jsonify({'error': '허용되지 않는 파일 형식입니다.'}), 400

@app.route('/api/analyze_image', methods=['POST'])
def analyze_image():
    data = request.get_json()
    image_url = data.get('image_url')
    prompt = data.get('prompt', '이 이미지에 대해 설명해주세요.')
    model = data.get('model')
    
    if not image_url:
        return jsonify({'error': '이미지 URL이 필요합니다.'}), 400
    
    try:
        if image_url.startswith('/static/uploads/'):
            file_path = os.path.join(os.getcwd(), image_url[1:])
            with open(file_path, 'rb') as f:
                image_data = base64.b64encode(f.read()).decode('utf-8')
        else:
            return jsonify({'error': '유효하지 않은 이미지 경로입니다.'}), 400
        
        response = lm_client.process_image(image_data, prompt, model)
        if response and response.status_code == 200:
            return jsonify(response.json())
        else:
            return jsonify({'error': '이미지 분석 실패'}), 500
            
    except Exception as e:
        return jsonify({'error': f'이미지 처리 중 오류: {str(e)}'}), 500

def allowed_file(filename):
    allowed_extensions = {'png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'}
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed_extensions

def secure_filename(filename):
    import re
    filename = re.sub(r'[^\w\s.-]', '', filename).strip()
    return re.sub(r'[-\s]+', '-', filename)

if __name__ == '__main__':
    app.run(
        host=os.getenv('FLASK_HOST', 'localhost'),
        port=int(os.getenv('FLASK_PORT', 5000)),
        debug=os.getenv('FLASK_DEBUG', 'False').lower() == 'true'
    )