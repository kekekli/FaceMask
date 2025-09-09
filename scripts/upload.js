class ImageUploader {
    constructor(app) {
        this.app = app;
        this.dropZone = document.getElementById('dropZone');
        this.fileInput = document.getElementById('fileInput');
        
        this.init();
    }
    
    init() {
        // 点击上传
        this.dropZone.addEventListener('click', () => {
            this.fileInput.click();
        });
        
        // 文件选择
        this.fileInput.addEventListener('change', (e) => {
            this.handleFiles(e.target.files);
        });
        
        // 拖拽上传事件
        this.dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.dropZone.classList.add('drag-over');
        });
        
        this.dropZone.addEventListener('dragleave', (e) => {
            // 只有当鼠标真正离开dropZone区域时才移除样式
            if (!this.dropZone.contains(e.relatedTarget)) {
                this.dropZone.classList.remove('drag-over');
            }
        });
        
        this.dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            this.dropZone.classList.remove('drag-over');
            this.handleFiles(e.dataTransfer.files);
        });
        
        // 阻止全页面的拖拽上传
        document.addEventListener('dragover', (e) => {
            e.preventDefault();
        });
        
        document.addEventListener('drop', (e) => {
            e.preventDefault();
        });
    }
    
    handleFiles(files) {
        if (files.length === 0) return;
        
        const file = files[0];
        
        // 验证文件
        if (!Utils.validateImageFile(file)) {
            return;
        }
        
        // 显示加载状态
        this.showLoadingState();
        
        // 读取文件
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.hideLoadingState();
                this.app.onImageLoaded(img);
                Utils.showToast('图片加载成功！', 'success');
            };
            img.onerror = () => {
                this.hideLoadingState();
                Utils.showToast('图片加载失败，请尝试其他图片', 'error');
            };
            img.src = e.target.result;
        };
        
        reader.onerror = () => {
            this.hideLoadingState();
            Utils.showToast('文件读取失败', 'error');
        };
        
        reader.readAsDataURL(file);
    }
    
    showLoadingState() {
        const content = this.dropZone.querySelector('.drop-zone-content');
        content.innerHTML = `
            <div class="loading"></div>
            <p>正在加载图片...</p>
        `;
    }
    
    hideLoadingState() {
        const content = this.dropZone.querySelector('.drop-zone-content');
        content.innerHTML = `
            <div class="upload-icon">📷</div>
            <p>点击或拖拽图片到此处</p>
            <p class="file-hint">支持 JPG, PNG 格式</p>
        `;
    }
    
    reset() {
        this.fileInput.value = '';
        this.hideLoadingState();
    }
}