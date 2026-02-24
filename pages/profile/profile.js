const app = getApp();

Page({
  data: {
    userInfo: null,
    statsResult:null,
    lifeStages: [],
    stats: {
      stories: 0,
      resonances: 0,
      collections: 0
    }
  },

  onShow: function () {
    this.setData({
      userInfo: app.globalData.userInfo,
      lifeStages: app.globalData.lifeStage || []
    });
    // 强制刷新统计数据
    this.fetchStats();
  },

  fetchStats: async function() {
    const db = wx.cloud.database();
    const _ = db.command;
    
    try {
      // 1. 获取当前用户的 openid
      const openid = getApp().globalData.openid || wx.getStorageSync('openid');
      if (!openid) {
        console.error('用户未登录，无法获取统计数据');
        return;
      }
  
      // 2. 获取我发布的故事数量
      const myStoriesRes = await db.collection('stories').where({
        _openid: openid
      }).get();
      const storiesCount = myStoriesRes.data.length;
  
      // 3. 计算获得共鸣（点赞总数）
      const resonances = myStoriesRes.data.reduce((acc, cur) => acc + (cur.likes || 0), 0);
  
      // 4. 获取我的收藏数量
      const collectionsRes = await db.collection('collections').where({
        _openid: openid,
        isCollected: db.command.and(
          db.command.exists(true),
          db.command.eq(true)
        )
      }).count();
      const collectionsCount = collectionsRes.total;
  
      // 5. 更新数据
      this.setData({
        'stats.stories': storiesCount,
        'stats.resonances': resonances,
        'stats.collections': collectionsCount
      });
  
      console.log('统计数据更新成功:', this.data.stats);
    } catch (err) {
      console.error('获取统计数据失败', err);
      
      // 降级方案：如果 count() 报错，尝试用 get() 兜底
      db.collection('stories').where({
        _openid: getApp().globalData.openid || wx.getStorageSync('openid')
      }).get().then(res => {
        this.setData({
          'stats.stories': res.data.length,
          'stats.resonances': res.data.reduce((acc, cur) => acc + (cur.likes || 0), 0)
        });
      });
    }
  },
  goToEditProfile: function() {
    wx.navigateTo({ url: '/pages/profile-edit/profile-edit' });
  },

  goToMyCollections: function() {
    wx.navigateTo({ url: '/pages/search/search?mode=collections' });
  },

  goToMyStories: function() {
    wx.navigateTo({ url: '/pages/search/search?mode=stories' });
  },

  goToOnboarding: function() {
    wx.navigateTo({ url: '/pages/onboarding/onboarding' });
  },

  goToFeedback: function() {
    wx.navigateTo({ url: '/pages/feedback/feedback' });
  },

  goToAbout: function() {
    wx.showModal({
      title: '关于 SheWalked',
      content: 'SheWalked 是一个女性真实人生故事社区。你可以在这里记录、复盘自己的人生选择，也可以查找与你境况相似的故事作为参考。',
      showCancel: false
    });
  }
});
