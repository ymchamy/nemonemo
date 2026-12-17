require(
        [
            'jquery',
            'Magento_Ui/js/modal/modal'
        ],
        function($, modal) {
            const searchOpenCls = '_has-modal-search';
            const $searchModal = $('#search-modal');
            const $body = $('body');
            const options = {
                type: 'popup',
                responsive: true,
                innerScroll: true,
                buttons: [],
                modalClass: 'modal-search-wrap',
                opened: function(){
                    $body.addClass(searchOpenCls);
                },
                closed: function(){
                    $body.removeClass(searchOpenCls);
                }
            };
            const popup = modal(options, $searchModal);
            
            $(".search-reveal").on('click', function() {
                $searchModal.modal("openModal");
            });
        }
    );