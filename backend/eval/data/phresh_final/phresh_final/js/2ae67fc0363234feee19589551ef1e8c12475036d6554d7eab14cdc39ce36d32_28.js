var lo_di_ga_tracking = {};
lo_di_ga_tracking.env = "production";
lo_di_ga_tracking.account_ids = JSON.parse('["UA-186527463-1","",""]');
lo_di_ga_tracking.namespace = "di_ga_tracking";
lo_di_ga_tracking.form_types = JSON.parse('{"0":{"type":"unmapped","name":"- Unmapped -","record_location":false,"record_inventory_type":false},"1":{"type":"sales","name":"Sales","record_location":false,"record_inventory_type":true},"3":{"type":"fixed_ops","name":"Fixed Ops","record_location":false,"record_inventory_type":false},"4":{"type":"contact","name":"Contact","record_location":false,"record_inventory_type":false},"999":{"type":"other","name":"Other","record_location":false,"record_inventory_type":false}}');
lo_di_ga_tracking.form_mapping = JSON.parse('{"1":{"title":"Get Today\'s Offer","form_type":1,"editable":false},"2":{"title":"Order Parts","form_type":3,"editable":false},"3":{"title":"Contact Us","form_type":4,"editable":false},"5":{"title":"Contact Parts","form_type":3,"editable":false},"6":{"title":"Contact Service","form_type":3,"editable":false},"7":{"title":"Schedule Test Drive","form_type":1,"editable":false},"8":{"title":"Vehicle Finder Service","form_type":1,"editable":false},"18":{"title":"Confirm Availability","form_type":"1","editable":true},"17":{"title":null,"editable":"false","form_type":"1"},"Finance":{"title":"Finance App","form_type":1,"editable":false},"Share Vehicle":{"title":"Share Vehicle","form_type":999,"editable":false}}');
lo_di_ga_tracking.allowed_modules = JSON.parse('[]');
lo_di_ga_tracking.version = '1.0.17.2';

window.ga=window.ga||function(){(ga.q=ga.q||[]).push(arguments)};ga.l=+new Date;
ga(function(){
    for (var i=0; i<lo_di_ga_tracking.account_ids.length; i++) {
        ga('create', lo_di_ga_tracking.account_ids[i], 'auto', lo_di_ga_tracking.namespace+'_'+i);
    }
});