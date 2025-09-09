# FaceMask 图片贴图应用 - 技术实现文档

## 📋 项目概述

FaceMask 是一个基于 Web 的图片贴图应用，允许用户在图片上添加各种贴图装饰并导出合成结果。

## 🏗️ 技术架构

### 技术栈
- **前端**: HTML5 + CSS3 + 原生 JavaScript
- **核心技术**: Canvas API, FileReader API, Drag & Drop API
- **构建工具**: 无需构建工具（MVP阶段）
- **浏览器要求**: 现代浏览器（Chrome 60+, Firefox 55+, Safari 11+）

## 📁 项目结构

```
FaceMask/
├── index.html                 # 主页面
├── styles/
│   ├── main.css              # 主样式
│   └── components.css        # 组件样式
├── scripts/
│   ├── app.js               # 应用主控制器
│   ├── canvas.js            # Canvas 处理逻辑
│   ├── upload.js            # 文件上传处理
│   ├── sticker.js           # 贴图管理
│   └── utils.js             # 工具函数
├── assets/
│   ├── stickers/            # 贴图资源
│   │   ├── emoji/          # 表情贴图
│   │   ├── decorations/    # 装饰贴图
│   │   └── text/           # 文字贴图
│   └── icons/              # UI图标
└── README.md               # 项目说明
```

## 🎯 核心功能实现

### 1. HTML 结构 (index.html)

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>FaceMask - 图片贴图工具</title>
    <link rel="stylesheet" href="styles/main.css">
    <link rel="stylesheet" href="styles/components.css">
</head>
<body>
    <!-- 头部 -->
    <header class="header">
        <h1>FaceMask</h1>
        <p>轻松为图片添加有趣的贴图</p>
    </header>

    <!-- 主容器 -->
    <main class="container">
        <!-- 左侧：上传区域 -->
        <section class="upload-section">
            <div id="dropZone" class="drop-zone">
                <div class="drop-zone-content">
                    <svg class="upload-icon"><!-- 上传图标 --></svg>
                    <p>点击或拖拽图片到此处</p>
                    <p class="file-hint">支持 JPG, PNG 格式</p>
                    <input type="file" id="fileInput" accept="image/*" hidden>
                </div>
            </div>
        </section>

        <!-- 中间：画布区域 -->
        <section class="canvas-section">
            <div class="canvas-container">
                <canvas id="mainCanvas"></canvas>
                <div class="canvas-placeholder">
                    <p>请先上传一张图片</p>
                </div>
            </div>
            
            <!-- 工具栏 -->
            <div class="toolbar">
                <button id="undoBtn" class="btn btn-secondary" disabled>
                    撤销
                </button>
                <button id="clearBtn" class="btn btn-secondary" disabled>
                    清除贴图
                </button>
                <button id="resetBtn" class="btn btn-secondary" disabled>
                    重置
                </button>
                <div class="toolbar-spacer"></div>
                <button id="exportBtn" class="btn btn-primary" disabled>
                    导出图片
                </button>
            </div>
        </section>

        <!-- 右侧：贴图选择 -->
        <section class="sticker-section">
            <div class="sticker-tabs">
                <button class="tab-btn active" data-category="emoji">表情</button>
                <button class="tab-btn" data-category="decorations">装饰</button>
                <button class="tab-btn" data-category="text">文字</button>
            </div>
            <div class="sticker-grid" id="stickerGrid">
                <!-- 动态加载贴图 -->
            </div>
            <div class="custom-upload">
                <button id="customStickerBtn" class="btn btn-outline">
                    上传自定义贴图
                </button>
                <input type="file" id="customStickerInput" accept="image/*" hidden>
            </div>
        </section>
    </main>

    <!-- 脚本 -->
    <script src="scripts/utils.js"></script>
    <script src="scripts/upload.js"></script>
    <script src="scripts/sticker.js"></script>
    <script src="scripts/canvas.js"></script>
    <script src="scripts/app.js"></script>
</body>
</html>
```

### 2. 样式设计 (main.css)

```css
/* 基础样式重置 */
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    min-height: 100vh;
    color: #333;
}

/* 头部样式 */
.header {
    text-align: center;
    padding: 2rem;
    color: white;
}

