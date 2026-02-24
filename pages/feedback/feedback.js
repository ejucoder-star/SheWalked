const app = getApp();

Page({
  data: {
    content: '',
    submitting: false
  },

  /**
   * 监听输入框变化
   */
  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [field]: e.detail.value });
  },

  /**
   * 提交反馈内容
   */
  async submitFeedback() {
    const { content } = this.data;
    
    // 校验内容是否为空
    if (!content.trim()) {
      wx.showToast({ title: '请输入反馈内容', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });
    
    try {
      const db = wx.cloud.database();
      
      // 向云数据库 'feedbacks' 集合添加数据
      await db.collection('feedbacks').add({
        data: {
          content,
          createTime: db.serverDate(),
          userInfo: app.globalData.userInfo
        }
      });

      wx.showToast({ title: '提交成功', icon: 'success' });
      
      // 提交成功后延迟返回上一页
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      
    } catch (err) {
      console.error('提交反馈失败', err);
      wx.showModal({
        title: '提交失败',
        content: '请确保已在云开发控制台创建了名为 "feedbacks" 的集合，并检查网络连接。',
        showCancel: false
      });
    } finally {
      this.setData({ submitting: false });
    }
  }
});
