import type { UploadedSmartIcon, VendorId, VersionMapping } from '../../types/theme';

interface AppCatalogEntry {
  id: string;
  aliases: string[];
  packageNames: Partial<Record<VendorId, string>>;
}

export interface SmartIconMatch {
  appId: string;
  packageNames: Partial<Record<VendorId, string>>;
}

export interface SmartIconAppOption {
  id: string;
  label: string;
}

export interface SmartIconTarget {
  source: UploadedSmartIcon;
  vendor: VendorId;
  appId: string;
  packageName: string;
  targetSize: number;
  targetPaths: string[];
}

const ICON_SIZE_PROFILE: Record<VendorId, number> = {
  huawei: 192,
  honor: 192,
  oppo: 180,
  vivo: 192,
  xiaomi: 168,
};

export function vendorIconSize(vendor: VendorId): number {
  return ICON_SIZE_PROFILE[vendor];
}

// Based on the two provided full-sample packs and common CN app naming.
const APP_CATALOG: AppCatalogEntry[] = [
  { id: 'wechat', aliases: ['微信', 'wechat', 'weixin'], packageNames: { huawei: 'com.tencent.mm', honor: 'com.tencent.mm', oppo: 'com.tencent.mm', vivo: 'com.tencent.mm', xiaomi: 'com.tencent.mm' } },
  { id: 'qq', aliases: ['qq', '腾讯qq'], packageNames: { huawei: 'com.tencent.mobileqq', honor: 'com.tencent.mobileqq', oppo: 'com.tencent.mobileqq', vivo: 'com.tencent.mobileqq', xiaomi: 'com.tencent.mobileqq' } },
  { id: 'alipay', aliases: ['支付宝', 'alipay'], packageNames: { huawei: 'com.eg.android.AlipayGphone', honor: 'com.eg.android.AlipayGphone', oppo: 'com.eg.android.AlipayGphone', vivo: 'com.eg.android.AlipayGphone', xiaomi: 'com.eg.android.AlipayGphone' } },
  { id: 'taobao', aliases: ['淘宝', 'taobao'], packageNames: { huawei: 'com.taobao.taobao', honor: 'com.taobao.taobao', oppo: 'com.taobao.taobao', vivo: 'com.taobao.taobao', xiaomi: 'com.taobao.taobao' } },
  { id: 'jd', aliases: ['京东', 'jingdong', 'jd'], packageNames: { huawei: 'com.jingdong.app.mall', honor: 'com.jingdong.app.mall', oppo: 'com.jingdong.app.mall', vivo: 'com.jingdong.app.mall', xiaomi: 'com.jingdong.app.mall' } },
  { id: 'meituan', aliases: ['美团', 'meituan'], packageNames: { huawei: 'com.sankuai.meituan', honor: 'com.sankuai.meituan', oppo: 'com.sankuai.meituan', vivo: 'com.sankuai.meituan', xiaomi: 'com.sankuai.meituan' } },
  { id: 'douyin', aliases: ['抖音', 'douyin', 'tik tok'], packageNames: { huawei: 'com.ss.android.ugc.aweme', honor: 'com.ss.android.ugc.aweme', oppo: 'com.ss.android.ugc.aweme', vivo: 'com.ss.android.ugc.aweme', xiaomi: 'com.ss.android.ugc.aweme' } },
  { id: 'xhs', aliases: ['小红书', 'xhs', 'red'], packageNames: { huawei: 'com.xingin.xhs', honor: 'com.xingin.xhs', oppo: 'com.xingin.xhs', vivo: 'com.xingin.xhs', xiaomi: 'com.xingin.xhs' } },
  { id: 'wuba', aliases: ['58同城', '58', 'wuba', '同城'], packageNames: { huawei: 'com.wuba', honor: 'com.wuba', oppo: 'com.wuba', vivo: 'com.wuba', xiaomi: 'com.wuba' } },
  { id: 'gaode', aliases: ['高德地图', '高德', 'amap'], packageNames: { huawei: 'com.autonavi.minimap', honor: 'com.autonavi.minimap', oppo: 'com.autonavi.minimap', vivo: 'com.autonavi.minimap', xiaomi: 'com.autonavi.minimap' } },
  { id: 'dingtalk', aliases: ['钉钉', 'dingtalk'], packageNames: { huawei: 'com.alibaba.android.rimet', honor: 'com.alibaba.android.rimet', oppo: 'com.alibaba.android.rimet', vivo: 'com.alibaba.android.rimet', xiaomi: 'com.alibaba.android.rimet' } },
  { id: 'ximalaya', aliases: ['喜马拉雅', 'ximalaya'], packageNames: { huawei: 'com.ximalaya.ting.android', honor: 'com.ximalaya.ting.android', oppo: 'com.ximalaya.ting.android', vivo: 'com.ximalaya.ting.android', xiaomi: 'com.ximalaya.ting.android' } },
  { id: 'vipshop', aliases: ['唯品会', 'vipshop'], packageNames: { huawei: 'com.achievo.vipshop', honor: 'com.achievo.vipshop', oppo: 'com.achievo.vipshop', vivo: 'com.achievo.vipshop', xiaomi: 'com.achievo.vipshop' } },
  { id: 'pubg', aliases: ['和平精英', 'pubg'], packageNames: { huawei: 'com.tencent.tmgp.pubgmhd', honor: 'com.tencent.tmgp.pubgmhd', oppo: 'com.tencent.tmgp.pubgmhd', vivo: 'com.tencent.tmgp.pubgmhd', xiaomi: 'com.tencent.tmgp.pubgmhd' } },
  { id: 'honorofkings', aliases: ['王者荣耀', 'honorofkings'], packageNames: { huawei: 'com.tencent.tmgp.sgame', honor: 'com.tencent.tmgp.sgame', oppo: 'com.tencent.tmgp.sgame', vivo: 'com.tencent.tmgp.sgame', xiaomi: 'com.tencent.tmgp.sgame' } },
  { id: 'weibo', aliases: ['微博', 'weibo'], packageNames: { huawei: 'com.sina.weibo', honor: 'com.sina.weibo', oppo: 'com.sina.weibo', vivo: 'com.sina.weibo', xiaomi: 'com.sina.weibo' } },
  { id: 'tmall', aliases: ['天猫', 'tmall'], packageNames: { huawei: 'com.tmall.wireless', honor: 'com.tmall.wireless', oppo: 'com.tmall.wireless', vivo: 'com.tmall.wireless', xiaomi: 'com.tmall.wireless' } },
  { id: 'quark', aliases: ['夸克', 'quark'], packageNames: { huawei: 'com.quark.browser', honor: 'com.quark.browser', oppo: 'com.quark.browser', vivo: 'com.quark.browser', xiaomi: 'com.quark.browser' } },
  { id: 'uc', aliases: ['uc浏览器', 'uc'], packageNames: { huawei: 'com.UCMobile', honor: 'com.UCMobile', oppo: 'com.UCMobile', vivo: 'com.UCMobile', xiaomi: 'com.UCMobile' } },
  { id: 'qqmusic', aliases: ['qq音乐'], packageNames: { huawei: 'com.tencent.qqmusic', honor: 'com.tencent.qqmusic', oppo: 'com.tencent.qqmusic', vivo: 'com.tencent.qqmusic', xiaomi: 'com.tencent.qqmusic' } },
  { id: 'kugou', aliases: ['酷狗音乐', 'kugou'], packageNames: { huawei: 'com.kugou.android', honor: 'com.kugou.android', oppo: 'com.kugou.android', vivo: 'com.kugou.android', xiaomi: 'com.kugou.android' } },
  { id: 'kuwo', aliases: ['酷我音乐', 'kuwo'], packageNames: { huawei: 'cn.kuwo.player', honor: 'cn.kuwo.player', oppo: 'cn.kuwo.player', vivo: 'cn.kuwo.player', xiaomi: 'cn.kuwo.player' } },
  { id: 'youku', aliases: ['优酷视频', '优酷', 'youku'], packageNames: { huawei: 'com.youku.phone', honor: 'com.youku.phone', oppo: 'com.youku.phone', vivo: 'com.youku.phone', xiaomi: 'com.youku.phone' } },
  { id: 'tencentvideo', aliases: ['腾讯视频'], packageNames: { huawei: 'com.tencent.qqlive', honor: 'com.tencent.qqlive', oppo: 'com.tencent.qqlive', vivo: 'com.tencent.qqlive', xiaomi: 'com.tencent.qqlive' } },
  { id: 'sohuvideo', aliases: ['搜狐视频'], packageNames: { huawei: 'com.sohu.sohuvideo', honor: 'com.sohu.sohuvideo', oppo: 'com.sohu.sohuvideo', vivo: 'com.sohu.sohuvideo', xiaomi: 'com.sohu.sohuvideo' } },
  { id: 'news', aliases: ['腾讯新闻'], packageNames: { huawei: 'com.tencent.news', honor: 'com.tencent.news', oppo: 'com.tencent.news', vivo: 'com.tencent.news', xiaomi: 'com.tencent.news' } },
  { id: 'toutiaoLite', aliases: ['今日头条极速版', '头条极速版'], packageNames: { huawei: 'com.ss.android.article.lite', honor: 'com.ss.android.article.lite', oppo: 'com.ss.android.article.lite', vivo: 'com.ss.android.article.lite', xiaomi: 'com.ss.android.article.lite' } },
  { id: 'baidumap', aliases: ['百度地图'], packageNames: { huawei: 'com.baidu.BaiduMap', honor: 'com.baidu.BaiduMap', oppo: 'com.baidu.BaiduMap', vivo: 'com.baidu.BaiduMap', xiaomi: 'com.baidu.BaiduMap' } },
  { id: 'baidu', aliases: ['百度'], packageNames: { huawei: 'com.baidu.searchbox', honor: 'com.baidu.searchbox', oppo: 'com.baidu.searchbox', vivo: 'com.baidu.searchbox', xiaomi: 'com.baidu.searchbox' } },
  { id: 'sogouime', aliases: ['搜狗输入法'], packageNames: { huawei: 'com.sohu.inputmethod.sogou', honor: 'com.sohu.inputmethod.sogou', oppo: 'com.sohu.inputmethod.sogou', vivo: 'com.sohu.inputmethod.sogou', xiaomi: 'com.sohu.inputmethod.sogou' } },
  { id: 'jianying', aliases: ['剪映'], packageNames: { huawei: 'com.lemon.lv', honor: 'com.lemon.lv', oppo: 'com.lemon.lv', vivo: 'com.lemon.lv', xiaomi: 'com.lemon.lv' } },
  { id: 'keep', aliases: ['keep'], packageNames: { huawei: 'com.gotokeep.keep', honor: 'com.gotokeep.keep', oppo: 'com.gotokeep.keep', vivo: 'com.gotokeep.keep', xiaomi: 'com.gotokeep.keep' } },
  { id: 'bilibili', aliases: ['哔哩哔哩', 'bilibili', 'b站'], packageNames: { huawei: 'tv.danmaku.bili', honor: 'tv.danmaku.bili', oppo: 'tv.danmaku.bili', vivo: 'tv.danmaku.bili', xiaomi: 'tv.danmaku.bili' } },
  { id: 'ctrip', aliases: ['携程旅行', '携程'], packageNames: { huawei: 'ctrip.android.view', honor: 'ctrip.android.view', oppo: 'ctrip.android.view', vivo: 'ctrip.android.view', xiaomi: 'ctrip.android.view' } },
  { id: 'didi', aliases: ['滴滴出行', '滴滴'], packageNames: { huawei: 'com.sdu.didi.psnger', honor: 'com.sdu.didi.psnger', oppo: 'com.sdu.didi.psnger', vivo: 'com.sdu.didi.psnger', xiaomi: 'com.sdu.didi.psnger' } },
  { id: 'neteaseMusic', aliases: ['网易云音乐'], packageNames: { huawei: 'com.netease.cloudmusic', honor: 'com.netease.cloudmusic', oppo: 'com.netease.cloudmusic', vivo: 'com.netease.cloudmusic', xiaomi: 'com.netease.cloudmusic' } },
  { id: 'mijia', aliases: ['米家'], packageNames: { huawei: 'com.xiaomi.smarthome', honor: 'com.xiaomi.smarthome', oppo: 'com.xiaomi.smarthome', vivo: 'com.xiaomi.smarthome', xiaomi: 'com.xiaomi.smarthome' } },
  { id: 'xianyu', aliases: ['咸鱼', '闲鱼'], packageNames: { huawei: 'com.taobao.idlefish', honor: 'com.taobao.idlefish', oppo: 'com.taobao.idlefish', vivo: 'com.taobao.idlefish', xiaomi: 'com.taobao.idlefish' } },
  { id: 'dianping', aliases: ['大众点评'], packageNames: { huawei: 'com.dianping.v1', honor: 'com.dianping.v1', oppo: 'com.dianping.v1', vivo: 'com.dianping.v1', xiaomi: 'com.dianping.v1' } },
  { id: 'kuaishouLite', aliases: ['快手极速版'], packageNames: { huawei: 'com.kuaishou.nebula', honor: 'com.kuaishou.nebula', oppo: 'com.kuaishou.nebula', vivo: 'com.kuaishou.nebula', xiaomi: 'com.kuaishou.nebula' } },
  { id: 'douban', aliases: ['豆瓣'], packageNames: { huawei: 'com.douban.frodo', honor: 'com.douban.frodo', oppo: 'com.douban.frodo', vivo: 'com.douban.frodo', xiaomi: 'com.douban.frodo' } },
  { id: 'momo', aliases: ['momo陌陌', '陌陌'], packageNames: { huawei: 'com.immomo.momo', honor: 'com.immomo.momo', oppo: 'com.immomo.momo', vivo: 'com.immomo.momo', xiaomi: 'com.immomo.momo' } },
  { id: 'wps', aliases: ['wps'], packageNames: { huawei: 'cn.wps.moffice_eng', honor: 'cn.wps.moffice_eng', oppo: 'cn.wps.moffice_eng', vivo: 'cn.wps.moffice_eng', xiaomi: 'cn.wps.moffice_eng' } },
  { id: 'contacts', aliases: ['联系人'], packageNames: { huawei: 'com.android.contacts', honor: 'com.android.contacts', oppo: 'com.android.contacts', vivo: 'com.android.contacts', xiaomi: 'com.android.contacts' } },
  { id: 'clock', aliases: ['时钟'], packageNames: { huawei: 'com.android.deskclock', honor: 'com.android.deskclock', oppo: 'com.android.deskclock', vivo: 'com.android.deskclock', xiaomi: 'com.android.deskclock' } },
  { id: 'calendar', aliases: ['日历'], packageNames: { huawei: 'com.android.calendar', honor: 'com.android.calendar', oppo: 'com.android.calendar', vivo: 'com.android.calendar', xiaomi: 'com.android.calendar' } },
  { id: 'calculator', aliases: ['计算器'], packageNames: { huawei: 'com.android.calculator2', honor: 'com.android.calculator2', oppo: 'com.android.calculator2', vivo: 'com.android.calculator2', xiaomi: 'com.android.calculator2' } },
  { id: 'browser', aliases: ['浏览器'], packageNames: { huawei: 'com.android.browser', honor: 'com.android.browser', oppo: 'com.android.browser', vivo: 'com.android.browser', xiaomi: 'com.android.browser' } },
  { id: 'filemanager', aliases: ['文件管理'], packageNames: { huawei: 'com.android.filemanager', honor: 'com.android.filemanager', oppo: 'com.android.filemanager', vivo: 'com.android.filemanager', xiaomi: 'com.android.filemanager' } },
  { id: 'gallery', aliases: ['相册'], packageNames: { huawei: 'com.android.gallery3d', honor: 'com.android.gallery3d', oppo: 'com.android.gallery3d', vivo: 'com.android.gallery3d', xiaomi: 'com.android.gallery3d' } },
  { id: 'recorder', aliases: ['录音机'], packageNames: { huawei: 'com.android.soundrecorder', honor: 'com.android.soundrecorder', oppo: 'com.android.soundrecorder', vivo: 'com.android.soundrecorder', xiaomi: 'com.android.soundrecorder' } },
  { id: 'radio', aliases: ['收音机'], packageNames: { huawei: 'com.android.fmradio', honor: 'com.android.fmradio', oppo: 'com.android.fmradio', vivo: 'com.android.fmradio', xiaomi: 'com.android.fmradio' } },
  { id: 'wifiMaster', aliases: ['wifi万能钥匙', '万能钥匙'], packageNames: { huawei: 'com.snda.wifilocating', honor: 'com.snda.wifilocating', oppo: 'com.snda.wifilocating', vivo: 'com.snda.wifilocating', xiaomi: 'com.snda.wifilocating' } },
  { id: 'zuoyebang', aliases: ['作业帮'], packageNames: { huawei: 'com.baidu.homework', honor: 'com.baidu.homework', oppo: 'com.baidu.homework', vivo: 'com.baidu.homework', xiaomi: 'com.baidu.homework' } },
  { id: 'xiaoaiSpeaker', aliases: ['小爱音箱'], packageNames: { xiaomi: 'com.xiaomi.mico' } },
  { id: 'cleanMaster', aliases: ['猎豹清理大师', '清理大师'], packageNames: { huawei: 'com.cleanmaster.mguard_cn', honor: 'com.cleanmaster.mguard_cn', oppo: 'com.cleanmaster.mguard_cn', vivo: 'com.cleanmaster.mguard_cn', xiaomi: 'com.cleanmaster.mguard_cn' } },
  { id: 'appStore', aliases: ['应用商店'], packageNames: { huawei: 'com.huawei.appmarket', honor: 'com.hihonor.appmarket', oppo: 'com.heytap.market', vivo: 'com.bbk.appstore', xiaomi: 'com.xiaomi.market' } },
  { id: 'marketHuawei', aliases: ['华为商城'], packageNames: { huawei: 'com.vmall.client', honor: 'com.vmall.client', oppo: 'com.vmall.client', vivo: 'com.vmall.client', xiaomi: 'com.vmall.client' } },
  { id: 'marketHonor', aliases: ['荣耀商城'], packageNames: { huawei: 'com.hihonor.vmall', honor: 'com.hihonor.vmall', oppo: 'com.hihonor.vmall', vivo: 'com.hihonor.vmall', xiaomi: 'com.hihonor.vmall' } },
  { id: 'marketOppo', aliases: ['oppo商城'], packageNames: { oppo: 'com.oppo.store' } },
  { id: 'cloudService', aliases: ['云服务'], packageNames: { huawei: 'com.huawei.hidisk', honor: 'com.hihonor.cloudservice', oppo: 'com.heytap.cloud', vivo: 'com.bbk.cloud', xiaomi: 'com.miui.cloudservice' } },
  { id: 'message', aliases: ['信息'], packageNames: { huawei: 'com.android.mms', honor: 'com.android.mms', oppo: 'com.android.mms', vivo: 'com.android.mms', xiaomi: 'com.android.mms' } },
  { id: 'settings', aliases: ['设置'], packageNames: { huawei: 'com.android.settings', honor: 'com.android.settings', oppo: 'com.android.settings', vivo: 'com.android.settings', xiaomi: 'com.android.settings' } },
  { id: 'phone', aliases: ['电话'], packageNames: { huawei: 'com.android.dialer', honor: 'com.android.dialer', oppo: 'com.android.dialer', vivo: 'com.android.dialer', xiaomi: 'com.android.dialer' } },
  { id: 'weather', aliases: ['天气'], packageNames: { huawei: 'com.huawei.android.totemweather', honor: 'com.hihonor.android.totemweather', oppo: 'com.coloros.weather2', vivo: 'com.vivo.weather', xiaomi: 'com.miui.weather2' } },
  { id: 'compass', aliases: ['指南针'], packageNames: { huawei: 'com.android.compass', honor: 'com.android.compass', oppo: 'com.coloros.compass2', vivo: 'com.vivo.compass', xiaomi: 'com.miui.compass' } },
  { id: 'screenRecorder', aliases: ['录屏'], packageNames: { huawei: 'com.huawei.screenrecorder', honor: 'com.hihonor.screenrecorder', oppo: 'com.coloros.screenrecorder', vivo: 'com.vivo.screenrecord', xiaomi: 'com.miui.screenrecorder' } },
  { id: 'vivoEasyShare', aliases: ['互传'], packageNames: { huawei: 'com.huawei.android.instantshare', honor: 'com.hihonor.android.instantshare', oppo: 'com.coloros.phonemanager', vivo: 'com.vivo.easyshare', xiaomi: 'com.miui.mishare.connectivity' } },
  { id: 'huaweiClone', aliases: ['手机克隆'], packageNames: { huawei: 'com.huawei.KoBackup', honor: 'com.hihonor.KoBackup', oppo: 'com.coloros.backuprestore', vivo: 'com.vivo.easyshare', xiaomi: 'com.miui.huanji' } },
  { id: 'weishi', aliases: ['微视'], packageNames: { huawei: 'com.tencent.weishi', honor: 'com.tencent.weishi', oppo: 'com.tencent.weishi', vivo: 'com.tencent.weishi', xiaomi: 'com.tencent.weishi' } },
  { id: 'abcBank', aliases: ['农行掌上银行'], packageNames: { huawei: 'com.android.bankabc', honor: 'com.android.bankabc', oppo: 'com.android.bankabc', vivo: 'com.android.bankabc', xiaomi: 'com.android.bankabc' } },
  { id: 'gongshangBank', aliases: ['工商银行'], packageNames: { huawei: 'com.icbc', honor: 'com.icbc', oppo: 'com.icbc', vivo: 'com.icbc', xiaomi: 'com.icbc' } },
  { id: 'wallet', aliases: ['钱包'], packageNames: { huawei: 'com.huawei.wallet', honor: 'com.hihonor.wallet', oppo: 'com.finshell.wallet', vivo: 'com.vivo.wallet', xiaomi: 'com.mipay.wallet' } },
  { id: 'health', aliases: ['健康', '运动健康'], packageNames: { huawei: 'com.huawei.health', honor: 'com.hihonor.health', oppo: 'com.heytap.health', vivo: 'com.vivo.health', xiaomi: 'com.mi.health' } },
  { id: 'voiceAssistant', aliases: ['语音', 'breeno指令', '蓝心小v'], packageNames: { huawei: 'com.huawei.vassistant', honor: 'com.hihonor.vassistant', oppo: 'com.heytap.speechassist', vivo: 'com.vivo.aivoice', xiaomi: 'com.miui.voiceassist' } },
  { id: 'vivoStore', aliases: ['vivo官网', 'vivo手机'], packageNames: { vivo: 'com.vivo.space' } },
  { id: 'hongmengClub', aliases: ['荣耀俱乐部'], packageNames: { huawei: 'cn.club.vmall', honor: 'cn.club.hihonor', oppo: 'cn.club.hihonor', vivo: 'cn.club.hihonor', xiaomi: 'cn.club.hihonor' } },
  { id: 'xiaomiFinance', aliases: ['小米金融'], packageNames: { xiaomi: 'com.xiaomi.jr' } },
  { id: 'xiaomiStore', aliases: ['小米商城'], packageNames: { xiaomi: 'com.xiaomi.shop' } },
  { id: 'oneplusCommunity', aliases: ['一加社区'], packageNames: { oppo: 'com.oppo.community' } },
  { id: 'miuiForum', aliases: ['miui官方论坛'], packageNames: { xiaomi: 'com.xiaomi.vipaccount' } },
  { id: 'changba', aliases: ['唱吧'], packageNames: { huawei: 'com.changba', honor: 'com.changba', oppo: 'com.changba', vivo: 'com.changba', xiaomi: 'com.changba' } },
  { id: 'huaweiTips', aliases: ['华为玩机技巧'], packageNames: { huawei: 'com.huawei.tips', honor: 'com.hihonor.tips', oppo: 'com.heytap.tips', vivo: 'com.vivo.tips', xiaomi: 'com.miui.tips' } },
  { id: 'honorReading', aliases: ['荣耀阅读'], packageNames: { honor: 'com.hihonor.reading' } },
  { id: 'honorChoice', aliases: ['荣耀亲选'], packageNames: { honor: 'com.hihonor.choices' } },
  { id: 'vivoReader', aliases: ['原子阅读'], packageNames: { vivo: 'com.vivo.reading' } },
  { id: 'parentAssistant', aliases: ['家长助手', '儿童模式'], packageNames: { huawei: 'com.huawei.parentcontrol', honor: 'com.hihonor.parentcontrol', oppo: 'com.coloros.childrenspace', vivo: 'com.vivo.childrenmode', xiaomi: 'com.miui.greenguard' } },
  { id: 'diagnose', aliases: ['智能诊断'], packageNames: { huawei: 'com.huawei.hwdetectrepair', honor: 'com.hihonor.hwdetectrepair', oppo: 'com.coloros.phonemanager', vivo: 'com.iqoo.secure', xiaomi: 'com.miui.securitycenter' } },
  { id: 'homeSpace', aliases: ['家庭空间'], packageNames: { huawei: 'com.huawei.parentcontrol', honor: 'com.hihonor.parentcontrol', oppo: 'com.coloros.childrenspace', vivo: 'com.vivo.childrenmode', xiaomi: 'com.miui.greenguard' } },
  { id: 'eduCenter', aliases: ['教育中心'], packageNames: { huawei: 'com.huawei.educenter', honor: 'com.hihonor.educenter', oppo: 'com.heytap.education', vivo: 'com.vivo.education', xiaomi: 'com.miui.education' } },
  { id: 'feedback', aliases: ['反馈'], packageNames: { huawei: 'com.huawei.feedback', honor: 'com.hihonor.feedback', oppo: 'com.heytap.usercenter', vivo: 'com.bbk.account', xiaomi: 'com.miui.bugreport' } },
  { id: 'updater', aliases: ['更新'], packageNames: { huawei: 'com.huawei.android.hwouc', honor: 'com.hihonor.updater', oppo: 'com.coloros.sau', vivo: 'com.bbk.updater', xiaomi: 'com.android.updater' } },
  { id: 'dataUsage', aliases: ['流量'], packageNames: { huawei: 'com.huawei.systemmanager', honor: 'com.hihonor.systemmanager', oppo: 'com.coloros.safecenter', vivo: 'com.iqoo.secure', xiaomi: 'com.miui.securitycenter' } },
  { id: 'vision', aliases: ['视界'], packageNames: { huawei: 'com.huawei.vision', honor: 'com.hihonor.vision', oppo: 'com.heytap.pictorial', vivo: 'com.vivo.smartmultiwindow', xiaomi: 'com.miui.miwallpaper' } },
  { id: 'ringtone', aliases: ['乐铃'], packageNames: { huawei: 'com.android.ringtonepicker', honor: 'com.android.ringtonepicker', oppo: 'com.oppo.music', vivo: 'com.android.bbkmusic', xiaomi: 'com.miui.player' } },
  { id: 'miniGame', aliases: ['小游戏'], packageNames: { huawei: 'com.huawei.gamebox', honor: 'com.hihonor.gamebox', oppo: 'com.nearme.gamecenter', vivo: 'com.vivo.game', xiaomi: 'com.xiaomi.gamecenter' } },
  { id: 'download', aliases: ['下载'], packageNames: { huawei: 'com.android.providers.downloads.ui', honor: 'com.android.providers.downloads.ui', oppo: 'com.android.providers.downloads.ui', vivo: 'com.android.providers.downloads.ui', xiaomi: 'com.android.providers.downloads.ui' } },
  { id: 'karaoke', aliases: ['天籁k歌'], packageNames: { huawei: 'com.audiocn.kalaok', honor: 'com.audiocn.kalaok', oppo: 'com.audiocn.kalaok', vivo: 'com.audiocn.kalaok', xiaomi: 'com.audiocn.kalaok' } },
  { id: 'interactionPool', aliases: ['交互池'], packageNames: { huawei: 'com.huawei.widget', honor: 'com.hihonor.widget', oppo: 'com.coloros.widget', vivo: 'com.vivo.widget', xiaomi: 'com.miui.home' } },
  { id: 'temperature', aliases: ['温度计'], packageNames: { huawei: 'com.huawei.health', honor: 'com.hihonor.health', oppo: 'com.heytap.health', vivo: 'com.vivo.health', xiaomi: 'com.mi.health' } },
  { id: 'service', aliases: ['服务'], packageNames: { huawei: 'com.huawei.hwid', honor: 'com.hihonor.hwid', oppo: 'com.heytap.usercenter', vivo: 'com.bbk.account', xiaomi: 'com.xiaomi.account' } },
  { id: 'oneKeyLock', aliases: ['一键锁屏'], packageNames: { huawei: 'com.huawei.android.launcher', honor: 'com.hihonor.android.launcher', oppo: 'com.android.launcher', vivo: 'com.vivo.launcher', xiaomi: 'com.miui.home' } },
  { id: 'stylus', aliases: ['手写笔'], packageNames: { huawei: 'com.huawei.stylus', honor: 'com.hihonor.stylus', oppo: 'com.oppo.stylus', vivo: 'com.vivo.stylus', xiaomi: 'com.xiaomi.stylus' } },
  { id: 'video', aliases: ['视频'], packageNames: { huawei: 'com.huawei.himovie', honor: 'com.hihonor.video', oppo: 'com.coloros.video', vivo: 'com.android.VideoPlayer', xiaomi: 'com.miui.video' } },
  { id: 'huaweiGame', aliases: ['华为游戏'], packageNames: { huawei: 'com.huawei.gamebox', honor: 'com.hihonor.gamebox', oppo: 'com.nearme.gamecenter', vivo: 'com.vivo.game', xiaomi: 'com.xiaomi.gamecenter' } },
  { id: 'photography', aliases: ['摄影'], packageNames: { huawei: 'com.huawei.camera', honor: 'com.hihonor.camera', oppo: 'com.oppo.camera', vivo: 'com.android.camera', xiaomi: 'com.android.camera' } },
  { id: 'cameraPack', aliases: ['相机包'], packageNames: { huawei: 'com.huawei.camera', honor: 'com.hihonor.camera', oppo: 'com.oppo.camera', vivo: 'com.android.camera', xiaomi: 'com.android.camera' } },
  { id: 'defaultApp', aliases: ['默认app'], packageNames: { huawei: 'com.android.settings', honor: 'com.android.settings', oppo: 'com.android.settings', vivo: 'com.android.settings', xiaomi: 'com.android.settings' } },
  { id: 'sim2', aliases: ['sim卡2'], packageNames: { huawei: 'com.android.settings', honor: 'com.android.settings', oppo: 'com.android.settings', vivo: 'com.android.settings', xiaomi: 'com.android.settings' } },
  { id: 'folderBackground', aliases: ['文件夹背景'], packageNames: { huawei: 'com.huawei.android.launcher', honor: 'com.hihonor.android.launcher', oppo: 'com.oppo.launcher', vivo: 'com.vivo.launcher', xiaomi: 'com.miui.home' } },
  { id: 'thirdPartyBase', aliases: ['第三方底板'], packageNames: { huawei: 'com.android.settings', honor: 'com.android.settings', oppo: 'com.android.settings', vivo: 'com.android.settings', xiaomi: 'com.android.settings' } },
  { id: 'themeStore', aliases: ['主题'], packageNames: { huawei: 'com.huawei.android.thememanager', honor: 'com.hihonor.android.thememanager', oppo: 'com.heytap.themestore', vivo: 'com.bbk.theme', xiaomi: 'com.android.thememanager' } },
  { id: 'mirror', aliases: ['镜子'], packageNames: { huawei: 'com.huawei.mirror', honor: 'com.hihonor.mirror', oppo: 'com.coloros.mirror', vivo: 'com.vivo.mirror', xiaomi: 'com.miui.mirror' } },
  { id: 'linkNow', aliases: ['link now', 'linknow'], packageNames: { huawei: 'com.huawei.works', honor: 'com.hihonor.works', oppo: 'com.coloros.oshare', vivo: 'com.vivo.easyshare', xiaomi: 'com.miui.mishare.connectivity' } },
  { id: 'smartLife', aliases: ['智能生活', '智能家居'], packageNames: { huawei: 'com.huawei.smarthome', honor: 'com.hihonor.smarthome', oppo: 'com.heytap.smarthome', vivo: 'com.vivo.smarthome', xiaomi: 'com.xiaomi.smarthome' } },
  { id: 'bookStore', aliases: ['书城', '阅读'], packageNames: { huawei: 'com.huawei.ereader', honor: 'com.hihonor.ereader', oppo: 'com.heytap.reader', vivo: 'com.vivo.book', xiaomi: 'com.duokan.reader' } },
  { id: 'securityCenter', aliases: ['安全管家'], packageNames: { huawei: 'com.huawei.systemmanager', honor: 'com.hihonor.systemmanager', oppo: 'com.coloros.safecenter', vivo: 'com.iqoo.secure', xiaomi: 'com.miui.securitycenter' } },
  { id: 'androidRobot', aliases: ['安卓'], packageNames: { huawei: 'com.android.settings', honor: 'com.android.settings', oppo: 'com.android.settings', vivo: 'com.android.settings', xiaomi: 'com.android.settings' } },
  { id: 'gameCenter', aliases: ['游戏中心'], packageNames: { huawei: 'com.huawei.gamebox', honor: 'com.hihonor.gamebox', oppo: 'com.nearme.gamecenter', vivo: 'com.vivo.game', xiaomi: 'com.xiaomi.gamecenter' } },
  { id: 'flashlight', aliases: ['手电筒'], packageNames: { huawei: 'com.huawei.flashlight', honor: 'com.hihonor.flashlight', oppo: 'com.coloros.flashlight', vivo: 'com.vivo.flashlight', xiaomi: 'com.miui.compass' } },
  { id: 'honorDocs', aliases: ['荣耀文档'], packageNames: { honor: 'com.hihonor.docs' } },
  { id: 'thirdPartyMask', aliases: ['第三方遮罩'], packageNames: { huawei: 'com.android.settings', honor: 'com.android.settings', oppo: 'com.android.settings', vivo: 'com.android.settings', xiaomi: 'com.android.settings' } },
  { id: 'sim1', aliases: ['sim卡1'], packageNames: { huawei: 'com.android.settings', honor: 'com.android.settings', oppo: 'com.android.settings', vivo: 'com.android.settings', xiaomi: 'com.android.settings' } },
  { id: 'iqiyi', aliases: ['爱奇艺'], packageNames: { huawei: 'com.qiyi.video', honor: 'com.qiyi.video', oppo: 'com.qiyi.video', vivo: 'com.qiyi.video', xiaomi: 'com.qiyi.video' } },
  { id: 'jiluEdit', aliases: ['即录剪辑'], packageNames: { huawei: 'com.huawei.vlog', honor: 'com.hihonor.vlog', oppo: 'com.coloros.videoeditor', vivo: 'com.vivo.videoeditor', xiaomi: 'com.miui.videoplayer' } },
  { id: 'email', aliases: ['电子邮件'], packageNames: { huawei: 'com.android.email', honor: 'com.android.email', oppo: 'com.android.email', vivo: 'com.android.email', xiaomi: 'com.android.email' } },
  { id: 'findDevice', aliases: ['查找设备'], packageNames: { huawei: 'com.huawei.android.findmyphone', honor: 'com.hihonor.android.findmyphone', oppo: 'com.heytap.findphone', vivo: 'com.vivo.findphone', xiaomi: 'com.xiaomi.finddevice' } },
  { id: 'pinduoduo', aliases: ['拼多多'], packageNames: { huawei: 'com.xunmeng.pinduoduo', honor: 'com.xunmeng.pinduoduo', oppo: 'com.xunmeng.pinduoduo', vivo: 'com.xunmeng.pinduoduo', xiaomi: 'com.xunmeng.pinduoduo' } },
  { id: 'memberCenter', aliases: ['会员中心'], packageNames: { huawei: 'com.huawei.hwid', honor: 'com.hihonor.hwid', oppo: 'com.heytap.usercenter', vivo: 'com.bbk.account', xiaomi: 'com.xiaomi.account' } },
  { id: 'changlian', aliases: ['畅连'], packageNames: { huawei: 'com.huawei.meetime', honor: 'com.hihonor.meetime', oppo: 'com.coloros.videoeditor', vivo: 'com.vivo.videocall', xiaomi: 'com.xiaomi.mimobile' } },
  { id: 'vr', aliases: ['vr'], packageNames: { huawei: 'com.huawei.vrservice', honor: 'com.hihonor.vrservice', oppo: 'com.coloros.vr', vivo: 'com.vivo.vr', xiaomi: 'com.miui.vr' } },
  { id: 'tips', aliases: ['使用技巧'], packageNames: { huawei: 'com.huawei.tips', honor: 'com.hihonor.tips', oppo: 'com.heytap.tips', vivo: 'com.vivo.tips', xiaomi: 'com.miui.tips' } },
  { id: 'pollenClub', aliases: ['花粉俱乐部'], packageNames: { huawei: 'com.huawei.fans', honor: 'com.hihonor.fans', oppo: 'com.huawei.fans', vivo: 'com.huawei.fans', xiaomi: 'com.huawei.fans' } },
  { id: 'kuaishou', aliases: ['快手'], packageNames: { huawei: 'com.smile.gifmaker', honor: 'com.smile.gifmaker', oppo: 'com.smile.gifmaker', vivo: 'com.smile.gifmaker', xiaomi: 'com.smile.gifmaker' } },
  { id: 'rail12306', aliases: ['12306'], packageNames: { huawei: 'com.MobileTicket', honor: 'com.MobileTicket', oppo: 'com.MobileTicket', vivo: 'com.MobileTicket', xiaomi: 'com.MobileTicket' } },
  { id: 'scan', aliases: ['扫一扫'], packageNames: { huawei: 'com.huawei.scanner', honor: 'com.hihonor.scanner', oppo: 'com.coloros.scanner', vivo: 'com.vivo.scanner', xiaomi: 'com.xiaomi.scanner' } },
  { id: 'eleme', aliases: ['饿了么'], packageNames: { huawei: 'me.ele', honor: 'me.ele', oppo: 'me.ele', vivo: 'me.ele', xiaomi: 'me.ele' } },
  { id: 'simpleMode', aliases: ['简易模式'], packageNames: { huawei: 'com.huawei.android.simplelauncher', honor: 'com.hihonor.simplelauncher', oppo: 'com.oppo.simplemode', vivo: 'com.vivo.simplelauncher', xiaomi: 'com.miui.home' } },
  { id: 'qunar', aliases: ['去哪儿旅行'], packageNames: { huawei: 'com.Qunar', honor: 'com.Qunar', oppo: 'com.Qunar', vivo: 'com.Qunar', xiaomi: 'com.Qunar' } },
  { id: 'oppoCommunity', aliases: ['oppo社区'], packageNames: { oppo: 'com.oppo.community' } },
  { id: 'console', aliases: ['控制台'], packageNames: { huawei: 'com.android.settings', honor: 'com.android.settings', oppo: 'com.android.settings', vivo: 'com.android.settings', xiaomi: 'com.android.settings' } },
  { id: 'folderAddIcon', aliases: ['文件夹添加图标'], packageNames: { huawei: 'com.huawei.android.launcher', honor: 'com.hihonor.android.launcher', oppo: 'com.oppo.launcher', vivo: 'com.vivo.launcher', xiaomi: 'com.miui.home' } },
  { id: 'xiaomiCommunity', aliases: ['小米社区'], packageNames: { xiaomi: 'com.xiaomi.vipaccount' } },
  { id: 'notes', aliases: ['便签'], packageNames: { huawei: 'com.huawei.notepad', honor: 'com.hihonor.notepad', oppo: 'com.coloros.note', vivo: 'com.android.notes', xiaomi: 'com.miui.notes' } },
  { id: 'skyTone', aliases: ['天际通'], packageNames: { huawei: 'com.huawei.skytone', honor: 'com.hihonor.skytone', oppo: 'com.huawei.skytone', vivo: 'com.huawei.skytone', xiaomi: 'com.huawei.skytone' } },
  { id: '全民k歌', aliases: ['全民k歌'], packageNames: { huawei: 'com.tencent.karaoke', honor: 'com.tencent.karaoke', oppo: 'com.tencent.karaoke', vivo: 'com.tencent.karaoke', xiaomi: 'com.tencent.karaoke' } },
  { id: 'translator', aliases: ['翻译机'], packageNames: { huawei: 'com.huawei.hwtranslate', honor: 'com.hihonor.hwtranslate', oppo: 'com.coloros.translate', vivo: 'com.vivo.translate', xiaomi: 'com.miui.translationking' } },
  { id: 'wear', aliases: ['华为穿戴'], packageNames: { huawei: 'com.huawei.bone', honor: 'com.hihonor.health', oppo: 'com.heytap.health', vivo: 'com.vivo.health', xiaomi: 'com.mi.health' } },
  { id: 'zenMode', aliases: ['禅定空间'], packageNames: { huawei: 'com.huawei.zenmode', honor: 'com.hihonor.zenmode', oppo: 'com.oneplus.brickmode', vivo: 'com.vivo.zenmode', xiaomi: 'com.miui.focusmode' } },
  { id: 'toutiao', aliases: ['今日头条'], packageNames: { huawei: 'com.ss.android.article.news', honor: 'com.ss.android.article.news', oppo: 'com.ss.android.article.news', vivo: 'com.ss.android.article.news', xiaomi: 'com.ss.android.article.news' } },
  { id: 'arMeasure', aliases: ['ar测量'], packageNames: { huawei: 'com.huawei.measure', honor: 'com.hihonor.measure', oppo: 'com.coloros.armeasure', vivo: 'com.vivo.armeasure', xiaomi: 'com.miui.measure' } },
  { id: 'tencentSafe', aliases: ['腾讯手机管家'], packageNames: { huawei: 'com.tencent.qqpimsecure', honor: 'com.tencent.qqpimsecure', oppo: 'com.tencent.qqpimsecure', vivo: 'com.tencent.qqpimsecure', xiaomi: 'com.tencent.qqpimsecure' } },
  { id: 'boc', aliases: ['中国银行'], packageNames: { huawei: 'com.chinamworld.main', honor: 'com.chinamworld.main', oppo: 'com.chinamworld.main', vivo: 'com.chinamworld.main', xiaomi: 'com.chinamworld.main' } },
  { id: 'ccb', aliases: ['中国建设银行'], packageNames: { huawei: 'com.chinamworld.bocmbci', honor: 'com.chinamworld.bocmbci', oppo: 'com.chinamworld.bocmbci', vivo: 'com.chinamworld.bocmbci', xiaomi: 'com.chinamworld.bocmbci' } },
  { id: 'lolm', aliases: ['英雄联盟'], packageNames: { huawei: 'com.tencent.lolm', honor: 'com.tencent.lolm', oppo: 'com.tencent.lolm', vivo: 'com.tencent.lolm', xiaomi: 'com.tencent.lolm' } },
  { id: 'camera', aliases: ['相机'], packageNames: { huawei: 'com.huawei.camera', honor: 'com.hihonor.camera', oppo: 'com.oppo.camera', vivo: 'com.android.camera', xiaomi: 'com.android.camera' } },
  { id: 'music', aliases: ['音乐'], packageNames: { huawei: 'com.android.mediacenter', honor: 'com.hihonor.music', oppo: 'com.heytap.music', vivo: 'com.android.bbkmusic', xiaomi: 'com.miui.player' } },
  { id: 'vMessage', aliases: ['v消息'], packageNames: { vivo: 'com.vivo.message' } },
  { id: 'vivoMorph', aliases: ['变形器'], packageNames: { vivo: 'com.vivo.magazine' } },
  { id: 'fanqieNovel', aliases: ['番茄免费小说'], packageNames: { huawei: 'com.dragon.read', honor: 'com.dragon.read', oppo: 'com.dragon.read', vivo: 'com.dragon.read', xiaomi: 'com.dragon.read' } },
  { id: 'xiaomiLive', aliases: ['小米直播'], packageNames: { xiaomi: 'com.wali.live' } },
];

