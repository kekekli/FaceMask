class CanvasManager {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.backgroundImage = null;
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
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
    }
    
    // 清空画布
    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.backgroundImage = null;
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
    }
    
    // 导出图片
    export(format = 'png', quality = 0.9) {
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
}