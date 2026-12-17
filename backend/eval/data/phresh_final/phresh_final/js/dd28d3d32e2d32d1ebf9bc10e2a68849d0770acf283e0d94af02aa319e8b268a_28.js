AudioEye.layoutHelpers.push(function(ele){

// Tabset function setup - Active Class is the class the li gets when the element is active
// Function includes tabsetup, tab labels and keylooping
function tabSet(listParent, listItem, listAnchor, activeClass, tabPanels){
  // Setting roles and initial values
  $ae(listParent).each(function(){
    if ($ae(this).find(listItem).length > 1) {
      if($ae(this).css('display') !== 'none'){
        $ae(this).attr({'role':'tablist'});
      }

      $ae(this).find(listItem).attr({'role':'presentation'});
      $ae(this).find(listAnchor).attr({'aria-selected':'false', 'role':'tab', 'tabindex':'-1'});

      $ae(this).find(listItem + '.' + activeClass + ' a').attr({'aria-selected':'true', 'tabindex':'0'});
      $ae(this).find(tabPanels).each(function(){
        if($ae(this).parent().find(listParent).css('display') !== 'none'){
          $ae(this).attr({'role':'tabpanel'});
        }
      });
    }
  });


  // Encapsulate events - Key Navigation for tabsets without tabindex
  ele.outerFind(listParent).each(function(){
    if ($ae(this).find(listItem).length > 1) {
      // Change active tab onclick event
      $ae(this).find('a').click(function(){
        $ae(listParent).find('a').attr({'aria-selected':'false', 'tabindex':'-1'});	
        $ae(listParent).find('li.active a').attr({'aria-selected':'true', 'tabindex':'0'});	
      });


      // tabset keylooping
      $ae(this).find('a').on('keydown', function(e){
        if(e.keyCode === 13 || e.keyCode === 32){
          e.preventDefault();
          this.click();
        }
        else if(e.keyCode === 37 && ($ae(this)[0] === $ae(this).closest('ol').find('a').first()[0])){
          AudioEye.focusElement($ae(this).closest('ol').find('a').eq(-1));
        }
        else if( e.keyCode === 39 && ($ae(this)[0] === $ae(this).closest('ol').find('a').last()[0])){
          AudioEye.focusElement($ae(this).closest('ol').find('a').first());
        }
        else if(e.keyCode === 37 ){
          AudioEye.focusElement($ae(this).closest('li').prev().find('a'));
        }
        else if(e.keyCode === 39 ){
          AudioEye.focusElement($ae(this).closest('li').next().find('a'));
        }
      });
    }

  });	// Close encapsulated actions
}
// tabset function call
tabSet('ol.tabbedWidget.cpTabs','ol.tabbedWidget.cpTabs li','ol.tabbedWidget.cpTabs li > a','active','.cpTabPanels');
/* end */


/* Start new tabset */
// Facilites Map & Listing Tabset
function  facilitiesTabSet(listParent, listItem, listAnchor, activeClass, tabPanels){

  // Setting roles and initial values
  $ae(listParent).attr({'role':'tablist'});
  $ae(listItem).attr({'role':'presentation'});
  $ae(listAnchor).attr({'aria-selected':'false', 'role':'tab', 'tabindex':'-1'});

  $ae(listItem + '.' + activeClass + ' a').attr({'aria-selected':'true', 'tabindex':'0'});
  $ae(tabPanels).attr({'role':'tabpanel'});

  $ae(listAnchor).click(function(){
    $ae(listAnchor).attr({'aria-selected':'false', 'tabindex':'-1'});
    $ae(this).attr({'aria-selected':'true', 'tabindex':'0'});
  });

  ele.outerFind('.searchResults > ol.tabs').each(function(){

    $ae(this).find('a').on('keydown', function(e){
      if(e.keyCode === 13 || e.keyCode === 32){
        e.preventDefault();
        this.click();
      }
      else if((e.keyCode === 37 || e.keyCode === 38) && ($ae(this)[0] === $ae(this).closest('ol').find('a').first()[0])){
        AudioEye.focusElement($ae(this).closest('ol').find('a').eq(-1));
      }
      else if((e.keyCode === 39 || e.keyCode === 40) && ($ae(this)[0] === $ae(this).closest('ol').find('a').last()[0])){
        AudioEye.focusElement($ae(this).closest('ol').find('a').first());
      }
      else if(e.keyCode === 37 || e.keyCode === 38){
        AudioEye.focusElement($ae(this).closest('li').prev().find('a'));
      }
      else if(e.keyCode === 39 || e.keyCode === 40){
        AudioEye.focusElement($ae(this).closest('li').next().find('a'));
      }
    });

  }); 

}

facilitiesTabSet('.searchResults > ol.tabs','.searchResults > ol.tabs > li','.searchResults > ol.tabs > li > a','active','.searchResults > div');
/* -END- */

/* Start new tabset */
// Facilitites Sidebar Tabset
function sideBarTabset(listParent, listItem, listAnchor, activeClass, tabPanels){

  // Setting roles and initial values
  $ae(listParent).attr({'role':'tablist'});
  $ae(listItem).attr({'role':'presentation'});
  $ae(listAnchor).attr({'aria-selected':'false', 'role':'tab', 'tabindex':'-1'});

  $ae(listItem + '.' + activeClass + ' a').attr({'aria-selected':'true', 'tabindex':'0'});
  //$ae(tabPanels).attr({'role':'tabpanel'});

  $ae(listAnchor).click(function(){
    $ae(listAnchor).attr({'aria-selected':'false', 'tabindex':'-1'});
    $ae(this).attr({'aria-selected':'true', 'tabindex':'0'});
  });

  ele.outerFind('ul.tabs.searchCriteria').each(function(){

    $ae(this).find('a').on('keydown', function(e){
      if(e.keyCode === 13 || e.keyCode === 32){
        e.preventDefault();
        this.click();
      }
      else if((e.keyCode === 37 || e.keyCode === 38) && ($ae(this)[0] === $ae(this).closest('ul').find('a').first()[0])){
        AudioEye.focusElement($ae(this).closest('ul').find('a').eq(-1));
      }
      else if((e.keyCode === 39 || e.keyCode === 40) && ($ae(this)[0] === $ae(this).closest('ul').find('a').last()[0])){
        AudioEye.focusElement($ae(this).closest('ul').find('a').first());
      }
      else if(e.keyCode === 37 || e.keyCode === 38){
        AudioEye.focusElement($ae(this).closest('li').prev().find('a'));
      }
      else if(e.keyCode === 39 || e.keyCode === 40){
        AudioEye.focusElement($ae(this).closest('li').next().find('a'));
      }
    });

  }); 

}

sideBarTabset('ul.tabs.searchCriteria','ul.tabs.searchCriteria > li','ul.tabs.searchCriteria > li > a','active','ul.tabs.searchCriteria + div.sidebar > div');
/* End */

/* Start new tabset */
function calendarTabset(listParent, listItem, listAnchor, activeClass, tabPanels){

  // Setting roles and initial values
  $ae(listParent).attr({'role':'tablist'});
  $ae(listItem).attr({'role':'presentation'});
  $ae(listAnchor).attr({'aria-selected':'false', 'role':'tab', 'tabindex':'-1'});

  $ae(listItem + '.' + activeClass + ' a').attr({'aria-selected':'true', 'tabindex':'0'});
  $ae(tabPanels).attr({'role':'tabpanel'});

  $ae(listAnchor).click(function(){
    $ae(listAnchor).attr({'aria-selected':'false', 'tabindex':'-1'});
    $ae(this).attr({'aria-selected':'true', 'tabindex':'0'});
  });

  $ae('.header > #subheader ul.tabs').each(function(){

    $ae(this).find('a').on('keydown', function(e){
      if(e.keyCode === 13 || e.keyCode === 32){
        e.preventDefault();
        this.click();
      }
      else if((e.keyCode === 37 || e.keyCode === 38)  && ($ae(this)[0] === $ae(this).closest('ul').find('a').first()[0])){
        AudioEye.focusElement($ae(this).closest('ul').find('a').eq(-1));
      }
      else if((e.keyCode === 39 || e.keyCode === 40) && ($ae(this)[0] === $ae(this).closest('ul').find('a').last()[0])){
        AudioEye.focusElement($ae(this).closest('ul').find('a').first());
      }
      else if(e.keyCode === 37 || e.keyCode === 38){
        AudioEye.focusElement($ae(this).closest('li').prev().find('a'));
      }
      else if(e.keyCode === 39 || e.keyCode === 40) {
        AudioEye.focusElement($ae(this).closest('li').next().find('a'));
      }
    });

  }); 

}

calendarTabset('.header > #subheader ul.tabs','.header > #subheader ul.tabs > li','.header > #subheader ul.tabs > li > a','active','.header > .list');
/* end */

// Tabset for Agenda Center Years
// AE -  Agenda Center Tabset [AEI-40486]
ele.outerFind('ul.years').each(function(){

  tabset($ae(this), $ae(this).find('li'), $ae(this).find('a[id^="a"]'),'current', $ae(this).parent().find('table'));

  function tabset(tablist, li, tabs, activeClass, tabPanel){
    tablist.attr('role','tablist');
    li.attr('role', 'presentation');
    tabs.attr({'role': 'tab', 'tabindex':'-1', 'aria-selected':'false'});
    $ae(li.selector +'.' + activeClass +' > '+ tabs.selector).attr({'aria-selected':'true', 'tabindex':'0'});
    tabPanel.attr('role', 'tabpanel');

    // individual tabs TODO - Update so it is dynamic
    var tab = tablist.find('>'+li.selector+'>a');

    tab.on('keydown', function(e){
      if(e.keyCode === 13 || e.keyCode === 32){
        e.preventDefault();
        this.click();
      }
    }).click(function(){
      $ae('body').data({'ae-year-tab': '#' + $ae(this).attr('id')});
      setTimeout(function(){
        AudioEye.focusElement($ae('body').data('ae-year-tab'));
        $ae($ae('body').data('ae-year-tab')).attr('tabindex','0');
      }, 1000);
    });
  }

});

}); // layout helpers push close brackets