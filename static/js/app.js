class LMStudioWebUI {
    constructor() {
        this.currentModel = null;
        this.attachedImage = null;
        this.conversationHistory = [];
        this.isStreaming = false;
        
        this.initializeElements();
        this.initializeEventListeners();
        this.loadModels();
        this.checkConnection();
    }

    initializeElements() {
        this.modelSelect = document.getElementById('modelSelect');
        this.refreshModelsBtn = document.getElementById('refreshModels');
        this.temperatureSlider = document.getElementById('temperature');
        this.tempValueSpan = document.getElementById('tempValue');
        this.maxTokensInput = document.getElementById('maxTokens');
        this.streamModeCheckbox = document.getElementById('streamMode');
        this.showReasoningCheckbox = document.getElementById('showReasoning');
        
        this.imageInput = document.getElementById('imageInput');
        this.uploadBtn = document.getElementById('uploadBtn');
        this.imagePreview = document.getElementById('imagePreview');
        
        this.chatMessages = document.getElementById('chatMessages');
        this.messageInput = document.getElementById('messageInput');
        this.attachImageBtn = document.getElementById('attachImageBtn');
        this.sendBtn = document.getElementById('sendBtn');
        this.attachedImageDiv = document.getElementById('attachedImage');
        
        this.connectionStatus = document.getElementById('statusValue');
        this.currentModelSpan = document.getElementById('currentModel');
        this.loadingOverlay = document.getElementById('loadingOverlay');
    }

    initializeEventListeners() {
        this.refreshModelsBtn.addEventListener('click', () => this.loadModels());
        this.modelSelect.addEventListener('change', (e) => this.selectModel(e.target.value));
        
        this.temperatureSlider.addEventListener('input', (e) => {
            this.tempValueSpan.textContent = e.target.value;
        });
        
        this.uploadBtn.addEventListener('click', () => this.imageInput.click());
        this.attachImageBtn.addEventListener('click', () => this.imageInput.click());
        this.imageInput.addEventListener('change', (e) => this.handleImageUpload(e));
        
        this.messageInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        
        this.messageInput.addEventListener('input', () => {
            this.updateSendButtonState();
            this.autoResizeTextarea();
        });
        
        this.sendBtn.addEventListener('click', () => this.sendMessage());
        
        this.checkConnectionInterval = setInterval(() => this.checkConnection(), 30000);
    }

    async loadModels() {
        this.updateConnectionStatus('연결 확인 중...', 'connecting');
        
        try {
            const response = await fetch('/api/models');
            const data = await response.json();
            
            this.modelSelect.innerHTML = '';
            
            if (data.error) {
                this.modelSelect.innerHTML = `<option value="">오류: ${data.error}</option>`;
                this.updateConnectionStatus('연결 실패', 'disconnected');
                return;
            }
            
            if (data.data && data.data.length > 0) {
                this.modelSelect.innerHTML = '<option value="">모델을 선택하세요</option>';
                data.data.forEach(model => {
                    const option = document.createElement('option');
                    option.value = model.id;
                    option.textContent = model.id;
                    this.modelSelect.appendChild(option);
                });
                this.updateConnectionStatus('연결됨', 'connected');
            } else {
                this.modelSelect.innerHTML = '<option value="">사용 가능한 모델이 없습니다</option>';
                this.updateConnectionStatus('모델 없음', 'disconnected');
            }
        } catch (error) {
            console.error('모델 로딩 실패:', error);
            this.modelSelect.innerHTML = '<option value="">연결 실패</option>';
            this.updateConnectionStatus('연결 실패', 'disconnected');
        }
    }

    selectModel(modelId) {
        this.currentModel = modelId;
        this.currentModelSpan.textContent = modelId || '없음';
        this.updateSendButtonState();
    }

    updateConnectionStatus(status, type) {
        this.connectionStatus.innerHTML = `<span class="status-indicator status-${type}"></span>${status}`;
    }

    async checkConnection() {
        try {
            const response = await fetch('/api/models');
            if (response.ok) {
                const data = await response.json();
                if (data.data && data.data.length > 0) {
                    if (this.connectionStatus.textContent.includes('연결 실패')) {
                        this.updateConnectionStatus('연결됨', 'connected');
                    }
                } else {
                    this.updateConnectionStatus('모델 없음', 'disconnected');
                }
            } else {
                this.updateConnectionStatus('연결 실패', 'disconnected');
            }
        } catch (error) {
            this.updateConnectionStatus('연결 실패', 'disconnected');
        }
    }

    async handleImageUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        this.showLoading('이미지 업로드 중...');

        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                this.attachedImage = {
                    filename: data.filename,
                    url: data.url
                };
                this.showAttachedImage();
                this.showImageInPreview(data.url);
                this.showNotification('이미지가 업로드되었습니다.', 'success');
            } else {
                this.showNotification(data.error || '이미지 업로드에 실패했습니다.', 'error');
            }
        } catch (error) {
            console.error('이미지 업로드 실패:', error);
            this.showNotification('이미지 업로드 중 오류가 발생했습니다.', 'error');
        }

        this.hideLoading();
        this.imageInput.value = '';
    }

    showAttachedImage() {
        if (!this.attachedImage) return;
        
        this.attachedImageDiv.innerHTML = `
            <div style="position: relative; display: inline-block;">
                <img src="${this.attachedImage.url}" alt="첨부된 이미지">
                <button onclick="app.removeAttachedImage()" style="position: absolute; top: 5px; right: 5px; background: red; color: white; border: none; border-radius: 50%; width: 20px; height: 20px; cursor: pointer; font-size: 12px;">×</button>
            </div>
        `;
        this.attachedImageDiv.classList.add('visible');
        this.updateSendButtonState();
    }

    removeAttachedImage() {
        this.attachedImage = null;
        this.attachedImageDiv.classList.remove('visible');
        this.attachedImageDiv.innerHTML = '';
        this.imagePreview.innerHTML = '';
        this.imagePreview.classList.remove('has-image');
        this.updateSendButtonState();
    }

    showImageInPreview(url) {
        this.imagePreview.innerHTML = `<img src="${url}" alt="미리보기">`;
        this.imagePreview.classList.add('has-image');
    }

    updateSendButtonState() {
        const hasMessage = this.messageInput.value.trim().length > 0;
        const hasModel = this.currentModel;
        const hasImage = this.attachedImage !== null;
        
        this.sendBtn.disabled = !hasModel || (!hasMessage && !hasImage) || this.isStreaming;
    }

    autoResizeTextarea() {
        this.messageInput.style.height = 'auto';
        this.messageInput.style.height = Math.min(this.messageInput.scrollHeight, 120) + 'px';
    }

    async sendMessage() {
        const message = this.messageInput.value.trim();
        const hasImage = this.attachedImage !== null;
        
        if ((!message && !hasImage) || !this.currentModel) return;

        this.isStreaming = true;
        this.updateSendButtonState();

        const userMessage = {
            role: 'user',
            content: message,
            image: this.attachedImage ? this.attachedImage.url : null
        };

        this.addMessage(userMessage);
        this.conversationHistory.push({
            role: 'user',
            content: message
        });

        this.messageInput.value = '';
        this.autoResizeTextarea();

        if (this.attachedImage && message) {
            await this.handleImageAnalysis(message);
        } else if (this.streamModeCheckbox.checked) {
            await this.handleStreamingChat();
        } else {
            await this.handleRegularChat();
        }

        this.removeAttachedImage();
        this.isStreaming = false;
        this.updateSendButtonState();
    }

    async handleImageAnalysis(prompt) {
        if (!this.attachedImage) return;

        const assistantMessageDiv = this.addMessage({
            role: 'assistant',
            content: '',
            isStreaming: true
        });

        try {
            const response = await fetch('/api/analyze_image', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    image_url: this.attachedImage.url,
                    prompt: prompt,
                    model: this.currentModel
                })
            });

            const data = await response.json();

            if (data.choices && data.choices[0]) {
                const content = data.choices[0].message.content;
                this.updateMessageContent(assistantMessageDiv, content, false);
                this.conversationHistory.push({
                    role: 'assistant',
                    content: content
                });
            } else {
                this.updateMessageContent(assistantMessageDiv, data.error || '이미지 분석에 실패했습니다.', false);
            }
        } catch (error) {
            console.error('이미지 분석 실패:', error);
            this.updateMessageContent(assistantMessageDiv, '이미지 분석 중 오류가 발생했습니다.', false);
        }
    }

    async handleStreamingChat() {
        const assistantMessageDiv = this.addMessage({
            role: 'assistant',
            content: '',
            isStreaming: true
        });

        const requestData = {
            messages: this.conversationHistory,
            model: this.currentModel,
            stream: true,
            temperature: parseFloat(this.temperatureSlider.value),
            max_tokens: parseInt(this.maxTokensInput.value)
        };

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestData)
            });

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let fullContent = '';
            let reasoning = '';
            let inReasoning = false;

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                const lines = chunk.split('\n');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);
                        if (data === '[DONE]') continue;

                        try {
                            const parsed = JSON.parse(data);
                            if (parsed.choices && parsed.choices[0] && parsed.choices[0].delta) {
                                const delta = parsed.choices[0].delta;
                                if (delta.content) {
                                    const content = delta.content;
                                    
                                    if (this.showReasoningCheckbox.checked) {
                                        if (content.includes('<reasoning>')) {
                                            inReasoning = true;
                                        }
                                        if (content.includes('</reasoning>')) {
                                            inReasoning = false;
                                        }
                                        
                                        if (inReasoning) {
                                            reasoning += content;
                                        } else {
                                            fullContent += content;
                                        }
                                    } else {
                                        fullContent += content;
                                    }
                                    
                                    this.updateMessageContent(assistantMessageDiv, fullContent, true, reasoning);
                                }
                            }
                        } catch (e) {
                            console.error('JSON 파싱 오류:', e);
                        }
                    }
                }
            }

            this.updateMessageContent(assistantMessageDiv, fullContent, false, reasoning);
            this.conversationHistory.push({
                role: 'assistant',
                content: fullContent
            });

        } catch (error) {
            console.error('스트리밍 채팅 실패:', error);
            this.updateMessageContent(assistantMessageDiv, '채팅 중 오류가 발생했습니다.', false);
        }
    }

    async handleRegularChat() {
        this.showLoading('응답을 기다리는 중...');

        const requestData = {
            messages: this.conversationHistory,
            model: this.currentModel,
            stream: false,
            temperature: parseFloat(this.temperatureSlider.value),
            max_tokens: parseInt(this.maxTokensInput.value)
        };

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestData)
            });

            const data = await response.json();

            if (data.choices && data.choices[0]) {
                const content = data.choices[0].message.content;
                this.addMessage({
                    role: 'assistant',
                    content: content
                });
                this.conversationHistory.push({
                    role: 'assistant',
                    content: content
                });
            } else {
                this.addMessage({
                    role: 'assistant',
                    content: data.error || '응답을 받을 수 없습니다.'
                });
            }
        } catch (error) {
            console.error('채팅 실패:', error);
            this.addMessage({
                role: 'assistant',
                content: '채팅 중 오류가 발생했습니다.'
            });
        }

        this.hideLoading();
    }

    addMessage(message) {
        if (this.chatMessages.querySelector('.welcome-message')) {
            this.chatMessages.innerHTML = '';
        }

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${message.role}`;

        let contentHTML = '';
        
        if (message.image) {
            contentHTML += `<img src="${message.image}" alt="첨부된 이미지" class="message-image">`;
        }
        
        if (message.content) {
            contentHTML += `<div class="message-text">${this.formatMessage(message.content)}</div>`;
        }
        
        if (message.isStreaming) {
            contentHTML += '<span class="streaming-indicator"></span>';
        }

        messageDiv.innerHTML = `<div class="message-content">${contentHTML}</div>`;
        
        this.chatMessages.appendChild(messageDiv);
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
        
        return messageDiv;
    }

    updateMessageContent(messageDiv, content, isStreaming, reasoning = '') {
        const messageContent = messageDiv.querySelector('.message-content');
        let html = '';
        
        if (reasoning && this.showReasoningCheckbox.checked) {
            html += `<div class="reasoning-section">
                <h4><i class="fas fa-brain"></i> 추론 과정</h4>
                <div>${this.formatMessage(reasoning)}</div>
            </div>`;
        }
        
        html += `<div class="message-text">${this.formatMessage(content)}</div>`;
        
        if (isStreaming) {
            html += '<span class="streaming-indicator"></span>';
        }
        
        messageContent.innerHTML = html;
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }

    formatMessage(content) {
        if (typeof marked !== 'undefined') {
            // marked.js 설정
            marked.setOptions({
                breaks: true,
                gfm: true,
                tables: true,
                sanitize: false,
                smartLists: true,
                smartypants: true
            });
            
            return marked.parse(content);
        } else {
            // 폴백: 기본 마크다운 처리
            return content
                .replace(/\n/g, '<br>')
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g, '<em>$1</em>')
                .replace(/`([^`]+)`/g, '<code>$1</code>');
        }
    }

    showLoading(message = '로딩 중...') {
        this.loadingOverlay.querySelector('p').textContent = message;
        this.loadingOverlay.style.display = 'flex';
    }

    hideLoading() {
        this.loadingOverlay.style.display = 'none';
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <span>${message}</span>
            <button onclick="this.parentElement.remove()">×</button>
        `;
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 16px;
            border-radius: 8px;
            color: white;
            z-index: 1000;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            min-width: 250px;
            background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#007bff'};
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        `;
        
        notification.querySelector('button').style.cssText = `
            background: none;
            border: none;
            color: white;
            font-size: 18px;
            cursor: pointer;
            padding: 0;
            margin-left: 10px;
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }
}

const app = new LMStudioWebUI();