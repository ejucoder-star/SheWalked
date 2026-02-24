const app = getApp();

Page({
  data: {
    currentStep: 1,
    stepNames: ['背景与场景', '面临抉择', '决策逻辑', '实际结果', '回看与反思'],
    
    // 业务字段
    title: '',
    summary: '',
    lifeStage: '',
    lifeStages: ['学生', '初入职场', '转型期', '情感关系中', '已婚', '已育', '间隔年', '其他'],
    
    // storyContent 内部字段
    background: '',
    decision: '',
    logic: '',
    result: '',
    reflection: '',
    
    coverImage: '',
    isSubmitting: false,
    isEdit: false,
    storyId: '',
    isCollected:false
  },

  onLoad(options) {
    if (options.id) {
      this.setData({
        isEdit: true,
        storyId: options.id
      });
      wx.setNavigationBarTitle({ title: '编辑故事' });
      this.fetchStoryDetail(options.id);
    }
  },

  async fetchStoryDetail(id) {
    wx.showLoading({ title: '加载中...' });
    const db = wx.cloud.database();
    try {
      const res = await db.collection('stories').doc(id).get();
      const story = res.data;
      this.setData({
        title: story.title,
        summary: story.summary,
        lifeStage: story.lifeStage,
        coverImage: story.coverImage,
        background: story.storyContent.background,
        decision: story.storyContent.decision,
        logic: story.storyContent.logic,
        result: story.storyContent.result,
        reflection: story.storyContent.reflection
      });
      wx.hideLoading();
    } catch (err) {
      console.error('获取详情失败', err);
      wx.hideLoading();
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [field]: e.detail.value });
  },

  selectStage(e) {
    const { stage } = e.currentTarget.dataset;
    this.setData({ lifeStage: stage });
  },

  nextStep() {
    const { currentStep, title, summary, lifeStage, background, decision, logic, result } = this.data;
    
    // 分步校验
    if (currentStep === 1) {
      if (!title || !summary || !lifeStage || !background) {
        wx.showToast({ title: '请填写完整背景信息', icon: 'none' });
        return;
      }
    } else if (currentStep === 2) {
      if (!decision) {
        wx.showToast({ title: '请填写你的抉择', icon: 'none' });
        return;
      }
    } else if (currentStep === 3) {
      if (!logic) {
        wx.showToast({ title: '请填写决策逻辑', icon: 'none' });
        return;
      }
    } else if (currentStep === 4) {
      if (!result) {
        wx.showToast({ title: '请填写实际结果', icon: 'none' });
        return;
      }
    }

    this.setData({ currentStep: currentStep + 1 });
    wx.pageScrollTo({ scrollTop: 0, duration: 300 });
  },

  prevStep() {
    this.setData({ currentStep: this.data.currentStep - 1 });
    wx.pageScrollTo({ scrollTop: 0, duration: 300 });
  },
  saveDraft() {
    const { title, summary, lifeStage, background, decision, logic, result, reflection, coverImage} = this.data;
    const hasData = title || summary || lifeStage || background || decision || logic || result || reflection || coverImage;
    if (!hasData) {
      wx.showToast({
        title: '没有数据需要保存',
        icon: 'none'
      });
      return;
    }
    wx.setStorageSync('lastStoryDraft', {
      title,
      summary,
      lifeStage,
      background,
      decision,
      logic,
      result,
      reflection,
      coverImage
    });
    wx.showToast({
      title: '数据已保存',
      icon: 'success'
    });
    setTimeout(() => {
      wx.switchTab({ url: '/pages/index/index' });
    }, 300);
  },
  goBack() {
    wx.showModal({
      title: '退出编辑',
      content: '退出后内容将不会保存，确定吗？',
      success: (res) => {
        if (res.confirm) {
          if (this.data.isEdit) {
            wx.navigateBack();
          } else {
            this.setData({
              currentStep: 1,
              title: '', summary: '', lifeStage: '', background: '', 
              decision: '', logic: '', result: '', reflection: '', 
              coverImage: '', isSubmitting: false
            });
            wx.switchTab({ url: '/pages/index/index' });
          }
        }
      }
    });
  },

  async chooseImage() {
    try {
      const res = await wx.chooseImage({ count: 1, sizeType: ['compressed'] });
      const filePath = res.tempFilePaths[0];
      
      wx.showLoading({ title: '上传中...' });
      const uploadRes = await wx.cloud.uploadFile({
        cloudPath: `stories/${Date.now()}-${Math.floor(Math.random() * 1000)}.jpg`,
        filePath: filePath
      });
      
      this.setData({ coverImage: uploadRes.fileID });
      wx.hideLoading();
    } catch (err) {
      console.error('上传失败', err);
      wx.hideLoading();
    }
  },

  async submitStory() {
    const { title, summary, lifeStage, background, decision, logic, result, reflection, coverImage, isEdit, storyId ,isCollected,isLikes} = this.data;

    if (!reflection) {
      wx.showToast({ title: '请填写最后一步反思', icon: 'none' });
      return;
    }
    
    this.setData({ isSubmitting: true });
    wx.showLoading({ title: isEdit ? '保存中...' : '发布中...' });
    const db = wx.cloud.database();
    try {
      const storyData = {
        title,
        summary,
        lifeStage,
        coverImage: coverImage || '',
        storyContent: {
          background,
          decision,
          logic,
          result,
          reflection
        },
        isCollected,
        isLikes,
        updateTime: db.serverDate()
      };

      if (isEdit) {
        await db.collection('stories').doc(storyId).update({
          data: storyData
        });
      } else {
        await db.collection('stories').add({
          data: {
            ...storyData,
            authorName: app.globalData.userInfo?.nickName || '匿名用户',
            authorAvatar: app.globalData.userInfo?.avatarUrl || '',
            createTime: db.serverDate(),
            likes: 0,
            collections: 0
          }
        });
      }

      wx.hideLoading();
      wx.showToast({ title: isEdit ? '保存成功' : '发布成功' });
      
      // 重置状态
      this.setData({
        currentStep: 1,
        title: '', summary: '', lifeStage: '', background: '', 
        decision: '', logic: '', result: '', reflection: '', 
        coverImage: '', isSubmitting: false
      });

      setTimeout(() => {
        if (isEdit) {
          wx.navigateBack();
        } else {
          wx.switchTab({ url: '/pages/index/index' });
        }
      }, 1500);
    } catch (err) {
      console.error('保存失败', err);
      wx.hideLoading();
      this.setData({ isSubmitting: false });
      wx.showModal({
        title: '保存失败',
        content: '请检查云开发环境配置及 stories 集合权限',
        showCancel: false
      });
    }
  }
});