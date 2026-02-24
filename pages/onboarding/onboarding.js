const app = getApp();

Page({
  data: {
    step: 1,
    lifeStages: ['学生', '初入职场', '转型期', '情感关系中', '已婚', '已育', '间隔年'],
    decisionTypes: ['职业发展', '学业深造', '城市迁移', '亲密关系', '自我成长', '财务管理'],
    selectedStages: {},
    selectedDecisions: {},
    customStage: '',
    showModal: false,
    tempCustom: ''
  },

  toggleStage: function(e) {
    const val = e.currentTarget.dataset.value;
    const selected = this.data.selectedStages;
    selected[val] = !selected[val];
    this.setData({ selectedStages: selected });
  },

  toggleDecision: function(e) {
    const val = e.currentTarget.dataset.value;
    const selected = this.data.selectedDecisions;
    selected[val] = !selected[val];
    this.setData({ selectedDecisions: selected });
  },

  showCustomInput: function() {
    this.setData({ showModal: true });
  },

  hideModal: function() {
    this.setData({ showModal: false });
  },

  onInputCustom: function(e) {
    this.setData({ tempCustom: e.detail.value });
  },

  confirmCustom: function() {
    if (this.data.tempCustom) {
      const selected = this.data.selectedStages;
      selected[this.data.tempCustom] = true;
      this.setData({
        customStage: this.data.tempCustom,
        selectedStages: selected,
        showModal: false
      });
    }
  },

  nextStep: function() {
    if (this.data.step === 1) {
      const selectedCount = Object.values(this.data.selectedStages).filter(v => v).length;
      if (selectedCount === 0) {
        wx.showToast({ title: '请至少选择一个阶段', icon: 'none' });
        return;
      }
      this.setData({ step: 2 });
    } else {
      const selectedCount = Object.values(this.data.selectedDecisions).filter(v => v).length;
      if (selectedCount === 0) {
        wx.showToast({ title: '请至少选择一个关注类型', icon: 'none' });
        return;
      }
      this.finishOnboarding();
    }
  },

  finishOnboarding: function() {
    const stages = Object.keys(this.data.selectedStages).filter(k => this.data.selectedStages[k]);
    const decisions = Object.keys(this.data.selectedDecisions).filter(k => this.data.selectedDecisions[k]);
    
    // 保存到全局和本地
    app.globalData.lifeStage = stages;
    wx.setStorageSync('lifeStage', stages);
    wx.setStorageSync('onboarded', true);

    // 如果已登录，更新云端数据库
    if (app.globalData.userInfo) {
      const db = wx.cloud.database();
      db.collection('users').where({
        _openid: '{openid}'
      }).update({
        data: {
          lifeStages: stages,
          interestedDecisions: decisions,
          updateTime: db.serverDate()
        }
      });
    }

    wx.switchTab({
      url: '/pages/index/index'
    });
  }
});
