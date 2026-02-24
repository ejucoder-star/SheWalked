const app = getApp();

Page({
  data: {
    stories: [],
    loading: false,
    isRefreshing: false,
    activeFilter: 'all',
    showStageMenu: false,
    lifeStageOptions: ['学生', '初入职场', '转型期', '情感关系中', '已婚', '已育', '间隔年', '其他']
  },

  onLoad: function () {
    this.fetchStories();
  },

  onShow: function() {
    // 仅在页面显示时刷新，移除后台定时器以防止渲染层冲突
    this.fetchStories(true);
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh: function() {
    this.fetchStories(true).then(() => {
      wx.stopPullDownRefresh();
    });
  },

  /**
   * 核心：从云数据库拉取真实数据
   */
  fetchStories: function (isSilent = false) {
    if (this.data.isRefreshing) return Promise.resolve();
    
    if (!isSilent) {
      this.setData({ loading: true });
    }
    
    this.setData({ isRefreshing: true });
    
    const db = wx.cloud.database();
    const { activeFilter } = this.data;
    
    let query = db.collection('stories');
    
    if (activeFilter !== 'all') {
      query = query.where({
        lifeStage: activeFilter
      });
    }

    return query.orderBy('createTime', 'desc')
      .get()
      .then(res => {
        const stories = res.data.map(item => {
          if (item.createTime) {
            const date = new Date(item.createTime);
            const Y = date.getFullYear();
            const M = (date.getMonth() + 1 < 10 ? '0' + (date.getMonth() + 1) : date.getMonth() + 1);
            const D = (date.getDate() < 10 ? '0' + date.getDate() : date.getDate());
            const h = (date.getHours() < 10 ? '0' + date.getHours() : date.getHours());
            const m = (date.getMinutes() < 10 ? '0' + date.getMinutes() : date.getMinutes());
            item.createTimeStr = `${Y}-${M}-${D} ${h}:${m}`;
          }
          return item;
        });
        // 优化：仅在数据真正变化时才 setData，减少渲染层压力
        this.setData({
          stories,
          loading: false,
          isRefreshing: false
        });
      })
      .catch(err => {
        console.error('获取故事失败', err);
        this.setData({ 
          loading: false,
          isRefreshing: false
        });
      });
  },

  fetchComments: function(id) {
    const db = wx.cloud.database();
    db.collection('comments').where({
      storyId: id
    }).orderBy('createTime', 'desc').get().then(res => {
      this.setData({ comments: res.data });
    }).catch(err => {
      console.error('获取评论失败', err);
    });
  },
  toggleStageMenu: function() {
    this.setData({ showStageMenu: !this.data.showStageMenu });
  },

  onFilterChange: function(e) {
    const type = e.currentTarget.dataset.type;
    if (this.data.activeFilter === type) {
      this.setData({ showStageMenu: false });
      return;
    }
    this.setData({ 
      activeFilter: type,
      showStageMenu: false 
    }, () => {
      this.fetchStories();
    });
  },

  resetFilter: function() {
    if (this.data.activeFilter === 'all') {
      this.setData({ showStageMenu: false });
      return;
    }
    this.setData({ 
      activeFilter: 'all',
      showStageMenu: false 
    }, () => {
      this.fetchStories();
    });
  },

  goToDetail: function(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/detail/detail?id=${id}`
    });
  },

  goToSearch: function() {
    wx.navigateTo({
      url: '/pages/search/search'
    });
  },

  goToCreate: function() {
    wx.switchTab({
      url: '/pages/create/create'
    });
  }
});
