const app = getApp();

Page({
  data: {
    story: null,
    loading: true,
    isLiked: false,
    isCollected:false,
    comments: [],
    commentVal: '',
    id: ''
  },

  onLoad: function (options) {
    const id = options.id;
    console.log('shc',id)
    if (!id) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1500);
      return;
    }
    this.setData({ id });
    this.fetchStoryDetail(id);
    this.fetchComments(id);
    this.checkInteractions(this.data.id);
  },

  /**
   * 核心：从云数据库拉取真实数据
   * 统一字段：storyContent (background, decision, logic, result, reflection)
   * 严禁使用任何 Mock 数据
   */
  fetchStoryDetail: function (id) {
    this.setData({ loading: true });
    const db = wx.cloud.database();
    return db.collection('stories').doc(id).get().then(res => {
      const story = res.data;
      // 格式化时间
      if (story.createTime) {
        const date = new Date(story.createTime);
        story.createTimeStr = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
      }
      
      // 保存当前的 isCollected 状态，避免被覆盖
      const currentIsCollected = this.data.isCollected;
      
      this.setData({ 
        story,
        isCollected: currentIsCollected, // 保持当前的收藏状态
        loading: false 
      });
      
      return Promise.resolve();
    }).catch(err => {
      console.error('获取详情失败', err);
      wx.showModal({
        title: '提示',
        content: '该故事不存在或已被删除',
        showCancel: false,
        success: () => wx.navigateBack()
      });
      return Promise.reject(err);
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
  submitComment: function() {
    const { commentVal, id } = this.data;
    const openid = getApp().globalData.openid || wx.getStorageSync('openid');
    
    if (!commentVal.trim()) {
      wx.showToast({ title: '请输入评论内容', icon: 'none' });
      return;
    }
    
    if (!openid) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }
    
    const db = wx.cloud.database();
    
    db.collection('comments').add({
      data: {
        storyId: id,
        content: commentVal.trim(),
        createTime: db.serverDate()
      }
    }).then(() => {
      this.setData({ commentVal: '' });
      this.fetchComments(id); 
      wx.showToast({ title: '评论成功' });
    }).catch(err => {
      console.error('提交评论失败', err);
      wx.showToast({ title: '评论失败', icon: 'none' });
    });
  },
  checkInteractions: function(id) {
    const db = wx.cloud.database();
    const openid = getApp().globalData.openid || wx.getStorageSync('openid');
    console.log('输出',openid)
    if (!openid) {
      console.error('用户未登录，无法获取统计数据');
      return;
    }
  
    // 检查收藏状态
    db.collection('collections').where({
      _openid: openid,
      storyId: id
    }).count().then(res => {
      this.setData({ isCollected: res.total > 0 });
    }).catch(err => {
      console.error('检查收藏状态失败', err);
    });
  
    // 检查当前用户是否已点赞（基于本地存储或云端记录）
    // 由于 userInteractions 集合不存在，我们使用本地缓存来记录用户点赞状态
    const userLikedKey = `liked_story_${id}_${openid}`;
    const hasUserLiked = wx.getStorageSync(userLikedKey) || false;
    this.setData({ isLiked: hasUserLiked });
  
    // 获取故事总点赞数
    db.collection('stories').doc(id).get().then(res => {
      // const story = res.data;
    }).catch(err => {
      console.error('检查故事点赞数失败', err);
    });
  },
  

  onCommentInput: function(e) {
    this.setData({ commentVal: e.detail.value });
  },

  toggleLike: function() {
    const db = wx.cloud.database();
    const _ = db.command;
    const { id } = this.data;
    const openid = getApp().globalData.openid || wx.getStorageSync('openid');
    
    if (!openid) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }
  
    const isLiked = !this.data.isLiked;
    const userLikedKey = `liked_story_${id}_${openid}`;
    
    // 更新 stories 文档中的点赞数
    db.collection('stories').doc(id).update({
      data: {
        likes: isLiked ? _.inc(1) : _.inc(-1)
      }
    }).then(() => {
      // 更新本地缓存中的点赞状态
      wx.setStorageSync(userLikedKey, isLiked);
      
      // 更新本地数据
      const story = this.data.story;
      story.likes = isLiked ? (story.likes + 1) : Math.max(0, story.likes - 1);
      this.setData({ 
        isLiked: isLiked,
        story: story
      });
      wx.vibrateShort();
    }).catch(err => {
      console.error('更新点赞失败', err);
      wx.showToast({ title: '操作失败', icon: 'none' });
    });
  },
  
  toggleCollect: function() {
    const db = wx.cloud.database();
    const isCurrentlyCollected = this.data.isCollected;
    const openid = getApp().globalData.openid || wx.getStorageSync('openid');
    const { story, id } = this.data;
    if (!isCurrentlyCollected) {
      // 检查是否已收藏
      db.collection('collections').where({
        _openid: openid,
        storyId: id
      }).count().then(countRes => {
        if (countRes.total === 0) {
          // 添加新收藏记录，并显式设置 isCollected: true
          db.collection('collections').add({
            data: {
              storyId: id,
              title: story.title,
              coverImage: story.coverImage,
              isCollected: true, 
              createTime: db.serverDate()
            }
          }).then(() => {
            this.setData({ isCollected: true });
            wx.showToast({ title: '已收藏' });
          }).catch(err => {
            wx.showToast({ title: '收藏失败', icon: 'none' });
          });
        } else {
          // 已存在记录，直接更新前端状态
          this.setData({ isCollected: true });
          wx.showToast({ title: '已收藏' });
        }
      });
    } else {
      // 取消收藏 - 删除记录
      db.collection('collections').where({
        storyId: id
      }).remove().then(() => {
        this.setData({ isCollected: false });
        wx.showToast({ title: '已取消收藏' });
      }).catch(err => {
        wx.showToast({ title: '取消收藏失败', icon: 'none' });
      });
    }
  }
});
