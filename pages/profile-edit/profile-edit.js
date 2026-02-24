const app = getApp();

Page({
  data: {
    avatarUrl: '',
    nickName: ''
  },

  onLoad() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      this.setData({
        avatarUrl: userInfo.avatarUrl,
        nickName: userInfo.nickName
      });
    }
  },

  onChooseAvatar(e) {
    const { avatarUrl } = e.detail;
    this.setData({ avatarUrl });
  },

  onNicknameBlur(e) {
    this.setData({ nickName: e.detail.value });
  },

  saveProfile() {
    const { avatarUrl, nickName } = this.data;
    if (!avatarUrl || !nickName) {
      wx.showToast({ title: '请完善头像和昵称', icon: 'none' });
      return;
    }

    const userInfo = { avatarUrl, nickName };
    app.globalData.userInfo = userInfo;
    wx.setStorageSync('userInfo', userInfo);
    wx.showLoading({ title: '保存中...' });
    
    // 模拟保存成功
    setTimeout(() => {
      wx.hideLoading();
      if (!wx.getStorageSync('onboarded')) {
        wx.reLaunch({ url: '/pages/onboarding/onboarding' });
      } else {
        wx.switchTab({ url: '/pages/index/index' });
      }
    }, 1000);
  }
});
