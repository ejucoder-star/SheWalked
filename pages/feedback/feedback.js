const app = getApp();

Page({
  data: {
    content: '',
    contact: '',
    submitting: false
  },

  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [field]: e.detail.value });
  },

  async submitFeedback() {
    const { content, contact } = this.data;
    if (!content.trim()) {
      wx.showToast({ title: '请输入反馈内容', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });
    try {
      const db = wx.cloud.database();
      await db.collection('feedbacks').add({
        data: {
          content,
          contact,
          createTime: db.serverDate(),
          userInfo: app.globalData.userInfo
        }
      });

      wx.showToast({ title: '提交成功', icon: 'success' });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (err) {
      console.error('提交反馈失败', err);
      wx.showModal({
        title: '提交失败',
        content: '请确保已在云开发控制台创建了名为 "feedbacks" 的集合。',
        showCancel: false
      });
    } finally {
      this.setData({ submitting: false });
    }
  }
});
