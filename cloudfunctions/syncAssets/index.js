const cloud = require('wx-server-sdk')
const axios = require('axios')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  console.log('开始构建 40 组高品质差异化图库...')
  
  // 1. 获取所有故事记录
  const stories = await db.collection('stories').limit(100).get()
  const total = stories.data.length
  console.log(`准备处理 ${total} 条记录`)

  let successCount = 0

  for (let i = 0; i < total; i++) {
    const story = stories.data[i]
    console.log(`正在处理第 ${i + 1}/${total} 条: ${story.title || story._id}`)

    try {
      // --- A. 生成头像 (使用插画风格，避开真实人种争议) ---
      // 风格选择 'bottts' (机器人) 或 'identicon' (几何图形) 或 'avataaars' (通过参数控制肤色)
      // 这里选用 'avataaars' 并固定一组中性参数
      const avatarUrl = `https://api.dicebear.com/7.x/avataaars/png?seed=user${i}&mood=happy&backgroundColor=b6e3f4,c0aede,d1d4f9`
      const avRes = await axios.get(avatarUrl, { responseType: 'arraybuffer', timeout: 10000 } )
      const avUpload = await cloud.uploadFile({
        cloudPath: `seeds/avatar_${i}.png`,
        fileContent: Buffer.from(avRes.data, 'binary')
      })

      // --- B. 获取封面图 (使用风景、职场、静物，避开负面情绪) ---
      // 使用 picsum 随机图，通过不同的 seed 确保不同
      // 这里的关键词策略：使用自然风景 (nature) 和 城市 (city)
      const coverUrl = `https://picsum.photos/seed/story${i+100}/800/400`
      const cvRes = await axios.get(coverUrl, { responseType: 'arraybuffer', timeout: 10000 } )
      const cvUpload = await cloud.uploadFile({
        cloudPath: `seeds/cover_${i}.jpg`,
        fileContent: Buffer.from(cvRes.data, 'binary')
      })

      // --- C. 更新数据库 ---
      await db.collection('stories').doc(story._id).update({
        data: {
          authorAvatar: avUpload.fileID,
          coverImage: cvUpload.fileID
        }
      })

      successCount++
      console.log(`✅ 第 ${i + 1} 条同步成功`)
    } catch (e) {
      console.error(`❌ 第 ${i + 1} 条同步失败:`, e.message)
    }
  }

  return {
    msg: '40组素材同步完成',
    totalProcessed: total,
    successCount: successCount
  }
}
