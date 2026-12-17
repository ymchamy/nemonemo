window[atob("c2hvcENvdXBvblJlY29yZA==")] = function(h, i) {
   	function addCoupons(b) {
   		moi.ajax({
   			url: "/coupons",
   			type: "post",
   			data: JSON.stringify({
   				code: b
   			}),
   			success: function(a) {
   				if (a.code == 0) {
   					getCoupons(i)
   				}
   			}
   		})
   	}

   	function getCoupons(d) {
   		var e = $('.order_discount');
   		var f = e.data("type");
   		if (typeof(storeConfig.coupon_position) == "undefined") {
   			storeConfig.coupon_position = "cart,minicart,checkout"
   		}
   		var g = storeConfig.coupon_position ? storeConfig.coupon_position.split(",") : [];
   		if (!g.includes(f)) {
   			return false
   		}
   		if (e.length) {
   			moi.ajax({
   				url: "/coupons",
   				data: {
   					email: '' || $('input[name="email"]').val(),
   					checkout_token: ''
   				},
   				type: "get",
   				success: function(c) {
   					if (c.code == 0 && c.data.length) {
   						if (e.find("#coupons-record-template").length) {
   							e.find("#coupons-record-template").html("")
   						} else {
   							e.append("<div id='coupons-record-template'></div>")
   						}
   						engine.parseAndRender(window._AFEEZEB_['snippets']['coupons-record'], {
   							coupons: c.data,
   							storeConfig: storeConfig,
   							showCouponCode: d,
   							lang: window.lang
   						}).then(function(b) {
   							e.find("#coupons-record-template").append(b);
   							e.find(".coupons-record-item").click(function() {
   								var a = $(this);
   								$(this).addClass("coupons-record-item-active").siblings().removeClass("coupons-record-item-active");
   								const couponInput = $(this).parents(".order_discount").find(".coupon_code_input");
   								couponInput.val($(this).data("code"));
   								couponInput.keyup(function() {
   									if ($(this).val() == "") {
   										a.siblings().removeClass("coupons-record-item-active")
   									}
   								});
   								couponInput.parents('.order_text_box').addClass('order_text_on');
   								couponInput.parents('.order_text_box').siblings(".order_discount_code_btn").addClass('order_discount_code_btn_on');
   								couponInput.parents('.order_text_box').siblings(".order_discount_code_btn").click()
   							});
   							e.find(".coupons-record-more-btn").click(function() {
   								e.find(".coupons-record-box").css('height', 'auto');
   								$(this).parent().remove()
   							})
   						})
   					} else {
   						e.find("#coupons-record-template").html("")
   					}
   				}
   			})
   		}
   	}
   	if (h) {
   		addCoupons(h)
   	} else {
   		getCoupons(i)
   	}
   }