const APP_LABELS: Record<string, string> = {
  wechat: '微信',
  qq: 'QQ',
  alipay: '支付宝',
  taobao: '淘宝',
  jd: '京东',
  meituan: '美团',
  douyin: '抖音',
  xhs: '小红书',
  wuba: '58同城',
  gaode: '高德地图',
  dingtalk: '钉钉',
  ximalaya: '喜马拉雅',
  vipshop: '唯品会',
  pubg: '和平精英',
  honorofkings: '王者荣耀',
  weibo: '微博',
  tmall: '天猫',
  quark: '夸克',
  uc: 'UC浏览器',
  qqmusic: 'QQ音乐',
  kugou: '酷狗音乐',
  kuwo: '酷我音乐',
  youku: '优酷视频',
  tencentvideo: '腾讯视频',
  sohuvideo: '搜狐视频',
  news: '腾讯新闻',
  toutiaoLite: '今日头条极速版',
  baidumap: '百度地图',
  baidu: '百度',
  sogouime: '搜狗输入法',
  jianying: '剪映',
  keep: 'Keep',
  bilibili: '哔哩哔哩',
  ctrip: '携程旅行',
  didi: '滴滴出行',
  neteaseMusic: '网易云音乐',
  mijia: '米家',
  xianyu: '闲鱼',
  dianping: '大众点评',
  kuaishouLite: '快手极速版',
  douban: '豆瓣',
  momo: '陌陌',
  wps: 'WPS',
  contacts: '联系人',
  clock: '时钟',
  calendar: '日历',
  calculator: '计算器',
  browser: '浏览器',
  filemanager: '文件管理',
  gallery: '相册',
  recorder: '录音机',
  radio: '收音机',
  wifiMaster: 'WiFi万能钥匙',
  zuoyebang: '作业帮',
  xiaoaiSpeaker: '小爱音箱',
  cleanMaster: '猎豹清理大师',
  appStore: '应用商店',
  marketHuawei: '华为商城',
  marketHonor: '荣耀商城',
  marketOppo: 'OPPO商城',
  cloudService: '云服务',
  message: '信息',
  settings: '设置',
  phone: '电话',
  weather: '天气',
  compass: '指南针',
  screenRecorder: '录屏',
  vivoEasyShare: '互传',
  huaweiClone: '手机克隆',
  weishi: '微视',
  abcBank: '农行掌上银行',
  gongshangBank: '工商银行',
  wallet: '钱包',
  health: '健康',
  voiceAssistant: '语音助手',
  vivoStore: 'vivo',
  hongmengClub: '荣耀俱乐部',
  xiaomiFinance: '小米金融',
  xiaomiStore: '小米商城',
  oneplusCommunity: '一加社区',
  miuiForum: 'MIUI官方论坛',
  changba: '唱吧',
  huaweiTips: '玩机技巧',
  honorReading: '荣耀阅读',
  honorChoice: '荣耀亲选',
  vivoReader: '原子阅读',
  parentAssistant: '家长助手',
  diagnose: '智能诊断',
  homeSpace: '家庭空间',
  eduCenter: '教育中心',
  feedback: '反馈',
  updater: '更新',
  dataUsage: '流量',
  vision: '视界',
  ringtone: '乐铃',
  miniGame: '小游戏',
  download: '下载',
  karaoke: '天籁K歌',
  interactionPool: '交互池',
  temperature: '温度计',
  service: '服务',
  oneKeyLock: '一键锁屏',
  stylus: '手写笔',
  video: '视频',
  huaweiGame: '华为游戏',
  photography: '摄影',
  cameraPack: '相机包',
  defaultApp: '默认App',
  sim2: 'SIM卡2',
  folderBackground: '文件夹背景',
  thirdPartyBase: '第三方底板',
  themeStore: '主题',
  mirror: '镜子',
  linkNow: 'Link Now',
  smartLife: '智能生活',
  bookStore: '阅读',
  securityCenter: '安全管家',
  androidRobot: '安卓',
  gameCenter: '游戏中心',
  flashlight: '手电筒',
  honorDocs: '荣耀文档',
  thirdPartyMask: '第三方遮罩',
  sim1: 'SIM卡1',
  iqiyi: '爱奇艺',
  jiluEdit: '即录剪辑',
  email: '电子邮件',
  findDevice: '查找设备',
  pinduoduo: '拼多多',
  memberCenter: '会员中心',
  changlian: '畅连',
  vr: 'VR',
  tips: '使用技巧',
  pollenClub: '花粉俱乐部',
  kuaishou: '快手',
  rail12306: '12306',
  scan: '扫一扫',
  eleme: '饿了么',
  simpleMode: '简易模式',
  qunar: '去哪儿旅行',
  oppoCommunity: 'OPPO社区',
  console: '控制台',
  folderAddIcon: '文件夹添加图标',
  xiaomiCommunity: '小米社区',
  notes: '便签',
  skyTone: '天际通',
  全民k歌: '全民K歌',
  translator: '翻译机',
  wear: '华为穿戴',
  zenMode: '禅定空间',
  toutiao: '今日头条',
  arMeasure: 'AR测量',
  tencentSafe: '腾讯手机管家',
  boc: '中国银行',
  ccb: '中国建设银行',
  lolm: '英雄联盟',
  camera: '相机',
  music: '音乐',
  vMessage: 'V消息',
  vivoMorph: '变形器',
  fanqieNovel: '番茄免费小说',
  xiaomiLive: '小米直播',
};