.header h1 {
    font-size: 2.5rem;
    margin-bottom: 0.5rem;
}

/* 主容器 */
.container {
    max-width: 1400px;
    margin: 0 auto;
    padding: 2rem;
    display: grid;
    grid-template-columns: 250px 1fr 300px;
    gap: 2rem;
    background: white;
    border-radius: 20px;
    box-shadow: 0 20px 60px rgba(0,0,0,0.1);
}

/* 上传区域 */
.drop-zone {
    border: 3px dashed #cbd5e0;
    border-radius: 12px;
    padding: 2rem;
    text-align: center;
    cursor: pointer;
    transition: all 0.3s ease;
    background: #f7fafc;
    min-height: 200px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.drop-zone:hover {
    border-color: #667eea;
    background: #edf2f7;
}

.drop-zone.drag-over {
    border-color: #667eea;
    background: #e9f5ff;
    transform: scale(1.02);
}

/* 画布区域 */
.canvas-container {
    position: relative;
    background: #f8f9fa;
    border-radius: 12px;
    min-height: 500px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
}

#mainCanvas {
    max-width: 100%;
    max-height: 600px;
    display: none;
    cursor: crosshair;
}

.canvas-placeholder {
    color: #a0aec0;
    font-size: 1.2rem;
}

/* 工具栏 */
.toolbar {
    margin-top: 1rem;
    display: flex;
    gap: 0.5rem;
}

.toolbar-spacer {
    flex: 1;
}

/* 贴图区域 */
.sticker-tabs {
    display: flex;
    gap: 0.5rem;
    margin-bottom: 1rem;
}

.tab-btn {
    flex: 1;
    padding: 0.75rem;
    border: none;
    background: #edf2f7;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.3s ease;
}

.tab-btn.active {
    background: #667eea;
    color: white;
}

.sticker-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.5rem;
    max-height: 400px;
    overflow-y: auto;
    padding: 0.5rem;
    background: #f8f9fa;
    border-radius: 8px;
}

.sticker-item {
    width: 60px;
    height: 60px;
    border: 2px solid transparent;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    background: white;
}

.sticker-item:hover {
    border-color: #667eea;
    transform: scale(1.1);
}

.sticker-item.selected {
    border-color: #667eea;
    background: #e9f5ff;
}

/* 按钮样式 */
.btn {
    padding: 0.75rem 1.5rem;
    border: none;
    border-radius: 8px;
    font-size: 1rem;
    cursor: pointer;
    transition: all 0.3s ease;
    font-weight: 500;
}

.btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.btn-primary {
    background: #667eea;
    color: white;
}

.btn-primary:hover:not(:disabled) {
    background: #5a67d8;
    transform: translateY(-2px);
}

.btn-secondary {
    background: #e2e8f0;
    color: #4a5568;
}

.btn-secondary:hover:not(:disabled) {
    background: #cbd5e0;
}

.btn-outline {
    background: transparent;
    border: 2px solid #cbd5e0;
    color: #4a5568;
}

.btn-outline:hover {
    border-color: #667eea;
    color: #667eea;
}
```

### 3. 核心 JavaScript 实现

#### app.js - 主控制器
```javascript
// 应用主类
class FaceMaskApp {
    constructor() {
        // 初始化各个模块
        this.imageUploader = new ImageUploader(this);
        this.canvasManager = new CanvasManager('mainCanvas');
        this.stickerManager = new StickerManager(this);
        
        // 应用状态
        this.state = {
            imageLoaded: false,
            selectedSticker: null,
            history: [],
            stickers: []
        };
        
        // 初始化
        this.init();
    }
    
    init() {
        // 绑定事件
        this.bindEvents();
        
        // 加载默认贴图
        this.stickerManager.loadDefaultStickers();
    }
    
