# 用户指定龙形应用图标

日期：2026-11-20。范围：应用图标资源、签名安装与显示验证。

## 当前状态

用户提供的龙形图已作为 Dravion 应用图标安装生效，新版已重新打开，原有业务数据保留。

## 图标变化

应用图标使用原图的蓝黑龙形、青蓝眼睛与光环、浅色底板。只移除底板外侧的白背景，等比适配 1024 像素画布中的 824 像素宽度，并用透明阴影替换白底上烘焙的阴影，避免深色 Dock 周围出现白方块。

原稿字节保留在 `assets/brand/dravion-app-icon-source.png`。Mac 主应用和原生宿主共用 `platforms/desktop/Assets/AppIcon.icns`；Widget 十个尺寸、Windows PNG／ICO 和品牌 PNG 同步导出。页面主题、Bot 与员工头像不随本项变更。

## 证据

下面是同一图标在浅深背景和五种显示尺寸下的导出预览，证明资源像素效果；它不是正式应用或 Dock 截图。来源指纹及十四项最终输出见[生成记录](assets/2026-11-20-dragon-app-icon/final-icons/generation.json)，十个 macOS 表示和七个 Windows 尺寸见[资源验证](assets/2026-11-20-dragon-app-icon/final-icons/icon-validation.json)。

![龙形应用图标在浅深背景中的尺寸预览](assets/2026-11-20-dragon-app-icon/icon-sizes-light-dark.png)

初次尝试手动封装 PNG ICNS 块时，直接读取图片的 AppKit 预览正确，但 Finder 的 16／32 像素图标出现花屏。现已恢复 Apple `iconutil` 原生编码，并通过独立临时应用的 `NSWorkspace.icon(forFile:)` 验证系统图标服务。临时应用只用于读取图标，没有启动、调用模型或读取业务数据，检查后已删除。

![修正后 macOS 图标服务读取各尺寸](assets/2026-11-20-dragon-app-icon/final-icons/system-fixture-icon-light-dark.png)

[首轮失败及修正](assets/2026-11-20-dragon-app-icon/initial-conversion-failure.json)保留两种验证的差别。`iconutil` 导出 16／32 像素图片时存在半透明 RGB 转换差异，不能把该导出的逐字节不等同误称为应用图标损坏；最终以打包资源、透明通道、系统图标服务和 Finder 实际显示分别核对。

首次完整构建后，[整仓验证](assets/2026-11-20-dragon-app-icon/repository-verification/verification.json)有 1,493 项通过、1 项既有跳过，每个测试进程组有 60 秒硬上限。随后共享仓库的主题与清理任务继续更新源码，因此最终交付复用它们已经构建、验证并安装的共同版本，未再次覆盖正在进行的工作，也未发送跨聊天消息。

最终版本为 0.1.0／`20261120190957`。其[构建记录](assets/2026-11-20-theme-permission-colors/package/build.json)确认 4,049 个输入构建前后一致，[最终整仓验证](assets/2026-11-20-theme-permission-colors/repository-final/verification.json)为 1,493 项通过、1 项既有跳过；[包内 Electron 验收](assets/2026-11-20-theme-permission-colors/gui-packaged/result.json)有 12 项检查通过。[安装回执](assets/2026-11-20-theme-permission-colors/package/install.json)确认签名、主进程、原生宿主及数据保留均通过。

本轮[独立复核](assets/2026-11-20-dragon-app-icon/installed-verification.json)再次核对已安装主应用与宿主的 ICNS，以及图标相关 14 个构建输入，均与源码一致。正式安装版的系统图标服务在 16、32、64、128、256 像素及浅深背景下显示正常，修正了首包小尺寸花屏。

![正式安装版由系统图标服务读取的效果](assets/2026-11-20-dragon-app-icon/final-icons/installed-system-icon-light-dark.png)

最后尝试截取 Finder／Dock 时 macOS 已锁屏，因此没有最终屏幕截图，也没有绕过锁屏。上图由系统图标服务直接读取已安装 App 并离屏绘制，不能称为 Dock 截图；此前首包 Finder 检查截图仅作为失败定位材料保留。Windows 图标已导出，Windows 实机未验证。

[清理回执](assets/2026-11-20-dragon-app-icon/cleanup.json)确认本轮两个候选输出目录已移入废纸篓，正式新版保留运行，临时图像和校验应用已删除；未清空废纸篓，未删除其他任务使用的共享构建缓存。

## 自行复核

在仓库根目录、已安装 Pillow 的 Python 3 和 macOS `iconutil` 环境中执行以下命令，可从原稿重新生成图标和预览。命令会更新图标资源，不修改业务数据。

```sh
python3 scripts/generate-app-icons.py --evidence-dir /tmp/dravion-icon-review
```

只读核对当前安装构建及签名可执行以下命令；本轮交付构建号应为 `20261120190957`。

```sh
/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' /Applications/Dravion.app/Contents/Info.plist
codesign --verify --deep --strict /Applications/Dravion.app
shasum -a 256 /Applications/Dravion.app/Contents/Resources/icon.icns
```

图标 SHA-256 应为 `fc19160b9b202d0a513760d397bff3243fa46403866a0cc7058f5d483d1b1ad0`。

## 关联记录

本项细化 [R29／R82 的图标要求](../requirements.md#dragon-app-icon-requirements-20261120)，使用来源已登记于[源码来源](../source-provenance.md)，完成记录见 [U 阶段](../milestones/U-universal-desktop.md#dragon-app-icon-20261120)。导出入口为 `scripts/generate-app-icons.py`，品牌使用说明见 `assets/brand/README.md`。
