/*<![CDATA[*/
Wicket.Event.add(window, "domready", function(event) { 
Wicket.Ajax.ajax({"u":"./sign-in?0-1.0-signInPanel-signInForm-submitButton&l=de","m":"POST","c":"id2","f":"id1","sc":"submitButton","e":"click","pd":true});;
Wicket.Event.publish(Wicket.Event.Topic.AJAX_HANDLERS_BOUND);
;});
/*]]>*/