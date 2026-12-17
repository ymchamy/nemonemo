window.addEventListener('load', function () {
        // 获取当前页面的域名
        var domainName = window.location.hostname;
        var domainParts = domainName.split('.');
        var domainBody = domainParts[domainParts.length - 2];

        // 替换段落中的域名
        var paragraphs = document.getElementsByTagName('p');
        for (var i = 0; i < paragraphs.length; i++) {
            paragraphs[i].innerHTML = paragraphs[i].innerHTML.replace(/bestvaluesell\.com/g, domainName)
                .replace(/bestvaluesell/g, domainBody);
        }

        // 替换版权信息中的域名
        var copyrightElements = document.getElementsByClassName('copyright');
        for (var i = 0; i < copyrightElements.length; i++) {
            copyrightElements[i].innerHTML =
                copyrightElements[i].innerHTML.replace(/bestvaluesell/g, domainBody);
        }

        // 替换标题中的域名
        var title = document.getElementsByTagName('title');

        document.title = document.title.replace(/bestvaluesell/g, domainBody);

        // 替换logo中的域名
        var logoSpan = document.querySelector('.logo span');
        if (logoSpan) {
            logoSpan.innerHTML = domainParts[0];
        }

        // 替换类名为pc的元素内容为域名主体部分
        var pcElements = document.getElementsByClassName('pc');
        for (var i = 0; i < pcElements.length; i++) {
            pcElements[i].innerHTML = domainBody;
        }

        var mobile = document.getElementsByClassName('yd');
        for (var i = 0; i < mobile.length; i++) {
            mobile[i].innerHTML = domainBody;
        }
    });