class StickerManager {
    constructor(app) {
        this.app = app;
        this.stickerGrid = document.getElementById('stickerGrid');
        this.customInput = document.getElementById('customStickerInput');
        
        this.stickers = {
            emoji: [
                '😀', '😂', '😍', '😎', '🤔', '😭', '😡', '🥳',
                '😷', '🤗', '😴', '🤤', '🥺', '😈', '👻', '💀',
                '🤪', '😜', '🤯', '🥰', '😋', '😤', '🤮', '🤠'
            ],
            decorations: [
                '⭐', '❤️', '💖', '✨', '🌟', '💫', '🌈', '🎉',
                '🎊', '🎁', '🎈', '🌺', '🌸', '🌼', '🦋', '👑',
                '💎', '🔥', '⚡', '🌙', '☀️', '🌻', '🌷', '🌹'
            ],
            text: [
                '赞', '棒', '666', 'OK', 'NICE', 'COOL', 'WOW', 'OMG',
                'YES', 'NO', 'LOVE', 'HAPPY', '牛', '绝了', '哈哈', '加油'
            ]
        };
        
        this.currentCategory = 'emoji';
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
            if (e.target.files[0]) {
                this.handleCustomSticker(e.target.files[0]);
            }
        });
    }
    
    loadDefaultStickers() {
        this.displayStickers('emoji');
    }
    
    switchCategory(category) {
        this.currentCategory = category;
        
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
        
        stickers.forEach((sticker, index) => {
            const item = document.createElement('div');
            item.className = 'sticker-item';
            item.dataset.category = category;
            item.dataset.index = index;
            
            if (category === 'text') {
                // 文字贴图
                item.innerHTML = `<span style="font-size: 20px; font-weight: bold; color: #333;">${sticker}</span>`;
                item.dataset.type = 'text';
                item.dataset.content = sticker;
            } else {
                // Emoji贴图
                item.innerHTML = `<span style="font-size: 32px;">${sticker}</span>`;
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
        
        // 生成贴图数据
        let stickerSrc;
        
        if (item.dataset.type === 'custom') {
            // 自定义图片贴图
            stickerSrc = item.querySelector('img').src;
        } else if (item.dataset.type === 'emoji') {
            // Emoji贴图
            stickerSrc = Utils.emojiToCanvas(item.dataset.content, 100);
        } else if (item.dataset.type === 'text') {
            // 文字贴图
            stickerSrc = Utils.textToCanvas(item.dataset.content, 100);
        }
        
        // 设置选中的贴图
        this.app.state.selectedSticker = stickerSrc;
        
        // 更新UI提示
        Utils.showToast('贴图已选择，点击图片添加贴图', 'success');
    }
    
    handleCustomSticker(file) {
        if (!Utils.validateImageFile(file)) {
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (e) => {
            // 创建自定义贴图项
            const item = document.createElement('div');
            item.className = 'sticker-item';
            item.dataset.type = 'custom';
            item.innerHTML = `<img src="${e.target.result}" style="width: 90%; height: 90%; object-fit: contain;">`;
            
            item.addEventListener('click', () => {
                this.selectSticker(item);
            });
            
            // 添加到当前分类的贴图网格最前面
            if (this.stickerGrid.firstChild) {
                this.stickerGrid.insertBefore(item, this.stickerGrid.firstChild);
            } else {
                this.stickerGrid.appendChild(item);
            }
            
            // 自动选中新添加的贴图
            this.selectSticker(item);
            
            Utils.showToast('自定义贴图添加成功！', 'success');
        };
        
        reader.onerror = () => {
            Utils.showToast('自定义贴图读取失败', 'error');
        };
        
        reader.readAsDataURL(file);
        
        // 清空input以允许重复选择同一文件
        this.customInput.value = '';
    }
    
    // 清除选中状态
    clearSelection() {
        document.querySelectorAll('.sticker-item').forEach(el => {
            el.classList.remove('selected');
        });
        this.app.state.selectedSticker = null;
    }
    
    // 获取当前选中的贴图
    getSelectedSticker() {
        const selected = document.querySelector('.sticker-item.selected');
        return selected;
    }
}