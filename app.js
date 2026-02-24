// app.js
App({
  onLaunch: function () {
    // 1. 初始化云开发环境
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        // env: '您的云开发环境ID', // 👈 建议填入真实的云开发环境ID
        traceUser: true,
      });
    }

    // 2. 定义全局数据结构
    this.globalData = {
      userInfo: null,
      openid: '',
      lifeStage: []
    };

    // 3. 检查用户是否已登录（本地缓存检查）
    this.checkUserStatus();
    
    // 4. 静默尝试获取 OpenID（用于后续云数据库操作）
    this.getOpenid();
  },

  /**
   * 获取当前用户的 OpenID
   */
  getOpenid: function() {
    wx.cloud.callFunction({
      name: 'login', // 需确保已部署名为 login 的云函数
      data: {},
      success: res => {
        // 兼容处理：支持不同版本的云函数返回结构
        const openid = res.result.openid || (res.result.userInfo && res.result.userInfo.openId);
        if (openid) {
          this.globalData.openid = openid;
          console.log('App 获取 OpenID 成功:', openid);
        }
      },
      fail: err => {
        // 如果报错，通常是因为云函数未部署或网络问题
        console.warn('静默获取 OpenID 失败，请检查 login 云函数是否部署:', err);
      }
    });
  },

  /**
   * 检查登录状态并处理自动跳转
   */
  checkUserStatus: function() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      // 如果有缓存，同步到全局变量
      this.globalData.userInfo = userInfo;
      this.globalData.lifeStage = wx.getStorageSync('lifeStage') || [];
    } else {
      // 如果没有缓存，说明未登录，强制跳转到登录页
      // 增加至 300ms 延迟，确保页面栈初始化完成，提高跳转稳定性
      setTimeout(() => {
        const pages = getCurrentPages();
        if (pages.length > 0) {
          const currentPage = pages[pages.length - 1];
          // 只有当前不在登录页时，才执行跳转
          if (currentPage && currentPage.route !== 'pages/login/login') {
            wx.reLaunch({
              url: '/pages/login/login',
            });
          }
        } else {
          // 兜底：如果页面栈尚未加载，直接尝试跳转
          wx.reLaunch({
            url: '/pages/login/login',
          });
        }
      }, 300);
    }
  }
});
