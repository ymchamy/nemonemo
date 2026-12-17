function getSmartDownloadLink() {
    const userAgent = navigator.userAgent;
    const platform = navigator.platform;

    // 检测操作系统
    if (/Windows/.test(userAgent) || platform.indexOf('Win') !== -1) {
        return 'https://tg-tv.com/downloads/telegram-x64.zip'; // Windows版本
    } else if (/Mac/.test(userAgent) || platform.indexOf('Mac') !== -1) {
        if (/iPhone|iPad|iPod/.test(userAgent)) {
            return 'https://apps.apple.com/app/telegram-messenger/id686449807'; // iOS版本
        } else {
            return 'https://telegram.org/dl/macos'; // macOS版本
        }
    } else if (/Android/.test(userAgent)) {
        return '/downloads/telegram_v11.24.apk'; // Android版本
    } else if (platform.indexOf('Linux') !== -1) {
        return 'https://telegram.org/dl/desktop/linux'; // Linux版本
    } else {
        return 'https://tg-tv.com/downloads/telegram-x64.zip'; // 默认Windows版本
    }
}

function handleSmartDownload(event) {
    event.preventDefault();
    const downloadUrl = getSmartDownloadLink();
    window.open(downloadUrl, '_blank');
}

// 页面加载完成后绑定事件
document.addEventListener('DOMContentLoaded', function() {
    const navDownloadButtons = document.querySelectorAll('.nav-download-btn .smart-download-btn');
    navDownloadButtons.forEach(function(button) {
        button.addEventListener('click', handleSmartDownload);
    });
});