    bindEvents() {
        // 撤销按钮
        document.getElementById('undoBtn').addEventListener('click', () => {
            this.undo();
        });
        
        // 清除贴图按钮
        document.getElementById('clearBtn').addEventListener('click', () => {
            this.clearStickers();
        });
        
        // 重置按钮
        document.getElementById('resetBtn').addEventListener('click', () => {
            this.reset();
        });
        
        // 导出按钮
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportImage();
        });
        
        // Canvas点击事件
        this.canvasManager.canvas.addEventListener('click', (e) => {
            this.handleCanvasClick(e);
        });
    }
    
    // 图片加载成功回调
    onImageLoaded(image) {
        this.state.imageLoaded = true;
        this.canvasManager.setBackgroundImage(image);
        this.updateUI();
    }
    
    // 处理Canvas点击
    handleCanvasClick(event) {
        if (!this.state.selectedSticker || !this.state.imageLoaded) return;
        
        const rect = this.canvasManager.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        
        // 添加贴图到画布
        this.addSticker(this.state.selectedSticker, x, y);
    }
    
    // 添加贴图
    addSticker(stickerSrc, x, y) {
        const sticker = {
            src: stickerSrc,
            x: x,
            y: y,
            width: 80,
            height: 80,
            rotation: 0
        };
        
        this.state.stickers.push(sticker);
        this.saveHistory();
        this.canvasManager.addSticker(sticker);
        this.updateUI();
    }
    
    // 撤销操作
    undo() {
        if (this.state.history.length > 0) {
            this.state.stickers = this.state.history.pop();
            this.canvasManager.redraw(this.state.stickers);
            this.updateUI();
        }
    }
    
    // 清除所有贴图
    clearStickers() {
        this.saveHistory();
        this.state.stickers = [];
        this.canvasManager.redraw(this.state.stickers);
        this.updateUI();
    }
    
    // 重置应用
    reset() {
        this.state = {
            imageLoaded: false,
            selectedSticker: null,
            history: [],
            stickers: []
        };
        this.canvasManager.clear();
        this.updateUI();
    }
    
    // 导出图片
    exportImage() {
        const dataURL = this.canvasManager.export();
        const link = document.createElement('a');
        link.download = `facemask_${Date.now()}.png`;
        link.href = dataURL;
        link.click();
    }
    
    // 保存历史记录
    saveHistory() {
        this.state.history.push([...this.state.stickers]);
        if (this.state.history.length > 20) {
            this.state.history.shift();
        }
    }
    
    // 更新UI状态
    updateUI() {
        const hasImage = this.state.imageLoaded;
        const hasStickers = this.state.stickers.length > 0;
        const hasHistory = this.state.history.length > 0;
        
        document.getElementById('undoBtn').disabled = !hasHistory;
        document.getElementById('clearBtn').disabled = !hasStickers;
        document.getElementById('resetBtn').disabled = !hasImage;
        document.getElementById('exportBtn').disabled = !hasImage;
        
        // 显示/隐藏画布
        const canvas = document.getElementById('mainCanvas');
        const placeholder = document.querySelector('.canvas-placeholder');
        if (hasImage) {
            canvas.style.display = 'block';
            placeholder.style.display = 'none';
        } else {
            canvas.style.display = 'none';
            placeholder.style.display = 'flex';
        }
    }
}

