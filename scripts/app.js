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
            maxHistorySize: 20,
            mode: 'add' // 'add' 或 'edit'
        };
        
        // 拖拽状态
        this.dragState = {
            isDragging: false,
            dragType: null, // 'move' 或 'resize' 或 'rotate'
            startX: 0,
            startY: 0,
            startStickerX: 0,
            startStickerY: 0,
            startWidth: 0,
            startHeight: 0,
            startRotation: 0,  // 新增：初始旋转角度
            startAngle: 0,     // 新增：初始角度
            activeHandle: null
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
        
        // 模式切换按钮
        document.getElementById('addModeBtn').addEventListener('click', () => {
            this.switchMode('add');
        });
        
        document.getElementById('editModeBtn').addEventListener('click', () => {
            this.switchMode('edit');
        });
        
        // Canvas鼠标事件
        this.canvasManager.canvas.addEventListener('mousedown', (e) => {
            this.handleCanvasMouseDown(e);
        });
        
        this.canvasManager.canvas.addEventListener('mousemove', (e) => {
            this.handleCanvasMouseMove(e);
        });
        
        this.canvasManager.canvas.addEventListener('mouseup', (e) => {
            this.handleCanvasMouseUp(e);
        });
        
        // 防止拖拽时选中文本
        this.canvasManager.canvas.addEventListener('selectstart', (e) => {
            e.preventDefault();
        });
        
        // 添加触摸事件支持
        this.canvasManager.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault(); // 防止页面滚动
            // 将触摸事件转换为鼠标事件格式
            const touch = e.touches[0];
            const mouseEvent = {
                clientX: touch.clientX,
                clientY: touch.clientY,
                preventDefault: () => {}
            };
            this.handleCanvasMouseDown(mouseEvent);
        }, { passive: false });

        this.canvasManager.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (e.touches.length === 1) {
                const touch = e.touches[0];
                const mouseEvent = {
                    clientX: touch.clientX,
                    clientY: touch.clientY
                };
                this.handleCanvasMouseMove(mouseEvent);
            }
        }, { passive: false });

        this.canvasManager.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.handleCanvasMouseUp(e);
        }, { passive: false });
        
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
    
    // 处理Canvas鼠标按下
    handleCanvasMouseDown(event) {
        if (!this.state.imageLoaded) {
            Utils.showToast('请先上传一张图片', 'error');
            return;
        }
        
        const canvasCoords = this.canvasManager.screenToCanvas(event.clientX, event.clientY);
        
        // 检查点击位置是否在画布内
        if (!this.canvasManager.isPointInCanvas(canvasCoords.x, canvasCoords.y)) {
            return;
        }
        
        // 检查是否点击了控制点
        const handle = this.canvasManager.hitTestHandle(canvasCoords.x, canvasCoords.y);
        if (handle) {
            if (handle.type === 'rotate') {
                this.startRotate(event, handle);  // 新增旋转处理
            } else {
                this.startResize(event, handle);
            }
            return;
        }
        
        // 检查是否点击了贴图
        const clickedSticker = this.canvasManager.findStickerAtPoint(canvasCoords.x, canvasCoords.y, this.state.stickers);
        
        if (clickedSticker) {
            // 选中贴图并开始移动
            this.selectSticker(clickedSticker);
            this.startMove(event, clickedSticker);
        } else if (this.state.mode === 'add' && this.state.selectedSticker) {
            // 添加新贴图
            this.addSticker(this.state.selectedSticker, canvasCoords.x, canvasCoords.y);
        } else {
            // 取消选中
            this.selectSticker(null);
        }
    }
    
    // 处理Canvas鼠标移动
    handleCanvasMouseMove(event) {
        if (!this.state.imageLoaded) return;
        
        const canvasCoords = this.canvasManager.screenToCanvas(event.clientX, event.clientY);
        
        // 更新鼠标指针样式
        const cursor = this.canvasManager.getCursorStyle(canvasCoords.x, canvasCoords.y);
        this.canvasManager.canvas.style.cursor = cursor;
        
        if (this.dragState.isDragging) {
            if (this.dragState.dragType === 'move') {
                this.updateMove(event);
            } else if (this.dragState.dragType === 'resize') {
                this.updateResize(event);
            } else if (this.dragState.dragType === 'rotate') {
                this.updateRotate(event);
            }
        }
    }
    
    // 处理Canvas鼠标抬起
    handleCanvasMouseUp(event) {
        if (this.dragState.isDragging) {
            this.endDrag();
        }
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
            // 使用PNG格式导出，保证最高质量
            const dataURL = this.canvasManager.export('png');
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
        
        // 更新模式按钮状态
        document.querySelectorAll('.btn-mode').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === this.state.mode);
        });
        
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
        
        // 更新画布光标样式（不在这里设置，由鼠标移动事件处理）
        if (!hasImage) {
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
    
    // 选中贴图
    selectSticker(sticker) {
        // 保存之前的选中状态（如果需要）
        if (this.canvasManager.selectedSticker !== sticker) {
            this.canvasManager.setSelectedSticker(sticker);
            this.redrawCanvas();
        }
    }
    
    // 开始移动贴图
    startMove(event, sticker) {
        this.dragState.isDragging = true;
        this.dragState.dragType = 'move';
        this.dragState.startX = event.clientX;
        this.dragState.startY = event.clientY;
        this.dragState.startStickerX = sticker.x;
        this.dragState.startStickerY = sticker.y;
        
        // 保存状态到历史记录
        this.saveHistory();
    }
    
    // 开始调整尺寸
    startResize(event, handle) {
        const sticker = this.canvasManager.selectedSticker;
        if (!sticker) return;
        
        this.dragState.isDragging = true;
        this.dragState.dragType = 'resize';
        this.dragState.startX = event.clientX;
        this.dragState.startY = event.clientY;
        this.dragState.startStickerX = sticker.x;
        this.dragState.startStickerY = sticker.y;
        this.dragState.startWidth = sticker.width;
        this.dragState.startHeight = sticker.height;
        this.dragState.activeHandle = handle;
        
        // 保存状态到历史记录
        this.saveHistory();
    }
    
    // 更新移动
    updateMove(event) {
        const sticker = this.canvasManager.selectedSticker;
        if (!sticker) return;
        
        const deltaX = event.clientX - this.dragState.startX;
        const deltaY = event.clientY - this.dragState.startY;
        
        // 转换屏幕坐标差值到画布坐标差值
        const rect = this.canvasManager.canvas.getBoundingClientRect();
        const scaleX = this.canvasManager.canvas.width / rect.width;
        const scaleY = this.canvasManager.canvas.height / rect.height;
        
        const canvasDeltaX = deltaX * scaleX;
        const canvasDeltaY = deltaY * scaleY;
        
        const newX = this.dragState.startStickerX + canvasDeltaX;
        const newY = this.dragState.startStickerY + canvasDeltaY;
        
        // 限制在画布范围内
        const halfWidth = sticker.width / 2;
        const halfHeight = sticker.height / 2;
        const clampedX = Math.max(halfWidth, Math.min(this.canvasManager.canvas.width - halfWidth, newX));
        const clampedY = Math.max(halfHeight, Math.min(this.canvasManager.canvas.height - halfHeight, newY));
        
        this.canvasManager.updateStickerPosition(sticker, clampedX, clampedY);
        this.redrawCanvas();
    }
    
    // 更新尺寸调整
    updateResize(event) {
        const sticker = this.canvasManager.selectedSticker;
        if (!sticker || !this.dragState.activeHandle) return;
        
        const deltaX = event.clientX - this.dragState.startX;
        const deltaY = event.clientY - this.dragState.startY;
        
        // 转换屏幕坐标差值到画布坐标差值
        const rect = this.canvasManager.canvas.getBoundingClientRect();
        const scaleX = this.canvasManager.canvas.width / rect.width;
        const scaleY = this.canvasManager.canvas.height / rect.height;
        
        const canvasDeltaX = deltaX * scaleX;
        const canvasDeltaY = deltaY * scaleY;
        
        // 根据控制点计算新尺寸
        let newWidth = this.dragState.startWidth;
        let newHeight = this.dragState.startHeight;
        
        const handle = this.dragState.activeHandle;
        switch (handle.cornerIndex) {
            case 0: // 左上角
                newWidth -= canvasDeltaX;
                newHeight -= canvasDeltaY;
                break;
            case 1: // 右上角
                newWidth += canvasDeltaX;
                newHeight -= canvasDeltaY;
                break;
            case 2: // 右下角
                newWidth += canvasDeltaX;
                newHeight += canvasDeltaY;
                break;
            case 3: // 左下角
                newWidth -= canvasDeltaX;
                newHeight += canvasDeltaY;
                break;
        }
        
        // 保持宽高比（按住Shift键）
        if (event.shiftKey) {
            const aspectRatio = this.dragState.startWidth / this.dragState.startHeight;
            if (Math.abs(newWidth - this.dragState.startWidth) > Math.abs(newHeight - this.dragState.startHeight)) {
                newHeight = newWidth / aspectRatio;
            } else {
                newWidth = newHeight * aspectRatio;
            }
        }
        
        this.canvasManager.updateStickerSize(sticker, newWidth, newHeight);
        this.redrawCanvas();
    }
    
    // 开始旋转
    startRotate(event, handle) {
        const sticker = this.canvasManager.selectedSticker;
        if (!sticker) return;
        
        this.dragState.isDragging = true;
        this.dragState.dragType = 'rotate';
        this.dragState.startRotation = sticker.rotation || 0;
        
        // 计算初始角度
        const canvasCoords = this.canvasManager.screenToCanvas(event.clientX, event.clientY);
        const angle = Math.atan2(
            canvasCoords.y - sticker.y,
            canvasCoords.x - sticker.x
        );
        this.dragState.startAngle = angle;
        
        this.saveHistory();
    }
    
    // 更新旋转
    updateRotate(event) {
        const sticker = this.canvasManager.selectedSticker;
        if (!sticker) return;
        
        const canvasCoords = this.canvasManager.screenToCanvas(event.clientX, event.clientY);
        const currentAngle = Math.atan2(
            canvasCoords.y - sticker.y,
            canvasCoords.x - sticker.x
        );
        
        const deltaAngle = currentAngle - this.dragState.startAngle;
        let newRotation = this.dragState.startRotation + (deltaAngle * 180 / Math.PI);
        
        // 按住Shift键时，每15度对齐
        if (event.shiftKey) {
            newRotation = Math.round(newRotation / 15) * 15;
        }
        
        sticker.rotation = newRotation;
        this.canvasManager.calculateSelectionHandles(sticker);
        this.redrawCanvas();
    }
    
    // 结束拖拽
    endDrag() {
        this.dragState.isDragging = false;
        this.dragState.dragType = null;
        this.dragState.activeHandle = null;
        
        // 更新UI
        this.updateUI();
    }
    
    // 切换模式
    switchMode(mode) {
        this.state.mode = mode;
        if (mode === 'add') {
            this.selectSticker(null);
        }
        this.updateUI();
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