export const SMART_ICON_APP_OPTIONS: SmartIconAppOption[] = APP_CATALOG.map((item) => ({
  id: item.id,
  label: APP_LABELS[item.id] ?? item.id,
}));

function normalizeText(text: string): string {
  return text.toLowerCase().replace(/[\s_.-]+/g, '').trim();
}

function findCatalogEntry(label: string): AppCatalogEntry | null {
  const normalized = normalizeText(label);
  if (!normalized) return null;
  for (const item of APP_CATALOG) {
    for (const alias of item.aliases) {
      if (normalized.includes(normalizeText(alias))) return item;
    }
  }
  return null;
}

function findCatalogEntryById(id: string): AppCatalogEntry | null {
  return APP_CATALOG.find((item) => item.id === id) ?? null;
}

export function getSmartIconMatchByAppId(appId: string): SmartIconMatch | null {
  const entry = findCatalogEntryById(appId);
  if (!entry) return null;
  return {
    appId: entry.id,
    packageNames: entry.packageNames,
  };
}

export function matchSmartIcon(label: string): SmartIconMatch | null {
  const entry = findCatalogEntry(label);
  if (!entry) return null;
  return {
    appId: entry.id,
    packageNames: entry.packageNames,
  };
}

export function inferSmartIconAppByHints(hints: string[]): SmartIconAppOption | null {
  if (!hints.length) return null;
  const merged = normalizeText(hints.join(' '));
  if (!merged) return null;
  for (const item of APP_CATALOG) {
    for (const alias of item.aliases) {
      if (merged.includes(normalizeText(alias))) {
        const label = APP_LABELS[item.id] ?? item.id;
        return { id: item.id, label };
      }
    }
  }
  return null;
}