// 启动应用
document.addEventListener('DOMContentLoaded', () => {
    window.app = new FaceMaskApp();
});
```

#### canvas.js - Canvas管理器
```javascript
class CanvasManager {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.backgroundImage = null;
    }
    
    // 设置背景图片
    setBackgroundImage(image) {
        this.backgroundImage = image;
        
        // 调整画布尺寸
        const maxWidth = 800;
        const maxHeight = 600;
        
        let width = image.width;
        let height = image.height;
        
        // 等比例缩放
        if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width *= ratio;
            height *= ratio;
        }
        
        this.canvas.width = width;
        this.canvas.height = height;
        
        // 绘制背景
        this.ctx.drawImage(image, 0, 0, width, height);
    }
    
    // 添加贴图
    addSticker(sticker) {
        const img = new Image();
        img.onload = () => {
            this.ctx.save();
            
            // 移动到贴图中心点
            this.ctx.translate(sticker.x, sticker.y);
            
            // 旋转（如果有）
            if (sticker.rotation) {
                this.ctx.rotate(sticker.rotation * Math.PI / 180);
            }
            
            // 绘制贴图（从中心点绘制）
            this.ctx.drawImage(
                img,
                -sticker.width / 2,
                -sticker.height / 2,
                sticker.width,
                sticker.height
            );
            
            this.ctx.restore();
        };
        img.src = sticker.src;
    }
    
    // 重绘画布
    redraw(stickers) {
        // 清空画布
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 重绘背景
        if (this.backgroundImage) {
            this.ctx.drawImage(
                this.backgroundImage,
                0, 0,
                this.canvas.width,
                this.canvas.height
            );
        }
        
        // 重绘所有贴图
        stickers.forEach(sticker => {
            this.addSticker(sticker);
        });
    }
    
    // 清空画布
    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.backgroundImage = null;
    }
    
    // 导出图片
    export(format = 'png', quality = 0.9) {
        return this.canvas.toDataURL(`image/${format}`, quality);
    }
}
```

#### upload.js - 上传处理器
```javascript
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
        
        // 拖拽上传
        this.dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.dropZone.classList.add('drag-over');
        });
        
        this.dropZone.addEventListener('dragleave', () => {
            this.dropZone.classList.remove('drag-over');
        });
        
        this.dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            this.dropZone.classList.remove('drag-over');
            this.handleFiles(e.dataTransfer.files);
        });
    }
    
    handleFiles(files) {
        if (files.length === 0) return;
        
        const file = files[0];
        
        // 验证文件类型
        if (!this.validateFile(file)) {
            alert('请上传 JPG 或 PNG 格式的图片');
            return;
        }
        
        // 读取文件
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.app.onImageLoaded(img);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }
    
    validateFile(file) {
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
        const maxSize = 10 * 1024 * 1024; // 10MB
        
        if (!validTypes.includes(file.type)) {
            return false;
        }
        
        if (file.size > maxSize) {
            alert('文件大小不能超过 10MB');
            return false;
        }
        
        return true;
    }
}
```

#### sticker.js - 贴图管理器
```javascript
class StickerManager {
    constructor(app) {
        this.app = app;
        this.stickerGrid = document.getElementById('stickerGrid');
        this.customInput = document.getElementById('customStickerInput');
        
        this.stickers = {
            emoji: [
                '😀', '😂', '😍', '😎', '🤔', '😭', '😡', '🥳',
                '😷', '🤗', '😴', '🤤', '🥺', '😈', '👻', '💀'
            ],
            decorations: [
                '⭐', '❤️', '💖', '✨', '🌟', '💫', '🌈', '🎉',
                '🎊', '🎁', '🎈', '🌺', '🌸', '🌼', '🦋', '👑'
            ],
            text: [
                '赞', '棒', '666', 'OK', 'NICE', 'COOL', 'WOW', 'OMG'
            ]
        };
        
        this.init();
    }
    
