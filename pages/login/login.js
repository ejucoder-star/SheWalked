const app = getApp();

Page({
  data: {
    // 移除了手机号登录相关的 data 字段
  },

  /**
   * 微信一键登录
   */
  wechatLogin: function() {
    wx.login({
      success: (res) => {
        if (res.code) {
          wx.showLoading({ title: '登录中...' });
          // 调用云函数换取 openid
          wx.cloud.callFunction({
            name: 'login',
            data: { code: res.code },
            success: (cloudRes) => {
              wx.hideLoading();
              if (cloudRes.result && cloudRes.result.openid) {
                const openid = cloudRes.result.openid;
                app.globalData.openid = openid;
                console.log('OpenID 已保存到全局:', openid);
    
                // 登录成功，跳转到完善资料页
                this.handleLoginSuccess({ openid });
              } else {
                wx.showToast({ title: '登录失败', icon: 'none' });
              }
            },
            fail: (err) => {
              wx.hideLoading();
              console.error('获取 openid 失败', err);
              wx.showToast({ title: '登录失败', icon: 'none' });
            }
          });
        } else {
          wx.showToast({ title: '登录失败', icon: 'none' });
        }
      }
    });
  },

  /**
   * 统一登录成功跳转逻辑
   */
  handleLoginSuccess: function(userInfo) {
    app.globalData.userInfo = userInfo;
    wx.setStorageSync('userInfo', userInfo);
    wx.navigateTo({ 
      url: '/pages/profile-edit/profile-edit',
      fail: (err) => {
        console.error('跳转失败', err);
        wx.reLaunch({ url: '/pages/profile-edit/profile-edit' });
      }
    });
  }
});
