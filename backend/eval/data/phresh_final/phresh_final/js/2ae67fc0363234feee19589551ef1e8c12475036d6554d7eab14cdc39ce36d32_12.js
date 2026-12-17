jQuery(document).ready(function ($) {
    $("a[href='#chat']").attr({
        "onClick": "CNPC.toggleChat(this);return false;"
  });
});