    init() {
        // 标签切换
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const category = e.target.dataset.category;
                this.switchCategory(category);
            });
        });
        
        // 自定义贴图上传
        document.getElementById('customStickerBtn').addEventListener('click', () => {
            this.customInput.click();
        });
        
        this.customInput.addEventListener('change', (e) => {
            this.handleCustomSticker(e.target.files[0]);
        });
    }
    
    loadDefaultStickers() {
        this.displayStickers('emoji');
    }
    
    switchCategory(category) {
        // 更新标签状态
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.category === category);
        });
        
        // 显示对应贴图
        this.displayStickers(category);
    }
    
    displayStickers(category) {
        const stickers = this.stickers[category] || [];
        
        this.stickerGrid.innerHTML = '';
        
        stickers.forEach(sticker => {
            const item = document.createElement('div');
            item.className = 'sticker-item';
            
            if (category === 'text') {
                // 文字贴图
                item.innerHTML = `<span style="font-size: 24px; font-weight: bold;">${sticker}</span>`;
                item.dataset.type = 'text';
                item.dataset.content = sticker;
            } else {
                // Emoji贴图
                item.innerHTML = `<span style="font-size: 36px;">${sticker}</span>`;
                item.dataset.type = 'emoji';
                item.dataset.content = sticker;
            }
            
            item.addEventListener('click', () => {
                this.selectSticker(item);
            });
            
            this.stickerGrid.appendChild(item);
        });
    }
    
    selectSticker(item) {
        // 更新选中状态
        document.querySelectorAll('.sticker-item').forEach(el => {
            el.classList.remove('selected');
        });
        item.classList.add('selected');
        
        // 生成贴图图片
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 100;
        canvas.height = 100;
        
        if (item.dataset.type === 'emoji' || item.dataset.type === 'text') {
            ctx.font = item.dataset.type === 'text' ? 'bold 48px sans-serif' : '72px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(item.dataset.content, 50, 50);
        }
        
        // 设置选中的贴图
        this.app.state.selectedSticker = canvas.toDataURL();
    }
    
    handleCustomSticker(file) {
        if (!file || !file.type.startsWith('image/')) {
            alert('请上传图片文件');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (e) => {
            // 添加到自定义贴图列表
            const item = document.createElement('div');
            item.className = 'sticker-item';
            item.innerHTML = `<img src="${e.target.result}" style="width: 100%; height: 100%; object-fit: contain;">`;
            
            item.addEventListener('click', () => {
                this.selectSticker(item);
                this.app.state.selectedSticker = e.target.result;
            });
            
            // 添加到贴图网格最前面
            this.stickerGrid.insertBefore(item, this.stickerGrid.firstChild);
        };
        reader.readAsDataURL(file);
    }
}
```

#### utils.js - 工具函数
```javascript
// 工具函数集合
const Utils = {
    // 生成唯一ID
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },
    
    // 下载文件
    downloadFile(dataURL, filename) {
        const link = document.createElement('a');
        link.download = filename;
        link.href = dataURL;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    },
    
    // 图片压缩
    compressImage(image, maxWidth, maxHeight, quality = 0.8) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        let width = image.width;
        let height = image.height;
        
        // 计算缩放比例
        if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width *= ratio;
            height *= ratio;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        ctx.drawImage(image, 0, 0, width, height);
        
        return canvas.toDataURL('image/jpeg', quality);
    },
    
    // 将Emoji转为Canvas图片
    emojiToCanvas(emoji, size = 100) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        canvas.width = size;
        canvas.height = size;
        
        ctx.font = `${size * 0.8}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(emoji, size / 2, size / 2);
        
        return canvas.toDataURL();
    },
    
    // 防抖函数
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    
    // 节流函数
    throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
};
```

## 🚀 部署说明

### 本地开发
1. 直接在浏览器中打开 `index.html` 文件
2. 或使用本地服务器（如 Python SimpleHTTPServer）

### 生产部署
1. 将所有文件上传到 Web 服务器
2. 确保服务器支持静态文件服务
3. 配置 HTTPS（推荐）

## 📈 性能优化建议

1. **图片优化**
   - 限制上传图片最大尺寸
   - 自动压缩大图片
   - 使用 WebP 格式（如支持）

2. **贴图资源优化**
   - 使用 SVG 格式的矢量贴图
   - 懒加载贴图资源
   - 贴图资源缓存

3. **Canvas 优化**
   - 使用离屏 Canvas 缓存
   - 批量绘制操作
   - 避免频繁重绘

## 🔐 安全注意事项

1. **文件验证**
   - 严格验证文件类型
   - 限制文件大小
   - 防止恶意文件上传

2. **内容安全**
   - 自定义贴图内容审核
   - 防止 XSS 攻击
   - 清理 EXIF 信息

## 📊 浏览器兼容性

| 浏览器 | 最低版本 | 支持情况 |
|--------|----------|----------|
| Chrome | 60+ | ✅ 完全支持 |
| Firefox | 55+ | ✅ 完全支持 |
| Safari | 11+ | ✅ 完全支持 |
| Edge | 79+ | ✅ 完全支持 |
| IE | - | ❌ 不支持 |

## 🎯 后续扩展功能

### 第二阶段功能
- 贴图缩放和旋转
- 撤销/重做功能完善
- 批量处理模式
- 更多贴图类别

### 第三阶段功能
- AI 人脸识别定位
- 云端存储和分享
- 模板系统
- 社交功能集成

---

这个实现文档提供了完整的技术实现方案，您可以按照这个文档逐步实现 FaceMask 应用的所有功能。文档包含了详细的代码示例和实现说明，确保项目能够顺利开发。