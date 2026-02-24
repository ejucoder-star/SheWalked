const app = getApp();

Page({
  data: {
    keyword: '',
    hotKeys: ['职场转型', '异地恋', '考研', '生育选择', '数字游民'],
    history: [],
    results: [],
    isSearching: false,
    isCollectionMode: false,
    isMineMode: false,
    loading: false,
    isProcessing: false
  },

  onLoad: function (options) {
    const history = wx.getStorageSync('searchHistory') || [];
    this.setData({ history });

    if (options.mode === 'collections') {
      wx.setNavigationBarTitle({ title: '我的收藏' });
      this.setData({ isCollectionMode: true, isSearching: true });
      this.fetchCollections();
    } else if (options.mode === 'stories') {
      wx.setNavigationBarTitle({ title: '我的故事' });
      this.setData({ isMineMode: true, isSearching: true });
      this.fetchMyStories();
    }
  },

  async fetchCollections() {
    if (this.data.loading) return;
    this.setData({ loading: true });
    const db = wx.cloud.database();
    try {
      // 获取当前用户 openid
      const openid = getApp().globalData.openid || wx.getStorageSync('openid');
      if (!openid) {
        console.error('用户未登录，无法获取收藏数据');
        this.setData({ results: [], loading: false });
        return;
      }
  
      // 查询当前用户的收藏记录（确保 isCollected 为 true）
      const collRes = await db.collection('collections').where({
        _openid: openid,
        isCollected: true  // 确保收藏状态为 true
      }).get();
      
      if (collRes.data.length === 0) {
        this.setData({ results: [], loading: false });
        return;
      }
  
      // 提取收藏的故事 ID
      const storyIds = collRes.data.map(item => item.storyId);
      
      // 根据 ID 获取故事详情
      const storyRes = await db.collection('stories').where({
        _id: db.command.in(storyIds)
      }).get();
  
      this.setData({
        results: storyRes.data,
        loading: false
      });
    } catch (err) {
      console.error('获取收藏失败', err);
      this.setData({ loading: false });
    }
  },

  async fetchMyStories() {
    if (this.data.loading) return;
    this.setData({ loading: true });
    const db = wx.cloud.database();
    try {
      // 显式查询当前用户数据
      const openid = getApp().globalData.openid || wx.getStorageSync('openid');
      if (!openid) {
        console.error('用户未登录，无法获取统计数据');
        return;
      }
      const res = await db.collection('stories').where({
        _openid: openid
      }).orderBy('createTime', 'desc').get();

      this.setData({
        results: res.data,
        loading: false
      });
    } catch (err) {
      console.error('获取我的故事失败', err);
      this.setData({ loading: false });
    }
  },

  onSearchInput: function(e) {
    const val = e.detail.value;
    this.setData({ keyword: val });
    if (!val && !this.data.isCollectionMode && !this.data.isMineMode) {
      this.setData({ results: [], isSearching: false });
    }
  },

  clearSearch: function() {
    this.setData({ keyword: '', results: [], isSearching: false });
    if (this.data.isCollectionMode) {
      this.fetchCollections();
    } else if (this.data.isMineMode) {
      this.fetchMyStories();
    }
  },

  goBack: function() {
    wx.navigateBack();
  },

  tapTag: function(e) {
    const val = e.currentTarget.dataset.val;
    this.setData({ keyword: val }, () => {
      this.doSearch();
    });
  },

  doSearch: function() {
    const key = this.data.keyword.trim();
    if (!key || this.data.loading) return;

    let history = this.data.history;
    history = [key, ...history.filter(i => i !== key)].slice(0, 10);
    this.setData({ history, isSearching: true, loading: true });
    wx.setStorageSync('searchHistory', history);

    const db = wx.cloud.database();
    const _ = db.command;
    
    let query = {
      $or: [
        { title: db.RegExp({ regexp: key, options: 'i' }) },
        { 'storyContent.background': db.RegExp({ regexp: key, options: 'i' }) },
        { lifeStage: db.RegExp({ regexp: key, options: 'i' }) }
      ]
    };

    // 如果是在我的故事模式下搜索，增加 openid 限制
    if (this.data.isMineMode) {
      query._openid = '{openid}';
    }

    db.collection('stories').where(query).get().then(res => {
      this.setData({ results: res.data, loading: false });
    }).catch(err => {
      console.error('搜索失败', err);
      this.setData({ loading: false });
    });
  },

  clearHistory: function() {
    this.setData({ history: [] });
    wx.removeStorageSync('searchHistory');
  },

  goToDetail: function(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/detail/detail?id=${id}`
    });
  },

  editStory: function(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/edit/edit?id=${id}`
    });
  },

  deleteStory: function(e) {
    if (this.data.isProcessing) return;
    const id = e.currentTarget.dataset.id;
    console.log("shuc11111",id)
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个故事吗？删除后不可恢复。',
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          this.setData({ isProcessing: true });
          wx.showLoading({ title: '正在删除' });
          const db = wx.cloud.database();
          try {
            await db.collection('stories').doc(id).remove();
            await db.collection('collections').where({
              storyId: id
            }).remove();
            wx.hideLoading();
            wx.showToast({ title: '已删除' });
            this.setData({ isProcessing: false });
            this.fetchMyStories(); 
          } catch (err) {
            wx.hideLoading();
            this.setData({ isProcessing: false });
            wx.showToast({ title: '删除失败', icon: 'none' });
            console.error('删除故事失败', err);
          }
        }
      }
    });
  }
});
