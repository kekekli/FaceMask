class CanvasManager {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.backgroundImage = null;
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        
        // 选中状态相关
        this.selectedSticker = null;
        this.selectionHandles = [];
        this.handleSize = 8;
    }
    
    // 设置背景图片
    setBackgroundImage(image) {
        this.backgroundImage = image;
        
        // 调整画布尺寸和缩放
        this.adjustCanvasSize(image);
        
        // 绘制背景
        this.drawBackground();
    }
    
    adjustCanvasSize(image) {
        const container = this.canvas.parentElement;
        const containerRect = container.getBoundingClientRect();
        const maxWidth = Math.min(containerRect.width - 40, 800);
        const maxHeight = Math.min(containerRect.height - 40, 600);
        
        let width = image.width;
        let height = image.height;
        
        // 计算缩放比例
        this.scale = 1;
        if (width > maxWidth || height > maxHeight) {
            this.scale = Math.min(maxWidth / width, maxHeight / height);
            width *= this.scale;
            height *= this.scale;
        }
        
        // 设置画布尺寸
        this.canvas.width = width;
        this.canvas.height = height;
        
        // 计算偏移量（用于居中显示）
        this.offsetX = 0;
        this.offsetY = 0;
        
        // 设置高质量渲染
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = 'high';
    }
    
    drawBackground() {
        if (!this.backgroundImage) return;
        
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.drawImage(
            this.backgroundImage,
            0, 0,
            this.canvas.width,
            this.canvas.height
        );
    }
    
    // 添加贴图
    addSticker(sticker) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                this.drawSticker(img, sticker);
                resolve();
            };
            img.onerror = () => {
                console.error('Failed to load sticker:', sticker.src);
                resolve();
            };
            img.src = sticker.src;
        });
    }
    
    drawSticker(img, sticker) {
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
    }
    
    // 重绘画布
    async redraw(stickers) {
        // 绘制背景
        this.drawBackground();
        
        // 重绘所有贴图
        for (const sticker of stickers) {
            await this.addSticker(sticker);
        }
        
        // 绘制选中状态
        this.drawSelection();
    }
    
    // 清空画布
    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.backgroundImage = null;
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
    }
    
    // 导出图片（优先使用PNG保证质量）
    export(format = 'png', quality = 1) {
        // PNG格式不需要quality参数（无损压缩）
        if (format === 'png') {
            return this.canvas.toDataURL('image/png');
        }
        // JPEG格式保留quality选项
        return this.canvas.toDataURL(`image/${format}`, quality);
    }
    
    // 将屏幕坐标转换为画布坐标
    screenToCanvas(screenX, screenY) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        return {
            x: (screenX - rect.left) * scaleX,
            y: (screenY - rect.top) * scaleY
        };
    }
    
    // 检查点是否在画布范围内
    isPointInCanvas(x, y) {
        return x >= 0 && x <= this.canvas.width && y >= 0 && y <= this.canvas.height;
    }
    
    // 获取画布中心点
    getCenter() {
        return {
            x: this.canvas.width / 2,
            y: this.canvas.height / 2
        };
    }
    
    // 设置选中的贴图
    setSelectedSticker(sticker) {
        this.selectedSticker = sticker;
        if (sticker) {
            this.calculateSelectionHandles(sticker);
        } else {
            this.selectionHandles = [];
        }
    }
    
    // 计算选中框控制点位置
    calculateSelectionHandles(sticker) {
        const hw = sticker.width / 2;
        const hh = sticker.height / 2;
        const cos = Math.cos(sticker.rotation * Math.PI / 180);
        const sin = Math.sin(sticker.rotation * Math.PI / 180);
        
        // 四个角的控制点（相对于贴图中心）
        const corners = [
            {x: -hw, y: -hh, cursor: 'nw-resize', type: 'corner'},
            {x: hw, y: -hh, cursor: 'ne-resize', type: 'corner'},
            {x: hw, y: hh, cursor: 'se-resize', type: 'corner'},
            {x: -hw, y: hh, cursor: 'sw-resize', type: 'corner'}
        ];
        
        this.selectionHandles = corners.map((corner, index) => {
            // 应用旋转变换
            const rotatedX = corner.x * cos - corner.y * sin;
            const rotatedY = corner.x * sin + corner.y * cos;
            
            return {
                x: sticker.x + rotatedX,
                y: sticker.y + rotatedY,
                cursor: corner.cursor,
                type: corner.type,
                cornerIndex: index
            };
        });
        
        // 添加旋转控制点（在顶部）
        const rotateDistance = hh + 25; // 距离顶部25像素
        const rotateX = 0 * cos - (-rotateDistance) * sin;
        const rotateY = 0 * sin + (-rotateDistance) * cos;
        
        this.selectionHandles.push({
            x: sticker.x + rotateX,
            y: sticker.y + rotateY,
            cursor: 'grab',
            type: 'rotate',
            isRotateHandle: true
        });
    }
    
    // 绘制选中状态
    drawSelection() {
        if (!this.selectedSticker) return;
        
        this.ctx.save();
        
        // 绘制选中边框
        this.ctx.strokeStyle = '#667eea';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([5, 5]);
        
        const sticker = this.selectedSticker;
        const hw = sticker.width / 2;
        const hh = sticker.height / 2;
        
        this.ctx.translate(sticker.x, sticker.y);
        this.ctx.rotate(sticker.rotation * Math.PI / 180);
        
        // 绘制边框
        this.ctx.strokeRect(-hw, -hh, sticker.width, sticker.height);
        
        this.ctx.restore();
        
        // 绘制控制点
        this.drawSelectionHandles();
    }
    
    // 绘制控制点
    drawSelectionHandles() {
        this.ctx.save();
        
        this.selectionHandles.forEach(handle => {
            if (handle.isRotateHandle) {
                // 绘制旋转控制点（圆形）
                this.ctx.fillStyle = '#667eea';
                this.ctx.strokeStyle = '#ffffff';
                this.ctx.lineWidth = 2;
                this.ctx.setLineDash([]);
                this.ctx.beginPath();
                this.ctx.arc(handle.x, handle.y, 6, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.stroke();
                
                // 绘制连接线
                if (this.selectedSticker) {
                    this.ctx.strokeStyle = '#667eea';
                    this.ctx.setLineDash([2, 2]);
                    this.ctx.beginPath();
                    this.ctx.moveTo(this.selectedSticker.x, this.selectedSticker.y - this.selectedSticker.height/2);
                    this.ctx.lineTo(handle.x, handle.y);
                    this.ctx.stroke();
                }
            } else {
                // 原有的方形控制点
                this.ctx.fillStyle = '#667eea';
                this.ctx.strokeStyle = '#ffffff';
                this.ctx.lineWidth = 2;
                this.ctx.setLineDash([]);
                this.ctx.fillRect(
                    handle.x - this.handleSize / 2,
                    handle.y - this.handleSize / 2,
                    this.handleSize,
                    this.handleSize
                );
                this.ctx.strokeRect(
                    handle.x - this.handleSize / 2,
                    handle.y - this.handleSize / 2,
                    this.handleSize,
                    this.handleSize
                );
            }
        });
        
        this.ctx.restore();
    }
    
    // 碰撞检测：检查点是否在贴图内
    hitTestSticker(x, y, sticker) {
        // 将点转换到贴图的本地坐标系
        const cos = Math.cos(-sticker.rotation * Math.PI / 180);
        const sin = Math.sin(-sticker.rotation * Math.PI / 180);
        const dx = x - sticker.x;
        const dy = y - sticker.y;
        const localX = dx * cos - dy * sin;
        const localY = dx * sin + dy * cos;
        
        // 检查是否在贴图边界内
        return Math.abs(localX) <= sticker.width / 2 && 
               Math.abs(localY) <= sticker.height / 2;
    }
    
    // 检查点击是否在控制点上
    hitTestHandle(x, y) {
        for (const handle of this.selectionHandles) {
            const dx = x - handle.x;
            const dy = y - handle.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance <= this.handleSize) {
                return handle;
            }
        }
        return null;
    }
    
    // 查找点击位置的贴图（从上到下）
    findStickerAtPoint(x, y, stickers) {
        // 从数组末尾开始查找（最后绘制的在最上层）
        for (let i = stickers.length - 1; i >= 0; i--) {
            if (this.hitTestSticker(x, y, stickers[i])) {
                return stickers[i];
            }
        }
        return null;
    }
    
    // 更新选中贴图位置
    updateStickerPosition(sticker, newX, newY) {
        sticker.x = newX;
        sticker.y = newY;
        
        // 更新控制点位置
        if (this.selectedSticker === sticker) {
            this.calculateSelectionHandles(sticker);
        }
    }
    
    // 更新选中贴图尺寸
    updateStickerSize(sticker, newWidth, newHeight) {
        // 设置最小尺寸
        const minSize = 20;
        sticker.width = Math.max(minSize, Math.abs(newWidth));
        sticker.height = Math.max(minSize, Math.abs(newHeight));
        
        // 更新控制点位置
        if (this.selectedSticker === sticker) {
            this.calculateSelectionHandles(sticker);
        }
    }
    
    // 获取鼠标指针样式
    getCursorStyle(x, y) {
        const handle = this.hitTestHandle(x, y);
        if (handle) {
            return handle.cursor;
        }
        
        if (this.selectedSticker && this.hitTestSticker(x, y, this.selectedSticker)) {
            return 'move';
        }
        
        return 'default';
    }
}