function targetPathsForVendor(vendor: VendorId, packageName: string, mapping?: VersionMapping): string[] {
  const paths = new Set<string>();
  paths.add(`icons/${packageName}.png`);
  if (vendor === 'oppo' || vendor === 'xiaomi') {
    paths.add(`icons/fancy_icons/${packageName}/${packageName}.png`);
  }
  if (vendor === 'oppo' && mapping?.moduleSuffixes?.length) {
    for (const suffix of mapping.moduleSuffixes) {
      paths.add(`icons/${packageName}${suffix}.png`);
      paths.add(`icons/fancy_icons/${packageName}${suffix}/${packageName}${suffix}.png`);
    }
  }
  return [...paths];
}

export function buildSmartIconTargets(
  smartIcons: UploadedSmartIcon[],
  vendor: VendorId,
  mapping?: VersionMapping,
  selectedAppByIconId: Record<string, string> = {},
): { targets: SmartIconTarget[]; warnings: string[] } {
  const warnings: string[] = [];
  const targets: SmartIconTarget[] = [];
  const targetSize = ICON_SIZE_PROFILE[vendor];
  for (const icon of smartIcons) {
    const selectedAppId = selectedAppByIconId[icon.id];
    const entry = selectedAppId ? findCatalogEntryById(selectedAppId) : findCatalogEntry(icon.label);
    if (!entry) {
      warnings.push(`未识别图标“${icon.label}”，已跳过。建议命名为应用名（例如：微信、58同城、支付宝）。`);
      continue;
    }
    const packageName = entry.packageNames[vendor];
    if (!packageName) {
      warnings.push(`图标“${icon.label}”未找到 ${vendor} 的包名映射，已跳过。`);
      continue;
    }
    targets.push({
      source: icon,
      vendor,
      appId: entry.id,
      packageName,
      targetSize,
      targetPaths: targetPathsForVendor(vendor, packageName, mapping),
    });
  }
  return { targets, warnings };
}

export async function resizeImageToSquarePng(file: File, size: number): Promise<Blob> {
  if (typeof window === 'undefined') return file;
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error(`无法读取图片：${file.name}`));
      element.src = objectUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.clearRect(0, 0, size, size);
    // Cover strategy keeps icon visual impact and avoids stretching.
    const scale = Math.max(size / img.width, size / img.height);
    const drawWidth = img.width * scale;
    const drawHeight = img.height * scale;
    const dx = (size - drawWidth) / 2;
    const dy = (size - drawHeight) / 2;
    context.drawImage(img, dx, dy, drawWidth, drawHeight);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) reject(new Error(`无法导出图片：${file.name}`));
        else resolve(blob);
      }, 'image/png');
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
