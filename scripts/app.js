// FaceMask 应用主类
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
            stickers: [],
            maxHistorySize: 20
        };
        
        // 初始化
        this.init();
    }
    
    init() {
        // 绑定事件
        this.bindEvents();
        
        // 加载默认贴图
        this.stickerManager.loadDefaultStickers();
        
        // 初始化UI状态
        this.updateUI();
        
        // 显示欢迎信息
        Utils.showToast('欢迎使用 FaceMask！请上传一张图片开始制作', 'info');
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
        
        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            this.handleKeyDown(e);
        });
        
        // 窗口大小改变时重新调整布局
        window.addEventListener('resize', Utils.debounce(() => {
            if (this.state.imageLoaded) {
                this.canvasManager.adjustCanvasSize(this.canvasManager.backgroundImage);
                this.redrawCanvas();
            }
        }, 250));
    }
    
    // 处理键盘快捷键
    handleKeyDown(e) {
        // Ctrl+Z 撤销
        if (e.ctrlKey && e.key === 'z') {
            e.preventDefault();
            this.undo();
        }
        
        // Delete 键清除选中的贴图
        if (e.key === 'Delete') {
            e.preventDefault();
            this.clearStickers();
        }
        
        // Escape 取消选择贴图
        if (e.key === 'Escape') {
            e.preventDefault();
            this.stickerManager.clearSelection();
        }
    }
    
    // 图片加载成功回调
    onImageLoaded(image) {
        this.state.imageLoaded = true;
        this.canvasManager.setBackgroundImage(image);
        this.clearHistory(); // 重新加载图片时清空历史记录
        this.updateUI();
    }
    
    // 处理Canvas点击
    handleCanvasClick(event) {
        if (!this.state.selectedSticker || !this.state.imageLoaded) {
            if (!this.state.imageLoaded) {
                Utils.showToast('请先上传一张图片', 'error');
            } else if (!this.state.selectedSticker) {
                Utils.showToast('请先选择一个贴图', 'error');
            }
            return;
        }
        
        // 将屏幕坐标转换为画布坐标
        const canvasCoords = this.canvasManager.screenToCanvas(event.clientX, event.clientY);
        
        // 检查点击位置是否在画布内
        if (!this.canvasManager.isPointInCanvas(canvasCoords.x, canvasCoords.y)) {
            return;
        }
        
        // 添加贴图到画布
        this.addSticker(this.state.selectedSticker, canvasCoords.x, canvasCoords.y);
    }
    
    // 添加贴图
    async addSticker(stickerSrc, x, y) {
        const sticker = {
            id: Utils.generateId(),
            src: stickerSrc,
            x: x,
            y: y,
            width: 80,
            height: 80,
            rotation: 0,
            timestamp: Date.now()
        };
        
        // 保存当前状态到历史记录
        this.saveHistory();
        
        // 添加贴图到状态
        this.state.stickers.push(sticker);
        
        // 在画布上绘制贴图
        await this.canvasManager.addSticker(sticker);
        
        // 更新UI
        this.updateUI();
        
        Utils.showToast('贴图添加成功！', 'success');
    }
    
    // 撤销操作
    undo() {
        if (this.state.history.length === 0) {
            Utils.showToast('没有可撤销的操作', 'error');
            return;
        }
        
        // 从历史记录恢复状态
        this.state.stickers = this.state.history.pop();
        
        // 重绘画布
        this.redrawCanvas();
        
        // 更新UI
        this.updateUI();
        
        Utils.showToast('已撤销上一步操作', 'success');
    }
    
    // 清除所有贴图
    clearStickers() {
        if (this.state.stickers.length === 0) {
            Utils.showToast('没有贴图可清除', 'error');
            return;
        }
        
        // 确认对话框
        if (!confirm('确定要清除所有贴图吗？')) {
            return;
        }
        
        // 保存历史记录
        this.saveHistory();
        
        // 清空贴图
        this.state.stickers = [];
        
        // 重绘画布
        this.redrawCanvas();
        
        // 更新UI
        this.updateUI();
        
        Utils.showToast('所有贴图已清除', 'success');
    }
    
    // 重置应用
    reset() {
        if (!this.state.imageLoaded && this.state.stickers.length === 0) {
            Utils.showToast('没有内容需要重置', 'error');
            return;
        }
        
        // 确认对话框
        if (!confirm('确定要重置所有内容吗？这将清除图片和所有贴图。')) {
            return;
        }
        
        // 重置状态
        this.state = {
            imageLoaded: false,
            selectedSticker: null,
            history: [],
            stickers: [],
            maxHistorySize: 20
        };
        
        // 清空画布
        this.canvasManager.clear();
        
        // 重置上传组件
        this.imageUploader.reset();
        
        // 清除贴图选择
        this.stickerManager.clearSelection();
        
        // 更新UI
        this.updateUI();
        
        Utils.showToast('应用已重置', 'success');
    }
    
    // 导出图片
    exportImage() {
        if (!this.state.imageLoaded) {
            Utils.showToast('请先上传图片', 'error');
            return;
        }
        
        try {
            const dataURL = this.canvasManager.export('png', 0.9);
            const filename = `facemask_${new Date().toISOString().slice(0, 19).replace(/[:.]/g, '-')}.png`;
            
            Utils.downloadFile(dataURL, filename);
            Utils.showToast('图片导出成功！', 'success');
        } catch (error) {
            console.error('Export failed:', error);
            Utils.showToast('图片导出失败，请重试', 'error');
        }
    }
    
    // 保存历史记录
    saveHistory() {
        // 深拷贝当前贴图状态
        const currentState = JSON.parse(JSON.stringify(this.state.stickers));
        this.state.history.push(currentState);
        
        // 限制历史记录大小
        if (this.state.history.length > this.state.maxHistorySize) {
            this.state.history.shift();
        }
    }
    
    // 清空历史记录
    clearHistory() {
        this.state.history = [];
    }
    
    // 重绘画布
    async redrawCanvas() {
        if (!this.state.imageLoaded) return;
        
        await this.canvasManager.redraw(this.state.stickers);
    }
    
    // 更新UI状态
    updateUI() {
        const hasImage = this.state.imageLoaded;
        const hasStickers = this.state.stickers.length > 0;
        const hasHistory = this.state.history.length > 0;
        
        // 更新按钮状态
        document.getElementById('undoBtn').disabled = !hasHistory;
        document.getElementById('clearBtn').disabled = !hasStickers;
        document.getElementById('resetBtn').disabled = !hasImage && !hasStickers;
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
        
        // 更新画布光标样式
        if (hasImage && this.state.selectedSticker) {
            canvas.style.cursor = 'crosshair';
        } else if (hasImage) {
            canvas.style.cursor = 'pointer';
        } else {
            canvas.style.cursor = 'default';
        }
    }
    
    // 获取应用统计信息
    getStats() {
        return {
            imageLoaded: this.state.imageLoaded,
            stickerCount: this.state.stickers.length,
            historySize: this.state.history.length,
            canvasSize: this.state.imageLoaded ? {
                width: this.canvasManager.canvas.width,
                height: this.canvasManager.canvas.height
            } : null
        };
    }
}

// 启动应用
document.addEventListener('DOMContentLoaded', () => {
    try {
        window.app = new FaceMaskApp();
        console.log('FaceMask 应用启动成功');
    } catch (error) {
        console.error('FaceMask 应用启动失败:', error);
        Utils.showToast('应用启动失败，请刷新页面重试', 'error');
    }
});