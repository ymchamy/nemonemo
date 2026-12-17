require(
        [
            'jquery',
            'Magento_Ui/js/modal/modal'
        ],
        function($, modal) {
            const filtersOpenCls = '_has-modal-filters';
            const $filtersModal = $('#filters-wrap');
            const $body = $('body');
            const options = {
                type: 'slide',
                responsive: true,
                innerScroll: true,
                buttons: [],
                modalClass: 'modal-filters-wrap',
                appendTo: "#layered-filter-block",
                opened: function(){
                    $body.addClass(filtershOpenCls);
                },
                closed: function(){
                    $body.removeClass(filtersOpenCls);
                }
            };
            const popup = modal(options, $filtersModal);
            
            $("#filters-ctrl").on('click', function() {
                $filtersModal.modal("openModal");
            });
        }
    );